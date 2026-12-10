import { describe, expect, it, jest } from '@jest/globals';

import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { UserRole } from '../users/entities/user.entity';
import {
  PlacementCase,
  PlacementCaseStatus,
} from './entities/placement-case.entity';
import { PlacementCasesService } from './placement-cases.service';

describe('PlacementCasesService create and legacy dates', () => {
  const user: AuthenticatedUser = {
    userId: '01541a48-ac15-4279-ac45-166b923f14c9',
    role: UserRole.CARE_MANAGER,
    email: 'caremanager@example.com',
  };

  const legacyCase = {
    placementCaseId: '4d3b87cb-5096-4b26-be90-0ff915b1d6d2',
    careManagerId: user.userId,
    caseCode: 'NIG-000001',
    status: PlacementCaseStatus.SEARCHING,
    desiredMoveInDate: null,
    urgency: null,
    note: null,
    createdAt: new Date('2026-09-11T00:00:00.000Z'),
    updatedAt: new Date('2026-09-11T00:00:00.000Z'),
  } as PlacementCase;

  function setup(latestCase: PlacementCase | null = null) {
    const queryBuilder = {
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getOne: jest
        .fn<() => Promise<PlacementCase | null>>()
        .mockResolvedValue(latestCase),
    };

    const repository = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
      create: jest
        .fn<(data: Partial<PlacementCase>) => PlacementCase>()
        .mockImplementation((data) => ({ ...legacyCase, ...data })),
      save: jest
        .fn<(data: PlacementCase) => Promise<PlacementCase>>()
        .mockImplementation(async (data) => data),
      find: jest
        .fn<() => Promise<PlacementCase[]>>()
        .mockResolvedValue([legacyCase]),
      findOne: jest
        .fn<() => Promise<PlacementCase | null>>()
        .mockResolvedValue(legacyCase),
    };

    const service = new PlacementCasesService(
      repository as never,
      {} as never, // ClientCondition
      {} as never, // CaseMedicalRequirement
      {} as never, // MedicalConditionMaster
      {} as never, // CandidateFacility
      {} as never, // Facility
      {} as never, // FacilityMedicalCapability
      {} as never, // FacilityAvailability
      {} as never, // FacilityPricing
      {} as never, // FacilityRequirement
      {} as never, // Inquiry
    );

    return { service, repository };
  }

  it('入居希望日をそのまま保存し任意項目のNULL補完は維持する', async () => {
    const { service, repository } = setup();
    const result = await service.create(
      { desiredMoveInDate: '2026-12-31' },
      user,
    );

    expect(repository.create).toHaveBeenCalledWith({
      careManagerId: user.userId,
      caseCode: 'NIG-000001',
      status: PlacementCaseStatus.SEARCHING,
      desiredMoveInDate: '2026-12-31',
      urgency: null,
      note: null,
    });
    expect(repository.save).toHaveBeenCalledTimes(1);
    expect(repository.save).toHaveBeenCalledWith(result);
    expect(result.desiredMoveInDate).toBe('2026-12-31');
  });

  it('既存の案件コード採番・緊急度・メモの保存を維持する', async () => {
    const { service, repository } = setup(legacyCase);
    const dto = {
      desiredMoveInDate: '2024-02-29',
      urgency: 'HIGH',
      note: 'テスト案件',
    };

    const result = await service.create(dto, user);

    expect(repository.create).toHaveBeenCalledWith({
      careManagerId: user.userId,
      caseCode: 'NIG-000002',
      status: PlacementCaseStatus.SEARCHING,
      ...dto,
    });
    expect(repository.save).toHaveBeenCalledWith(result);
    expect(result).toMatchObject({ ...dto, caseCode: 'NIG-000002' });
  });

  it('入居希望日がNULLの既存案件を一覧で取得できる', async () => {
    const { service, repository } = setup();

    await expect(service.findAll(user)).resolves.toEqual([legacyCase]);
    expect(repository.find).toHaveBeenCalledWith({
      where: { careManagerId: user.userId },
      order: { createdAt: 'DESC' },
    });
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('入居希望日がNULLの既存案件を詳細で取得できる', async () => {
    const { service, repository } = setup();

    await expect(
      service.findOne(legacyCase.placementCaseId, user),
    ).resolves.toEqual(legacyCase);
    expect(repository.findOne).toHaveBeenCalledWith({
      where: {
        placementCaseId: legacyCase.placementCaseId,
        careManagerId: user.userId,
      },
    });
    expect(repository.save).not.toHaveBeenCalled();
  });
});
