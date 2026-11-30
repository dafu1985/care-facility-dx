import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';

import type { AuthenticatedUser } from '../../src/modules/auth/jwt.strategy';

import {
  User,
  UserRole,
  UserStatus,
} from '../../src/modules/users/entities/user.entity';

import {
  Facility,
  FacilityStatus,
} from '../../src/modules/facilities/entities/facility.entity';

import { FacilityType } from '../../src/modules/facilities/entities/facility-type.entity';

import {
  FacilityStaff,
  FacilityStaffRole,
  FacilityStaffStatus,
} from '../../src/modules/facilities/entities/facility-staff.entity';

import {
  Inquiry,
  InquiryStatus,
} from '../../src/modules/inquiries/entities/inquiry.entity';

import { InquiryMessageType } from '../../src/modules/inquiries/entities/inquiry-message.entity';

export const INQUIRY_TEST_MESSAGE_TIMESTAMPS = {
  older: '2026-01-01T10:00:00.123100Z',
  middle: '2026-01-01T10:00:00.123500Z',
  newer: '2026-01-01T10:00:00.123900Z',
} as const;

export interface InquiryTestMessage {
  messageId: string;
  createdAt: string;
}

export interface InquiryTestFixture {
  fixtureId: string;

  careManagerUser: AuthenticatedUser;
  facilityUser: AuthenticatedUser;
  adminUser: AuthenticatedUser;
  otherCareManagerUser: AuthenticatedUser;

  facilityTypeId: string;
  facilityId: string;
  facilityStaffId: string;
  inquiryId: string;

  messages: {
    older: InquiryTestMessage;
    middle: InquiryTestMessage;
    newer: InquiryTestMessage;
  };
}

/**
 * テスト専用DBであることを確認する。
 */
async function assertTestDatabase(dataSource: DataSource): Promise<void> {
  const result = await dataSource.query<Array<{ database_name: string }>>(
    'SELECT current_database() AS database_name',
  );

  if (
    result.length !== 1 ||
    result[0].database_name !== 'care_facility_dx_test'
  ) {
    throw new Error('Unsafe database connection. Fixture operation aborted.');
  }
}

/**
 * 問い合わせ既読処理の結合テスト用データを生成する。
 */
