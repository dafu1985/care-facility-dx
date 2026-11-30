import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import {
  DataSource,
  EntityManager,
  FindManyOptions,
  FindOneOptions,
  In,
  QueryFailedError,
} from 'typeorm';

import type { AuthenticatedUser } from '../auth/jwt.strategy';
import {
  FacilityStaff,
  FacilityStaffRole,
  FacilityStaffStatus,
} from '../facilities/entities/facility-staff.entity';
import { UserRole } from '../users/entities/user.entity';
import { CandidateFacility } from '../placement-cases/entities/candidate-facility.entity';
import { PlacementCase } from '../placement-cases/entities/placement-case.entity';

import { Inquiry, InquiryStatus } from './entities/inquiry.entity';
import { InquiriesService } from './inquiries.service';

import {
  InquiryMessage,
  InquiryMessageType,
} from './entities/inquiry-message.entity';

import { INQUIRY_MESSAGE_MAX_LENGTH } from './dto/create-inquiry-message.dto';

/**
 * QueryBuilderの必要部分だけを持つテスト用型。
 */
type MockInquiryQueryBuilder = {
  leftJoinAndSelect: ReturnType<typeof jest.fn>;
  where: ReturnType<typeof jest.fn>;
  orderBy: ReturnType<typeof jest.fn>;
  getOne: ReturnType<typeof jest.fn>;
};

/**
 * findAll() 用QueryBuilderのテスト用型。
 */
type MockInquiryListQueryBuilder = {
  leftJoinAndSelect: ReturnType<typeof jest.fn>;

  andWhere: ReturnType<typeof jest.fn>;

  orderBy: ReturnType<typeof jest.fn>;

  addOrderBy: ReturnType<typeof jest.fn>;

  skip: ReturnType<typeof jest.fn>;

  take: ReturnType<typeof jest.fn>;

  getManyAndCount: ReturnType<typeof jest.fn>;
};