export async function createInquiryTestFixture(
  dataSource: DataSource,
): Promise<InquiryTestFixture> {
  await assertTestDatabase(dataSource);

  const fixtureId = randomUUID();

  return dataSource.transaction(async (manager) => {
    const userRepository = manager.getRepository(User);

    const createUser = async (
      role: UserRole,
      label: string,
    ): Promise<AuthenticatedUser> => {
      const user = await userRepository.save(
        userRepository.create({
          role,
          email: `${label}-${fixtureId}@example.test`,
          passwordHash: null,
          status: UserStatus.ACTIVE,
        }),
      );

      return {
        userId: user.userId,
        role: user.role,
        email: user.email,
      };
    };

    // 1. テストユーザーの生成
    const careManagerUser = await createUser(
      UserRole.CARE_MANAGER,
      'care-manager',
    );

    const facilityUser = await createUser(UserRole.FACILITY, 'facility');

    const adminUser = await createUser(UserRole.ADMIN, 'admin');

    const otherCareManagerUser = await createUser(
      UserRole.CARE_MANAGER,
      'other-care-manager',
    );

    // 2. 施設種別の生成
    const facilityTypeRepository = manager.getRepository(FacilityType);

    const facilityType = await facilityTypeRepository.save(
      facilityTypeRepository.create({
        name: `Integration Test ${fixtureId}`,
        description: 'Integration test fixture',
      }),
    );

    // 3. 施設の生成
    const facilityRepository = manager.getRepository(Facility);

    const facility = await facilityRepository.save(
      facilityRepository.create({
        facilityTypeId: facilityType.facilityTypeId,
        name: `Integration Test Facility ${fixtureId}`,
        postalCode: null,
        address: null,
        area: '新潟市',
        phone: null,
        description: null,
        status: FacilityStatus.ACTIVE,
      }),
    );

    // 4. 施設スタッフの生成
    const facilityStaffRepository = manager.getRepository(FacilityStaff);

    const facilityStaff = await facilityStaffRepository.save(
      facilityStaffRepository.create({
        userId: facilityUser.userId,
        facilityId: facility.facilityId,
        role: FacilityStaffRole.STAFF,
        status: FacilityStaffStatus.ACTIVE,
      }),
    );

    // 5. 問い合わせの生成
    const inquiryRepository = manager.getRepository(Inquiry);

    const inquiry = await inquiryRepository.save(
      inquiryRepository.create({
        facilityId: facility.facilityId,
        createdByUserId: careManagerUser.userId,
        placementCaseId: null,
        candidateFacilityId: null,
        subject: `Integration Test Inquiry ${fixtureId}`,
        status: InquiryStatus.OPEN,
        lastMessageAt: null,
      }),
    );

    // 6. メッセージの生成
    // JavaScript Dateを経由せず、SQLで日時を登録する。
    const createMessage = async (
      body: string,
      createdAt: string,
    ): Promise<InquiryTestMessage> => {
      const messageId = randomUUID();

      await manager.query(
        `
        INSERT INTO inquiry_message (
          message_id,
          inquiry_id,
          sender_user_id,
          type,
          body,
          created_at
        )
        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6::timestamptz
        )
        `,
        [
          messageId,
          inquiry.inquiryId,
          facilityUser.userId,
          InquiryMessageType.MESSAGE,
          body,
          createdAt,
        ],
      );

      return {
        messageId,
        createdAt,
      };
    };

    const older = await createMessage(
      'Integration test message A',
      INQUIRY_TEST_MESSAGE_TIMESTAMPS.older,
    );

    const middle = await createMessage(
      'Integration test message B',
      INQUIRY_TEST_MESSAGE_TIMESTAMPS.middle,
    );

    const newer = await createMessage(
      'Integration test message C',
      INQUIRY_TEST_MESSAGE_TIMESTAMPS.newer,
    );

    // 7. 問い合わせの最新メッセージ日時を更新
    await manager.query(
      `
      UPDATE inquiry
      SET last_message_at = $2::timestamptz
      WHERE inquiry_id = $1
      `,
      [inquiry.inquiryId, newer.createdAt],
    );

    return {
      fixtureId,

      careManagerUser,
      facilityUser,
      adminUser,
      otherCareManagerUser,

      facilityTypeId: facilityType.facilityTypeId,
      facilityId: facility.facilityId,
      facilityStaffId: facilityStaff.facilityStaffId,
      inquiryId: inquiry.inquiryId,

      messages: {
        older,
        middle,
        newer,
      },
    };
  });
}

/**
 * 問い合わせ既読処理の結合テスト用データを削除する。
 */
export async function deleteInquiryTestFixture(
  dataSource: DataSource,
  fixture: InquiryTestFixture,
): Promise<void> {
  await assertTestDatabase(dataSource);

  await dataSource.transaction(async (manager) => {
    // 1. 既読状態の削除
    await manager.query(
      `
      DELETE FROM inquiry_read_status
      WHERE inquiry_id = $1
      `,
      [fixture.inquiryId],
    );

    // 2. 問い合わせメッセージの削除
    await manager.query(
      `
      DELETE FROM inquiry_message
      WHERE inquiry_id = $1
      `,
      [fixture.inquiryId],
    );

    // 3. 問い合わせの削除
    await manager.getRepository(Inquiry).delete({
      inquiryId: fixture.inquiryId,
    });

    // 4. 施設スタッフの削除
    await manager.getRepository(FacilityStaff).delete({
      facilityStaffId: fixture.facilityStaffId,
    });

    // 5. 施設の削除
    await manager.getRepository(Facility).delete({
      facilityId: fixture.facilityId,
    });

    // 6. 施設種別の削除
    await manager.getRepository(FacilityType).delete({
      facilityTypeId: fixture.facilityTypeId,
    });

    // 7. テストユーザーの削除
    const userIds = [
      fixture.careManagerUser.userId,
      fixture.facilityUser.userId,
      fixture.adminUser.userId,
      fixture.otherCareManagerUser.userId,
    ];

    await manager.getRepository(User).delete(userIds);
  });
}