describe('InquiriesService authorization', () => {
  let service: InquiriesService;

  /**
   * Inquiry Repository モック。
   */
  const inquiryRepository = {
    createQueryBuilder: jest.fn(),

    findOne: jest.fn<() => Promise<Inquiry | null>>(),

    save: jest.fn<(inquiry: Inquiry) => Promise<Inquiry>>(),
  };

  /**
   * FacilityStaff Repository モック。
   *
   * TypeORM Repository#findOne と同様に
   * FindOneOptionsを引数として受け取る。
   */
  const facilityStaffRepository = {
    findOne:
      jest.fn<
        (
          options: FindOneOptions<FacilityStaff>,
        ) => Promise<FacilityStaff | null>
      >(),

    find: jest.fn<
      (options?: FindManyOptions<FacilityStaff>) => Promise<FacilityStaff[]>
    >(),
  };

  /**
   * InquiryMessage Repository モック。
   */
  const inquiryMessageRepository = {
    createQueryBuilder: jest.fn(),

    create: jest.fn<(message: Partial<InquiryMessage>) => InquiryMessage>(),

    findOne:
      jest.fn<
        (
          options: FindOneOptions<InquiryMessage>,
        ) => Promise<InquiryMessage | null>
      >(),

    save: jest.fn<(message: InquiryMessage) => Promise<InquiryMessage>>(),
  };

  /**
   * CandidateFacility Repository モック。
   */
  const candidateFacilityRepository = {
    findOne: jest.fn<() => Promise<CandidateFacility | null>>(),

    save: jest.fn<
      (candidateFacility: CandidateFacility) => Promise<CandidateFacility>
    >(),
  };

  /**
   * PlacementCase Repository モック。
   */
  const placementCaseRepository = {
    findOne: jest.fn<() => Promise<PlacementCase | null>>(),

    save: jest.fn<(placementCase: PlacementCase) => Promise<PlacementCase>>(),
  };

  /**
   * EntityManager#query モック。
   *
   * PostgreSQLによる既読情報のUPSERT処理を検証する。
   */
  const managerQuery =
    jest.fn<(sql: string, parameters?: unknown[]) => Promise<unknown>>();

  /**
   * EntityManager モック。
   */
  const manager = {
    getRepository: jest.fn(),

    query: managerQuery,
  } as unknown as EntityManager;

  /**
   * DataSource モック。
   */
  const dataSource = {
    getRepository: jest.fn(),

    manager,

    transaction: jest.fn(),
  } as unknown as DataSource;

  /**
   * テスト対象問い合わせ。
   */
  const ownInquiry: Inquiry = {
    inquiryId: '5ddaf599-93c5-40ec-bc1e-ced92540882b',

    facilityId: '5ea06a45-7587-4198-b94c-56e0044399c7',

    createdByUserId: '01541a48-ac15-4279-ac45-166b923f14c9',

    placementCaseId: null,

    candidateFacilityId: null,

    subject: '空き状況について',

    status: InquiryStatus.ANSWERED,

    lastMessageAt: new Date(),

    createdAt: new Date(),

    updatedAt: new Date(),

    messages: [],

    // 今回の認可テストではRelationを使用しないためダミー
    facility: undefined as never,

    createdByUser: undefined as never,
  };

  /**
   * 問い合わせ所有者。
   */
  const careManagerUser: AuthenticatedUser = {
    userId: '01541a48-ac15-4279-ac45-166b923f14c9',

    role: UserRole.CARE_MANAGER,

    email: 'caremanager@example.com',
  };

  /**
   * 別ケアマネ。
   */
  const anotherCareManagerUser: AuthenticatedUser = {
    userId: '127e3b54-7c54-4d4e-b4f2-2b497c3bf51d',

    role: UserRole.CARE_MANAGER,

    email: 'caremanager2@example.com',
  };

  /**
   * 施設職員。
   */
  const facilityUser: AuthenticatedUser = {
    userId: '1acfc687-32f9-4f32-ac40-c91d9286bfa7',

    role: UserRole.FACILITY,

    email: 'facilitystaff@example.com',
  };

  /**
   * 管理者。
   */
  const adminUser: AuthenticatedUser = {
    userId: '99999999-9999-4999-8999-999999999999',

    role: UserRole.ADMIN,

    email: 'admin@example.com',
  };

  beforeEach(() => {
    jest.clearAllMocks();

    managerQuery.mockReset();
    managerQuery.mockResolvedValue([]);

    service = new InquiriesService(dataSource);

    /**
     * DataSource#getRepository
     */
    jest.spyOn(dataSource, 'getRepository').mockImplementation(((
      entity: unknown,
    ) => {
      if (entity === Inquiry) {
        return inquiryRepository;
      }

      if (entity === InquiryMessage) {
        return inquiryMessageRepository;
      }

      if (entity === FacilityStaff) {
        return facilityStaffRepository;
      }

      return {};
    }) as never);

    /**
     * EntityManager#getRepository
     */
    jest.spyOn(manager, 'getRepository').mockImplementation(((
      entity: unknown,
    ) => {
      if (entity === Inquiry) {
        return inquiryRepository;
      }

      if (entity === InquiryMessage) {
        return inquiryMessageRepository;
      }

      if (entity === FacilityStaff) {
        return facilityStaffRepository;
      }

      if (entity === CandidateFacility) {
        return candidateFacilityRepository;
      }

      if (entity === PlacementCase) {
        return placementCaseRepository;
      }

      return {};
    }) as never);

    /**
     * transaction(callback) をそのまま
     * テスト用EntityManagerで実行する。
     */
    jest.spyOn(dataSource, 'transaction').mockImplementation((async (
      callback: (manager: EntityManager) => Promise<unknown>,
    ) => {
      return callback(manager);
    }) as never);
  });

  /**
   * findOne()用QueryBuilderを生成する。
   */
  const mockFindOneQueryBuilder = (
    inquiry: Inquiry | null,
  ): MockInquiryQueryBuilder => {
    const queryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),

      where: jest.fn().mockReturnThis(),

      orderBy: jest.fn().mockReturnThis(),

      getOne: jest
        .fn<() => Promise<Inquiry | null>>()
        .mockResolvedValue(inquiry),
    };

    inquiryRepository.createQueryBuilder.mockReturnValue(queryBuilder);

    return queryBuilder;
  };

  /**
   * findAll() 用QueryBuilderを生成する。
   */
  const mockFindAllQueryBuilder = (
    inquiries: Inquiry[],
    total: number,
  ): MockInquiryListQueryBuilder => {
    const queryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),

      andWhere: jest.fn().mockReturnThis(),

      orderBy: jest.fn().mockReturnThis(),

      addOrderBy: jest.fn().mockReturnThis(),

      skip: jest.fn().mockReturnThis(),

      take: jest.fn().mockReturnThis(),

      getManyAndCount: jest
        .fn<() => Promise<[Inquiry[], number]>>()
        .mockResolvedValue([inquiries, total]),
    };

    inquiryRepository.createQueryBuilder.mockReturnValue(queryBuilder);

    return queryBuilder;
  };

  /**
   * getUnreadSummary() 用QueryBuilderを生成する。
   */
  const mockUnreadSummaryQueryBuilder = (
    rows: Array<{
      inquiryId: string;
      unreadCount: string;
      latestUnreadMessageAt: Date | string;
    }>,
  ): MockUnreadSummaryQueryBuilder => {
    const queryBuilder = {
      innerJoin: jest.fn().mockReturnThis(),

      leftJoin: jest.fn().mockReturnThis(),

      select: jest.fn().mockReturnThis(),

      addSelect: jest.fn().mockReturnThis(),

      where: jest.fn().mockReturnThis(),

      andWhere: jest.fn().mockReturnThis(),

      groupBy: jest.fn().mockReturnThis(),

      orderBy: jest.fn().mockReturnThis(),

      getRawMany: jest.fn().mockResolvedValue(rows),
    };

    inquiryMessageRepository.createQueryBuilder.mockReturnValue(queryBuilder);

    return queryBuilder;
  };

  /**
   * getUnreadSummary() 用QueryBuilderのテスト用型。
   */
  type MockUnreadSummaryQueryBuilder = {
    innerJoin: ReturnType<typeof jest.fn>;
    leftJoin: ReturnType<typeof jest.fn>;
    select: ReturnType<typeof jest.fn>;
    addSelect: ReturnType<typeof jest.fn>;
    where: ReturnType<typeof jest.fn>;
    andWhere: ReturnType<typeof jest.fn>;
    groupBy: ReturnType<typeof jest.fn>;
    orderBy: ReturnType<typeof jest.fn>;
    getRawMany: ReturnType<typeof jest.fn>;
  };

  describe('getUnreadSummary', () => {
    it('CARE_MANAGERは自分宛の未読MESSAGEを問い合わせごとに集計できる', async () => {
      const queryBuilder = mockUnreadSummaryQueryBuilder([
        {
          inquiryId: '11111111-1111-4111-8111-111111111111',
          unreadCount: '2',
          latestUnreadMessageAt: '2026-09-18T01:30:00.000Z',
        },
        {
          inquiryId: '22222222-2222-4222-8222-222222222222',
          unreadCount: '1',
          latestUnreadMessageAt: '2026-09-18T01:00:00.000Z',
        },
      ]);

      const result = await service.getUnreadSummary(careManagerUser);

      // MESSAGEのみを未読対象とする
      expect(queryBuilder.where).toHaveBeenCalledWith(
        'message.type = :messageType',
        {
          messageType: InquiryMessageType.MESSAGE,
        },
      );

      // SYSTEM / STATUS_CHANGEなどsenderUserIdがないものを除外する
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'message.senderUserId IS NOT NULL',
      );

      // 自分自身が送信したMESSAGEを除外する
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'message.senderUserId != :userId',
        {
          userId: careManagerUser.userId,
        },
      );

      // 既読位置より新しいMESSAGEのみを対象とする
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        '(read_status.inquiry_read_status_id IS NULL OR message.createdAt > read_status.last_read_at)',
      );

      // CARE_MANAGERは自分が作成した問い合わせだけを対象とする
      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'inquiry.createdByUserId = :createdByUserId',
        {
          createdByUserId: careManagerUser.userId,
        },
      );

      expect(result.totalUnreadCount).toBe(3);
      expect(result.unreadInquiryCount).toBe(2);

      expect(result.inquiries).toEqual([
        {
          inquiryId: '11111111-1111-4111-8111-111111111111',
          unreadCount: 2,
          latestUnreadMessageAt: new Date('2026-09-18T01:30:00.000Z'),
        },
        {
          inquiryId: '22222222-2222-4222-8222-222222222222',
          unreadCount: 1,
          latestUnreadMessageAt: new Date('2026-09-18T01:00:00.000Z'),
        },
      ]);
    });
  });

  it('FACILITYはACTIVE所属施設宛の未読MESSAGEだけを対象にする', async () => {
    facilityStaffRepository.find.mockResolvedValue([
      {
        facilityStaffId: '11111111-1111-4111-8111-111111111111',
        userId: facilityUser.userId,
        facilityId: ownInquiry.facilityId,
        role: FacilityStaffRole.MANAGER,
        status: FacilityStaffStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
        user: undefined as never,
        facility: undefined as never,
      },
    ]);

    const queryBuilder = mockUnreadSummaryQueryBuilder([
      {
        inquiryId: ownInquiry.inquiryId,
        unreadCount: '2',
        latestUnreadMessageAt: '2026-09-18T02:00:00.000Z',
      },
    ]);

    const result = await service.getUnreadSummary(facilityUser);

    // ACTIVEで所属している施設を取得する
    expect(facilityStaffRepository.find).toHaveBeenCalledWith({
      where: {
        userId: facilityUser.userId,
        status: FacilityStaffStatus.ACTIVE,
      },
    });

    // 所属施設宛の問い合わせだけを未読対象とする
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'inquiry.facilityId IN (:...facilityIds)',
      {
        facilityIds: [ownInquiry.facilityId],
      },
    );

    // FACILITY自身が送信したMESSAGEは未読に含めない
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'message.senderUserId != :userId',
      {
        userId: facilityUser.userId,
      },
    );

    expect(result.totalUnreadCount).toBe(2);
    expect(result.unreadInquiryCount).toBe(1);

    expect(result.inquiries).toEqual([
      {
        inquiryId: ownInquiry.inquiryId,
        unreadCount: 2,
        latestUnreadMessageAt: new Date('2026-09-18T02:00:00.000Z'),
      },
    ]);
  });

  describe('create duplicate inquiry', () => {
    const placementCaseId = '4d3b87cb-5096-4b26-be90-0ff915b1d6d2';
    const candidateFacilityId = 'b0ebacd6-4f0a-4dbc-a9b7-4bf8509470b7';

    const placementCase = {
      placementCaseId,
      careManagerId: careManagerUser.userId,
    } as PlacementCase;

    const candidateFacility = {
      candidateFacilityId,
      placementCaseId,
      facilityId: ownInquiry.facilityId,
    } as CandidateFacility;

    const createDto = {
      facilityId: ownInquiry.facilityId,
      placementCaseId,
      candidateFacilityId,
      subject: '重複問い合わせテスト',
      body: '同じ候補施設への進行中問い合わせは重複作成できないことを確認します。',
    };

    const setupCreateRepositories = () => {
      placementCaseRepository.findOne.mockResolvedValue(placementCase);
      candidateFacilityRepository.findOne.mockResolvedValue(candidateFacility);
    };

    it.each([
      InquiryStatus.OPEN,
      InquiryStatus.IN_PROGRESS,
      InquiryStatus.ANSWERED,
    ])(
      '同じ候補施設に%sな問い合わせが存在する場合は409になる',
      async (status) => {
        setupCreateRepositories();

        const existingActiveInquiry: Inquiry = {
          ...ownInquiry,
          inquiryId: '441a3919-ffc5-4cf8-81d3-bed4db91c694',
          placementCaseId,
          candidateFacilityId,
          status,
        };

        inquiryRepository.findOne.mockResolvedValue(existingActiveInquiry);

        await expect(
          service.create(createDto, careManagerUser),
        ).rejects.toBeInstanceOf(ConflictException);

        expect(inquiryRepository.findOne).toHaveBeenCalledWith({
          where: {
            candidateFacilityId,
            status: In([
              InquiryStatus.OPEN,
              InquiryStatus.IN_PROGRESS,
              InquiryStatus.ANSWERED,
            ]),
          },
        });

        expect(inquiryRepository.save).not.toHaveBeenCalled();
        expect(inquiryMessageRepository.create).not.toHaveBeenCalled();
        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
        expect(candidateFacilityRepository.save).not.toHaveBeenCalled();
        expect(placementCaseRepository.save).not.toHaveBeenCalled();
      },
    );

    it('ACTIVEな問い合わせが存在しない場合は新しい問い合わせを作成できる', async () => {
      setupCreateRepositories();
      inquiryRepository.findOne.mockResolvedValue(null);

      const savedInquiry: Inquiry = {
        ...ownInquiry,
        inquiryId: '55555555-5555-4555-8555-555555555555',
        placementCaseId,
        candidateFacilityId,
        subject: createDto.subject,
        status: InquiryStatus.OPEN,
      };

      inquiryRepository.create = jest
        .fn<(inquiry: Partial<Inquiry>) => Inquiry>()
        .mockReturnValue(savedInquiry);
      inquiryRepository.save.mockResolvedValue(savedInquiry);

      const firstMessage: InquiryMessage = {
        messageId: '66666666-6666-4666-8666-666666666666',
        inquiryId: savedInquiry.inquiryId,
        senderUserId: careManagerUser.userId,
        type: InquiryMessageType.MESSAGE,
        body: createDto.body,
        createdAt: new Date(),
        inquiry: undefined as never,
        senderUser: undefined as never,
      };

      inquiryMessageRepository.create.mockReturnValue(firstMessage);
      inquiryMessageRepository.save.mockResolvedValue(firstMessage);
      candidateFacilityRepository.save.mockResolvedValue(candidateFacility);
      placementCaseRepository.save.mockResolvedValue(placementCase);

      const result = await service.create(createDto, careManagerUser);

      expect(result.inquiryId).toBe(savedInquiry.inquiryId);
      expect(inquiryRepository.save).toHaveBeenCalled();
      expect(inquiryMessageRepository.save).toHaveBeenCalled();
      expect(candidateFacilityRepository.save).toHaveBeenCalled();
      expect(placementCaseRepository.save).toHaveBeenCalled();
    });
    it('DBの重複制約違反23505を409 Conflictに変換する', async () => {
      const dbError = Object.assign(
        new Error('duplicate key value violates unique constraint'),
        {
          code: '23505',
          constraint: 'UQ_inquiry_active_candidate_facility',
        },
      );

      const queryError = new QueryFailedError(
        'INSERT INTO inquiry ...',
        [],
        dbError,
      );

      jest.spyOn(dataSource, 'transaction').mockRejectedValueOnce(queryError);

      await expect(
        service.create(createDto, careManagerUser),
      ).rejects.toBeInstanceOf(ConflictException);
    });
    it('別のユニーク制約違反23505は元のエラーを維持する', async () => {
      const dbError = Object.assign(
        new Error('duplicate key value violates unique constraint'),
        {
          code: '23505',
          constraint: 'UQ_other_constraint',
        },
      );

      const queryError = new QueryFailedError(
        'INSERT INTO inquiry ...',
        [],
        dbError,
      );

      jest.spyOn(dataSource, 'transaction').mockRejectedValueOnce(queryError);

      await expect(service.create(createDto, careManagerUser)).rejects.toBe(
        queryError,
      );
    });
    it('通常のDBエラーは元のエラーを維持する', async () => {
      const dbError = Object.assign(new Error('database connection failure'), {
        code: '08006',
      });

      const queryError = new QueryFailedError(
        'INSERT INTO inquiry ...',
        [],
        dbError,
      );

      jest.spyOn(dataSource, 'transaction').mockRejectedValueOnce(queryError);

      await expect(service.create(createDto, careManagerUser)).rejects.toBe(
        queryError,
      );
    });
  });

  describe('CARE_MANAGER', () => {
    it('自分が作成した問い合わせは取得できる', async () => {
      mockFindOneQueryBuilder(ownInquiry);

      const result = await service.findOne(
        ownInquiry.inquiryId,
        careManagerUser,
      );

      expect(result.inquiryId).toBe(ownInquiry.inquiryId);

      expect(result.createdByUserId).toBe(careManagerUser.userId);
    });

    it('他人が作成した問い合わせは403になる', async () => {
      mockFindOneQueryBuilder(ownInquiry);

      await expect(
        service.findOne(ownInquiry.inquiryId, anotherCareManagerUser),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('FACILITY', () => {
    it('自施設宛の問い合わせは取得できる', async () => {
      mockFindOneQueryBuilder(ownInquiry);

      facilityStaffRepository.findOne.mockResolvedValue({
        facilityStaffId: '11111111-1111-4111-8111-111111111111',

        userId: facilityUser.userId,

        facilityId: ownInquiry.facilityId,

        role: FacilityStaffRole.MANAGER,

        status: FacilityStaffStatus.ACTIVE,

        createdAt: new Date(),

        updatedAt: new Date(),

        // Relationは今回のテストでは使用しないためダミー
        user: undefined as never,

        facility: undefined as never,
      });

      const result = await service.findOne(ownInquiry.inquiryId, facilityUser);

      expect(result.inquiryId).toBe(ownInquiry.inquiryId);

      expect(facilityStaffRepository.findOne).toHaveBeenCalledWith({
        where: {
          userId: facilityUser.userId,

          facilityId: ownInquiry.facilityId,

          status: FacilityStaffStatus.ACTIVE,
        },
      });
    });

    it('他施設宛の問い合わせは403になる', async () => {
      mockFindOneQueryBuilder(ownInquiry);

      facilityStaffRepository.findOne.mockResolvedValue(null);

      await expect(
        service.findOne(ownInquiry.inquiryId, facilityUser),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('ADMIN', () => {
    it('全問い合わせを取得できる', async () => {
      mockFindOneQueryBuilder(ownInquiry);

      const result = await service.findOne(ownInquiry.inquiryId, adminUser);

      expect(result.inquiryId).toBe(ownInquiry.inquiryId);

      expect(facilityStaffRepository.findOne).not.toHaveBeenCalled();
    });
  });

  describe('findOne not found', () => {
    it('存在しない問い合わせは404になる', async () => {
      // QueryBuilderから問い合わせが取得できない状態を再現
      mockFindOneQueryBuilder(null);

      await expect(
        service.findOne(
          'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          careManagerUser,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      // 問い合わせ自体が存在しないため、
      // 施設所属確認まで進まない
      expect(facilityStaffRepository.findOne).not.toHaveBeenCalled();
    });
  });

  describe('findAll authorization', () => {
    it('CARE_MANAGERは自分の問い合わせだけに絞り込む', async () => {
      const queryBuilder = mockFindAllQueryBuilder([ownInquiry], 1);

      const result = await service.findAll(
        {
          page: 1,
          pageSize: 20,
        },
        careManagerUser,
      );

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'inquiry.createdByUserId = :createdByUserId',
        {
          createdByUserId: careManagerUser.userId,
        },
      );

      expect(result.total).toBe(1);

      expect(result.items).toHaveLength(1);
    });

    it('FACILITYは所属施設宛の問い合わせだけに絞り込む', async () => {
      facilityStaffRepository.find.mockResolvedValue([
        {
          facilityStaffId: '11111111-1111-4111-8111-111111111111',

          userId: facilityUser.userId,

          facilityId: ownInquiry.facilityId,

          role: FacilityStaffRole.MANAGER,

          status: FacilityStaffStatus.ACTIVE,

          createdAt: new Date(),

          updatedAt: new Date(),

          user: undefined as never,

          facility: undefined as never,
        },
      ]);

      const queryBuilder = mockFindAllQueryBuilder([ownInquiry], 1);

      const result = await service.findAll(
        {
          page: 1,
          pageSize: 20,
        },
        facilityUser,
      );

      expect(facilityStaffRepository.find).toHaveBeenCalledWith({
        where: {
          userId: facilityUser.userId,
          status: FacilityStaffStatus.ACTIVE,
        },
      });

      expect(queryBuilder.andWhere).toHaveBeenCalledWith(
        'inquiry.facilityId IN (:...facilityIds)',
        {
          facilityIds: [ownInquiry.facilityId],
        },
      );

      expect(result.total).toBe(1);

      expect(result.items).toHaveLength(1);
    });

    it('所属施設がないFACILITYは403になる', async () => {
      facilityStaffRepository.find.mockResolvedValue([]);

      mockFindAllQueryBuilder([], 0);

      await expect(
        service.findAll(
          {
            page: 1,
            pageSize: 20,
          },
          facilityUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('ADMINは所有者制限なしで一覧取得できる', async () => {
      const queryBuilder = mockFindAllQueryBuilder([ownInquiry], 1);

      const result = await service.findAll(
        {
          page: 1,
          pageSize: 20,
        },
        adminUser,
      );

      expect(queryBuilder.andWhere).not.toHaveBeenCalledWith(
        'inquiry.createdByUserId = :createdByUserId',
        expect.anything(),
      );

      expect(result.total).toBe(1);
    });

    it('問い合わせ一覧に施設名を返す', async () => {
      const inquiryWithFacility: Inquiry = {
        ...ownInquiry,

        facility: {
          facilityId: ownInquiry.facilityId,

          name: 'ハタケヤマ介護ホーム新潟',
        } as never,
      };

      mockFindAllQueryBuilder([inquiryWithFacility], 1);

      const result = await service.findAll(
        {
          page: 1,
          pageSize: 20,
        },
        adminUser,
      );

      expect(result.items[0]).toEqual(
        expect.objectContaining({
          facilityId: ownInquiry.facilityId,

          facilityName: 'ハタケヤマ介護ホーム新潟',
        }),
      );
    });
  });

  describe('addMessage authorization', () => {
    const createMessageDto = {
      body: '施設側からの返信テストです。',
    };

    /**
     * addMessage成功用の共通モック。
     */
    const setupAddMessageSuccess = (senderUserId: string) => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);

      const savedMessage: InquiryMessage = {
        messageId: '22222222-2222-4222-8222-222222222222',

        inquiryId: ownInquiry.inquiryId,

        senderUserId,

        type: InquiryMessageType.MESSAGE,

        body: createMessageDto.body,

        createdAt: new Date(),

        inquiry: undefined as never,

        senderUser: undefined as never,
      };

      inquiryMessageRepository.create.mockReturnValue(savedMessage);

      inquiryMessageRepository.save.mockResolvedValue(savedMessage);

      inquiryRepository.save.mockResolvedValue(ownInquiry);

      return savedMessage;
    };

    /**
     * メッセージ本文の入力制御。
     */
    describe('message body validation', () => {
      it('空文字のメッセージを拒否する', async () => {
        await expect(
          service.addMessage(
            ownInquiry.inquiryId,
            { body: '' },
            careManagerUser,
          ),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(inquiryMessageRepository.create).not.toHaveBeenCalled();
        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
        expect(inquiryRepository.save).not.toHaveBeenCalled();
      });

      it('空白のみのメッセージを拒否する', async () => {
        await expect(
          service.addMessage(
            ownInquiry.inquiryId,
            { body: '   ' },
            careManagerUser,
          ),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
        expect(inquiryRepository.save).not.toHaveBeenCalled();
      });

      it('改行やタブのみのメッセージを拒否する', async () => {
        await expect(
          service.addMessage(
            ownInquiry.inquiryId,
            { body: '\n\t\r\n' },
            careManagerUser,
          ),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
      });

      it('文字列以外のメッセージを拒否する', async () => {
        await expect(
          service.addMessage(
            ownInquiry.inquiryId,
            { body: 12345 as unknown as string },
            careManagerUser,
          ),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
      });

      it('前後の空白を除去してメッセージを保存する', async () => {
        setupAddMessageSuccess(careManagerUser.userId);

        await service.addMessage(
          ownInquiry.inquiryId,
          { body: '  施設側からの返信テストです。  ' },
          careManagerUser,
        );

        expect(inquiryMessageRepository.create).toHaveBeenCalledWith({
          inquiryId: ownInquiry.inquiryId,
          senderUserId: careManagerUser.userId,
          type: InquiryMessageType.MESSAGE,
          body: '施設側からの返信テストです。',
        });
      });

      it('最大文字数ちょうどのメッセージを許可する', async () => {
        setupAddMessageSuccess(careManagerUser.userId);

        const body = 'あ'.repeat(INQUIRY_MESSAGE_MAX_LENGTH);

        await service.addMessage(
          ownInquiry.inquiryId,
          { body },
          careManagerUser,
        );

        expect(inquiryMessageRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({ body }),
        );

        expect(inquiryMessageRepository.save).toHaveBeenCalled();
      });

      it('最大文字数を超えるメッセージを拒否する', async () => {
        const body = 'あ'.repeat(INQUIRY_MESSAGE_MAX_LENGTH + 1);

        await expect(
          service.addMessage(ownInquiry.inquiryId, { body }, careManagerUser),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(inquiryMessageRepository.create).not.toHaveBeenCalled();
        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
        expect(inquiryRepository.save).not.toHaveBeenCalled();
      });

      it('絵文字をUnicodeコードポイント単位で判定する', async () => {
        setupAddMessageSuccess(careManagerUser.userId);

        const body = '😀'.repeat(INQUIRY_MESSAGE_MAX_LENGTH);

        await service.addMessage(
          ownInquiry.inquiryId,
          { body },
          careManagerUser,
        );

        expect(inquiryMessageRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({ body }),
        );

        expect(inquiryMessageRepository.save).toHaveBeenCalled();
      });

      it('絵文字でも最大文字数を超える場合は拒否する', async () => {
        const body = '😀'.repeat(INQUIRY_MESSAGE_MAX_LENGTH + 1);

        await expect(
          service.addMessage(ownInquiry.inquiryId, { body }, careManagerUser),
        ).rejects.toBeInstanceOf(BadRequestException);

        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
      });

      it('本文途中の改行を維持する', async () => {
        setupAddMessageSuccess(careManagerUser.userId);

        const body = '現在2床空いています。\n来週の見学も可能です。';

        await service.addMessage(
          ownInquiry.inquiryId,
          { body },
          careManagerUser,
        );

        expect(inquiryMessageRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({ body }),
        );
      });
    });

    it('CARE_MANAGERは自分の問い合わせへ返信できる', async () => {
      const savedMessage = setupAddMessageSuccess(careManagerUser.userId);

      const result = await service.addMessage(
        ownInquiry.inquiryId,
        createMessageDto,
        careManagerUser,
      );

      expect(result.messageId).toBe(savedMessage.messageId);

      expect(inquiryMessageRepository.create).toHaveBeenCalledWith({
        inquiryId: ownInquiry.inquiryId,
        senderUserId: careManagerUser.userId,
        type: InquiryMessageType.MESSAGE,
        body: createMessageDto.body,
      });
    });

    it('CARE_MANAGERは他人の問い合わせへ返信できない', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);

      await expect(
        service.addMessage(
          ownInquiry.inquiryId,
          createMessageDto,
          anotherCareManagerUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
    });

    it('FACILITYは自施設宛の問い合わせへ返信できる', async () => {
      const savedMessage = setupAddMessageSuccess(facilityUser.userId);

      facilityStaffRepository.findOne.mockResolvedValue({
        facilityStaffId: '11111111-1111-4111-8111-111111111111',
        userId: facilityUser.userId,
        facilityId: ownInquiry.facilityId,
        role: FacilityStaffRole.MANAGER,
        status: FacilityStaffStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
        user: undefined as never,
        facility: undefined as never,
      });

      const result = await service.addMessage(
        ownInquiry.inquiryId,
        createMessageDto,
        facilityUser,
      );

      expect(result.messageId).toBe(savedMessage.messageId);

      expect(inquiryMessageRepository.create).toHaveBeenCalledWith({
        inquiryId: ownInquiry.inquiryId,
        senderUserId: facilityUser.userId,
        type: InquiryMessageType.MESSAGE,
        body: createMessageDto.body,
      });
    });

    it('FACILITYは他施設宛の問い合わせへ返信できない', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);

      facilityStaffRepository.findOne.mockResolvedValue(null);

      await expect(
        service.addMessage(
          ownInquiry.inquiryId,
          createMessageDto,
          facilityUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
    });

    it('存在しない問い合わせへの返信は404になる', async () => {
      // transaction内のfindOneで
      // 問い合わせが見つからない状態を再現
      inquiryRepository.findOne.mockResolvedValue(null);

      await expect(
        service.addMessage(
          'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          createMessageDto,
          careManagerUser,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      // 問い合わせが存在しないため、
      // メッセージ作成・保存は実行されない
      expect(inquiryMessageRepository.create).not.toHaveBeenCalled();

      expect(inquiryMessageRepository.save).not.toHaveBeenCalled();

      // Inquiryの更新もされない
      expect(inquiryRepository.save).not.toHaveBeenCalled();
    });

    it('メッセージ追加成功時にlastMessageAtが保存メッセージ日時へ更新される', async () => {
      const savedMessage = setupAddMessageSuccess(careManagerUser.userId);

      await service.addMessage(
        ownInquiry.inquiryId,
        createMessageDto,
        careManagerUser,
      );

      expect(ownInquiry.lastMessageAt).toEqual(savedMessage.createdAt);
    });

    it('メッセージ追加成功時に更新済みInquiryが保存される', async () => {
      const savedMessage = setupAddMessageSuccess(careManagerUser.userId);

      await service.addMessage(
        ownInquiry.inquiryId,
        createMessageDto,
        careManagerUser,
      );

      expect(inquiryRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          inquiryId: ownInquiry.inquiryId,
          lastMessageAt: savedMessage.createdAt,
        }),
      );
    });
  });

  describe('updateStatus authorization', () => {
    const setupFacilityAssignment = () => {
      facilityStaffRepository.findOne.mockResolvedValue({
        facilityStaffId: '11111111-1111-4111-8111-111111111111',
        userId: facilityUser.userId,
        facilityId: ownInquiry.facilityId,
        role: FacilityStaffRole.MANAGER,
        status: FacilityStaffStatus.ACTIVE,
        createdAt: new Date(),
        updatedAt: new Date(),
        user: undefined as never,
        facility: undefined as never,
      });
    };

    const setupUpdateStatusSuccess = (
      currentStatus: InquiryStatus,
      nextStatus: InquiryStatus,
    ) => {
      const inquiryBeforeUpdate: Inquiry = {
        ...ownInquiry,
        status: currentStatus,
      };

      inquiryRepository.findOne.mockResolvedValue(inquiryBeforeUpdate);
      inquiryRepository.save.mockImplementation(
        async (inquiry: Inquiry) => inquiry,
      );

      const statusMessage: InquiryMessage = {
        messageId: '33333333-3333-4333-8333-333333333333',
        inquiryId: inquiryBeforeUpdate.inquiryId,
        senderUserId: null,
        type: InquiryMessageType.STATUS_CHANGE,
        body: `Status changed from ${currentStatus} to ${nextStatus}`,
        createdAt: new Date(),
        inquiry: undefined as never,
        senderUser: null,
      };

      inquiryMessageRepository.create.mockReturnValue(statusMessage);
      inquiryMessageRepository.save.mockResolvedValue(statusMessage);

      mockFindOneQueryBuilder({
        ...inquiryBeforeUpdate,
        status: nextStatus,
      });

      return { inquiryBeforeUpdate, statusMessage };
    };

    describe('FACILITY status transition', () => {
      it('OPEN → IN_PROGRESS は許可される', async () => {
        const { inquiryBeforeUpdate } = setupUpdateStatusSuccess(
          InquiryStatus.OPEN,
          InquiryStatus.IN_PROGRESS,
        );
        setupFacilityAssignment();

        const result = await service.updateStatus(
          inquiryBeforeUpdate.inquiryId,
          { status: InquiryStatus.IN_PROGRESS },
          facilityUser,
        );

        expect(result.status).toBe(InquiryStatus.IN_PROGRESS);
        expect(inquiryMessageRepository.create).toHaveBeenCalledWith({
          inquiryId: inquiryBeforeUpdate.inquiryId,
          senderUserId: null,
          type: InquiryMessageType.STATUS_CHANGE,
          body: '対応状況を「未対応」から「対応中」に変更しました。',
        });
      });

      it('IN_PROGRESS → ANSWERED は許可される', async () => {
        const { inquiryBeforeUpdate } = setupUpdateStatusSuccess(
          InquiryStatus.IN_PROGRESS,
          InquiryStatus.ANSWERED,
        );
        setupFacilityAssignment();

        const result = await service.updateStatus(
          inquiryBeforeUpdate.inquiryId,
          { status: InquiryStatus.ANSWERED },
          facilityUser,
        );

        expect(result.status).toBe(InquiryStatus.ANSWERED);
      });

      it('OPEN → ANSWERED は403になる', async () => {
        const inquiryBeforeUpdate: Inquiry = {
          ...ownInquiry,
          status: InquiryStatus.OPEN,
        };
        inquiryRepository.findOne.mockResolvedValue(inquiryBeforeUpdate);
        setupFacilityAssignment();

        await expect(
          service.updateStatus(
            inquiryBeforeUpdate.inquiryId,
            { status: InquiryStatus.ANSWERED },
            facilityUser,
          ),
        ).rejects.toBeInstanceOf(ForbiddenException);

        expect(inquiryRepository.save).not.toHaveBeenCalled();
        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
      });

      it('ANSWERED → CLOSED は403になる', async () => {
        const inquiryBeforeUpdate: Inquiry = {
          ...ownInquiry,
          status: InquiryStatus.ANSWERED,
        };
        inquiryRepository.findOne.mockResolvedValue(inquiryBeforeUpdate);
        setupFacilityAssignment();

        await expect(
          service.updateStatus(
            inquiryBeforeUpdate.inquiryId,
            { status: InquiryStatus.CLOSED },
            facilityUser,
          ),
        ).rejects.toBeInstanceOf(ForbiddenException);

        expect(inquiryRepository.save).not.toHaveBeenCalled();
        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
      });

      it('他施設宛の問い合わせは許可された遷移でも403になる', async () => {
        const inquiryBeforeUpdate: Inquiry = {
          ...ownInquiry,
          status: InquiryStatus.OPEN,
        };
        inquiryRepository.findOne.mockResolvedValue(inquiryBeforeUpdate);
        facilityStaffRepository.findOne.mockResolvedValue(null);

        await expect(
          service.updateStatus(
            inquiryBeforeUpdate.inquiryId,
            { status: InquiryStatus.IN_PROGRESS },
            facilityUser,
          ),
        ).rejects.toBeInstanceOf(ForbiddenException);

        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
      });
    });

    describe('CARE_MANAGER status transition', () => {
      it('ANSWERED → CLOSED は許可される', async () => {
        const { inquiryBeforeUpdate } = setupUpdateStatusSuccess(
          InquiryStatus.ANSWERED,
          InquiryStatus.CLOSED,
        );

        const result = await service.updateStatus(
          inquiryBeforeUpdate.inquiryId,
          { status: InquiryStatus.CLOSED },
          careManagerUser,
        );

        expect(result.status).toBe(InquiryStatus.CLOSED);
      });

      it('OPEN → CANCELLED は許可される', async () => {
        const { inquiryBeforeUpdate } = setupUpdateStatusSuccess(
          InquiryStatus.OPEN,
          InquiryStatus.CANCELLED,
        );

        const result = await service.updateStatus(
          inquiryBeforeUpdate.inquiryId,
          { status: InquiryStatus.CANCELLED },
          careManagerUser,
        );

        expect(result.status).toBe(InquiryStatus.CANCELLED);

        expect(inquiryMessageRepository.create).toHaveBeenCalledWith({
          inquiryId: inquiryBeforeUpdate.inquiryId,
          senderUserId: null,
          type: InquiryMessageType.STATUS_CHANGE,
          body: '対応状況を「未対応」から「キャンセル」に変更しました。',
        });
      });

      it('IN_PROGRESS → CANCELLED は許可される', async () => {
        const { inquiryBeforeUpdate } = setupUpdateStatusSuccess(
          InquiryStatus.IN_PROGRESS,
          InquiryStatus.CANCELLED,
        );

        const result = await service.updateStatus(
          inquiryBeforeUpdate.inquiryId,
          { status: InquiryStatus.CANCELLED },
          careManagerUser,
        );

        expect(result.status).toBe(InquiryStatus.CANCELLED);
      });

      it('OPEN → IN_PROGRESS は403になる', async () => {
        const inquiryBeforeUpdate: Inquiry = {
          ...ownInquiry,
          status: InquiryStatus.OPEN,
        };
        inquiryRepository.findOne.mockResolvedValue(inquiryBeforeUpdate);

        await expect(
          service.updateStatus(
            inquiryBeforeUpdate.inquiryId,
            { status: InquiryStatus.IN_PROGRESS },
            careManagerUser,
          ),
        ).rejects.toBeInstanceOf(ForbiddenException);

        expect(inquiryRepository.save).not.toHaveBeenCalled();
        expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
      });
    });

    describe('ADMIN status transition', () => {
      it('任意のステータス遷移を実行できる', async () => {
        const { inquiryBeforeUpdate } = setupUpdateStatusSuccess(
          InquiryStatus.OPEN,
          InquiryStatus.ANSWERED,
        );

        const result = await service.updateStatus(
          inquiryBeforeUpdate.inquiryId,
          { status: InquiryStatus.ANSWERED },
          adminUser,
        );

        expect(result.status).toBe(InquiryStatus.ANSWERED);
        expect(facilityStaffRepository.findOne).not.toHaveBeenCalled();
      });
    });

    it('存在しない問い合わせのステータス更新は404になる', async () => {
      inquiryRepository.findOne.mockResolvedValue(null);

      await expect(
        service.updateStatus(
          'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          { status: InquiryStatus.ANSWERED },
          adminUser,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(inquiryMessageRepository.create).not.toHaveBeenCalled();
      expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
      expect(inquiryRepository.save).not.toHaveBeenCalled();
    });

    it('ステータス更新成功時にSTATUS_CHANGE本文へ変更前後のステータスが記録される', async () => {
      const { inquiryBeforeUpdate } = setupUpdateStatusSuccess(
        InquiryStatus.ANSWERED,
        InquiryStatus.CLOSED,
      );

      await service.updateStatus(
        inquiryBeforeUpdate.inquiryId,
        { status: InquiryStatus.CLOSED },
        careManagerUser,
      );

      expect(inquiryMessageRepository.create).toHaveBeenCalledWith({
        inquiryId: inquiryBeforeUpdate.inquiryId,
        senderUserId: null,
        type: InquiryMessageType.STATUS_CHANGE,
        body: '対応状況を「回答済み」から「完了」に変更しました。',
      });
    });

    it('ステータス更新成功時にlastMessageAtがSTATUS_CHANGEメッセージ日時へ更新される', async () => {
      const { inquiryBeforeUpdate, statusMessage } = setupUpdateStatusSuccess(
        InquiryStatus.ANSWERED,
        InquiryStatus.CLOSED,
      );

      await service.updateStatus(
        inquiryBeforeUpdate.inquiryId,
        { status: InquiryStatus.CLOSED },
        careManagerUser,
      );

      expect(inquiryBeforeUpdate.lastMessageAt).toEqual(
        statusMessage.createdAt,
      );
      expect(inquiryRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          inquiryId: inquiryBeforeUpdate.inquiryId,
          lastMessageAt: statusMessage.createdAt,
        }),
      );
    });

    it('同じステータスへの更新ではSTATUS_CHANGEを作成しない', async () => {
      const sameStatusInquiry: Inquiry = {
        ...ownInquiry,
        status: InquiryStatus.ANSWERED,
      };

      inquiryRepository.findOne.mockResolvedValue(sameStatusInquiry);
      mockFindOneQueryBuilder(sameStatusInquiry);

      const result = await service.updateStatus(
        sameStatusInquiry.inquiryId,
        { status: InquiryStatus.ANSWERED },
        careManagerUser,
      );

      expect(result.status).toBe(InquiryStatus.ANSWERED);
      expect(inquiryRepository.save).not.toHaveBeenCalled();
      expect(inquiryMessageRepository.create).not.toHaveBeenCalled();
      expect(inquiryMessageRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('markAsRead', () => {
    const displayedMessage: InquiryMessage = {
      messageId: '77777777-7777-4777-8777-777777777777',
      inquiryId: ownInquiry.inquiryId,
      senderUserId: facilityUser.userId,
      type: InquiryMessageType.MESSAGE,
      body: '既読位置のテストメッセージです。',
      createdAt: new Date('2026-09-18T01:30:00.000Z'),
      inquiry: undefined as never,
      senderUser: undefined as never,
    };

    it('指定メッセージの既読情報をUPSERTする', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);
      inquiryMessageRepository.findOne.mockResolvedValue(displayedMessage);

      await service.markAsRead(
        ownInquiry.inquiryId,
        { messageId: displayedMessage.messageId },
        careManagerUser,
      );

      expect(managerQuery).toHaveBeenCalledTimes(1);

      expect(managerQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO inquiry_read_status'),
        [
          ownInquiry.inquiryId,
          careManagerUser.userId,
          displayedMessage.messageId,
        ],
      );
    });

    it('メッセージ作成日時をPostgreSQLから直接取得する', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);
      inquiryMessageRepository.findOne.mockResolvedValue(displayedMessage);

      await service.markAsRead(
        ownInquiry.inquiryId,
        { messageId: displayedMessage.messageId },
        careManagerUser,
      );

      expect(managerQuery).toHaveBeenCalledWith(
        expect.stringContaining('m.created_at'),
        [
          ownInquiry.inquiryId,
          careManagerUser.userId,
          displayedMessage.messageId,
        ],
      );
    });

    it('既読位置の後退を防止するUPSERT条件を使用する', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);
      inquiryMessageRepository.findOne.mockResolvedValue(displayedMessage);

      await service.markAsRead(
        ownInquiry.inquiryId,
        { messageId: displayedMessage.messageId },
        careManagerUser,
      );

      expect(managerQuery).toHaveBeenCalledWith(
        expect.stringContaining('ON CONFLICT (inquiry_id, user_id)'),
        expect.any(Array),
      );

      expect(managerQuery).toHaveBeenCalledWith(
        expect.stringMatching(
          /WHERE\s+EXCLUDED\.last_read_at\s*>\s*inquiry_read_status\.last_read_at/,
        ),
        expect.any(Array),
      );
    });

    it('指定メッセージが問い合わせ内に存在しない場合は404になる', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);
      inquiryMessageRepository.findOne.mockResolvedValue(null);

      await expect(
        service.markAsRead(
          ownInquiry.inquiryId,
          { messageId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' },
          careManagerUser,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(managerQuery).not.toHaveBeenCalled();
    });

    it('既読処理をトランザクション内で実行する', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);
      inquiryMessageRepository.findOne.mockResolvedValue(displayedMessage);

      await service.markAsRead(
        ownInquiry.inquiryId,
        { messageId: displayedMessage.messageId },
        careManagerUser,
      );

      expect(dataSource.transaction).toHaveBeenCalledTimes(1);
      expect(managerQuery).toHaveBeenCalledTimes(1);
    });

    it('問い合わせが存在しない場合は404になる', async () => {
      inquiryRepository.findOne.mockResolvedValue(null);

      await expect(
        service.markAsRead(
          ownInquiry.inquiryId,
          { messageId: displayedMessage.messageId },
          careManagerUser,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(inquiryMessageRepository.findOne).not.toHaveBeenCalled();
      expect(managerQuery).not.toHaveBeenCalled();
    });

    it('他のケアマネの問い合わせを既読にする場合は403になる', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);

      await expect(
        service.markAsRead(
          ownInquiry.inquiryId,
          { messageId: displayedMessage.messageId },
          anotherCareManagerUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(inquiryMessageRepository.findOne).not.toHaveBeenCalled();
      expect(managerQuery).not.toHaveBeenCalled();
    });

    it('問い合わせIDとメッセージIDの両方で対象メッセージを検索する', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);
      inquiryMessageRepository.findOne.mockResolvedValue(displayedMessage);

      await service.markAsRead(
        ownInquiry.inquiryId,
        { messageId: displayedMessage.messageId },
        careManagerUser,
      );

      expect(inquiryMessageRepository.findOne).toHaveBeenCalledWith({
        where: {
          inquiryId: ownInquiry.inquiryId,
          messageId: displayedMessage.messageId,
        },
      });
    });

    it('既読情報のUPSERTに失敗した場合はDBエラーを伝播する', async () => {
      inquiryRepository.findOne.mockResolvedValue(ownInquiry);
      inquiryMessageRepository.findOne.mockResolvedValue(displayedMessage);

      const databaseError = new Error('Database query failed');

      managerQuery.mockRejectedValueOnce(databaseError);

      await expect(
        service.markAsRead(
          ownInquiry.inquiryId,
          { messageId: displayedMessage.messageId },
          careManagerUser,
        ),
      ).rejects.toBe(databaseError);

      expect(managerQuery).toHaveBeenCalledTimes(1);
    });
  });
});
