import { DataSource } from 'typeorm';

import { initializeTestDataSource } from '../helpers/test-data-source';

import {
  createInquiryTestFixture,
  deleteInquiryTestFixture,
  INQUIRY_TEST_MESSAGE_TIMESTAMPS,
} from '../helpers/inquiry-test-fixtures';

import type { InquiryTestFixture } from '../helpers/inquiry-test-fixtures';

import {
  User,
  UserRole,
  UserStatus,
} from '../../src/modules/users/entities/user.entity';

import { Facility } from '../../src/modules/facilities/entities/facility.entity';

import { FacilityType } from '../../src/modules/facilities/entities/facility-type.entity';

import {
  FacilityStaff,
  FacilityStaffStatus,
} from '../../src/modules/facilities/entities/facility-staff.entity';

import {
  Inquiry,
  InquiryStatus,
} from '../../src/modules/inquiries/entities/inquiry.entity';

import {
  InquiryMessage,
  InquiryMessageType,
} from '../../src/modules/inquiries/entities/inquiry-message.entity';

import { InquiryReadStatus } from '../../src/modules/inquiries/entities/inquiry-read-status.entity';

describe('Inquiry test fixtures', () => {
  let dataSource: DataSource;
  let fixture: InquiryTestFixture | undefined;

  beforeAll(async () => {
    dataSource = await initializeTestDataSource();

    // 他のテストの実行順序に依存しないようにする。
    await dataSource.runMigrations({
      transaction: 'all',
    });
  }, 120_000);

  beforeEach(async () => {
    fixture = await createInquiryTestFixture(dataSource);
  });

  afterEach(async () => {
    if (fixture) {
      await deleteInquiryTestFixture(dataSource, fixture);

      fixture = undefined;
    }
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  function getFixture(): InquiryTestFixture {
    if (!fixture) {
      throw new Error('Fixture is not initialized.');
    }

    return fixture;
  }

  it('should create four active test users', async () => {
    const current = getFixture();

    const expectedUsers = [
      [current.careManagerUser, UserRole.CARE_MANAGER],
      [current.facilityUser, UserRole.FACILITY],
      [current.adminUser, UserRole.ADMIN],
      [current.otherCareManagerUser, UserRole.CARE_MANAGER],
    ] as const;

    const repository = dataSource.getRepository(User);

    for (const [expectedUser, expectedRole] of expectedUsers) {
      const user = await repository.findOneByOrFail({
        userId: expectedUser.userId,
      });

      expect(user.role).toBe(expectedRole);
      expect(user.status).toBe(UserStatus.ACTIVE);
      expect(user.email).toBe(expectedUser.email);
      expect(user.passwordHash).toBeNull();
    }

    expect(new Set(expectedUsers.map(([user]) => user.userId)).size).toBe(4);
  });

  it('should create a facility type', async () => {
    const current = getFixture();

    const facilityType = await dataSource
      .getRepository(FacilityType)
      .findOneByOrFail({
        facilityTypeId: current.facilityTypeId,
      });

    expect(facilityType.name).toContain(current.fixtureId);
  });

  it('should create a facility', async () => {
    const current = getFixture();

    const facility = await dataSource.getRepository(Facility).findOneByOrFail({
      facilityId: current.facilityId,
    });

    expect(facility.facilityTypeId).toBe(current.facilityTypeId);

    expect(facility.name).toContain(current.fixtureId);
  });

  it('should create an active facility staff member', async () => {
    const current = getFixture();

    const staff = await dataSource
      .getRepository(FacilityStaff)
      .findOneByOrFail({
        facilityStaffId: current.facilityStaffId,
      });

    expect(staff.userId).toBe(current.facilityUser.userId);

    expect(staff.facilityId).toBe(current.facilityId);

    expect(staff.status).toBe(FacilityStaffStatus.ACTIVE);
  });

  it('should create an inquiry', async () => {
    const current = getFixture();

    const inquiry = await dataSource.getRepository(Inquiry).findOneByOrFail({
      inquiryId: current.inquiryId,
    });

    expect(inquiry.facilityId).toBe(current.facilityId);

    expect(inquiry.createdByUserId).toBe(current.careManagerUser.userId);

    expect(inquiry.status).toBe(InquiryStatus.OPEN);

    expect(inquiry.placementCaseId).toBeNull();
    expect(inquiry.candidateFacilityId).toBeNull();
  });

  it('should create three inquiry messages', async () => {
    const current = getFixture();

    const messages = await dataSource.getRepository(InquiryMessage).findBy({
      inquiryId: current.inquiryId,
    });

    expect(messages).toHaveLength(3);

    expect(messages.map((message) => message.messageId)).toEqual(
      expect.arrayContaining([
        current.messages.older.messageId,
        current.messages.middle.messageId,
        current.messages.newer.messageId,
      ]),
    );

    for (const message of messages) {
      expect(message.senderUserId).toBe(current.facilityUser.userId);

      expect(message.type).toBe(InquiryMessageType.MESSAGE);
    }
  });

  it('should preserve microsecond timestamp precision', async () => {
    const current = getFixture();

    const result = await dataSource.query<
      Array<{
        message_id: string;
        created_at: string;
      }>
    >(
      `
      SELECT
        message_id,
        to_char(
          created_at AT TIME ZONE 'UTC',
          'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
        ) AS created_at
      FROM inquiry_message
      WHERE inquiry_id = $1
      ORDER BY inquiry_message.created_at ASC
      `,
      [current.inquiryId],
    );

    expect(result).toEqual([
      {
        message_id: current.messages.older.messageId,
        created_at: INQUIRY_TEST_MESSAGE_TIMESTAMPS.older,
      },
      {
        message_id: current.messages.middle.messageId,
        created_at: INQUIRY_TEST_MESSAGE_TIMESTAMPS.middle,
      },
      {
        message_id: current.messages.newer.messageId,
        created_at: INQUIRY_TEST_MESSAGE_TIMESTAMPS.newer,
      },
    ]);
  });

  it('should preserve the latest message timestamp', async () => {
    const current = getFixture();

    const result = await dataSource.query<Array<{ last_message_at: string }>>(
      `
      SELECT
        to_char(
          last_message_at AT TIME ZONE 'UTC',
          'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
        ) AS last_message_at
      FROM inquiry
      WHERE inquiry_id = $1
      `,
      [current.inquiryId],
    );

    expect(result).toEqual([
      {
        last_message_at: INQUIRY_TEST_MESSAGE_TIMESTAMPS.newer,
      },
    ]);
  });

  it('should not create an initial read status', async () => {
    const current = getFixture();

    const count = await dataSource.getRepository(InquiryReadStatus).countBy({
      inquiryId: current.inquiryId,
    });

    expect(count).toBe(0);
  });

  it('should delete all fixture records', async () => {
    const current = getFixture();

    // 既読状態も削除対象になることを確認するため、
    // テスト用の既読レコードを1件作成する。
    await dataSource.query(
      `
      INSERT INTO inquiry_read_status (
        inquiry_id,
        user_id,
        last_read_at
      )
      VALUES ($1, $2, $3::timestamptz)
      `,
      [
        current.inquiryId,
        current.careManagerUser.userId,
        current.messages.newer.createdAt,
      ],
    );

    await deleteInquiryTestFixture(dataSource, current);

    expect(
      await dataSource.getRepository(InquiryReadStatus).countBy({
        inquiryId: current.inquiryId,
      }),
    ).toBe(0);

    expect(
      await dataSource.getRepository(InquiryMessage).countBy({
        inquiryId: current.inquiryId,
      }),
    ).toBe(0);

    expect(
      await dataSource.getRepository(Inquiry).countBy({
        inquiryId: current.inquiryId,
      }),
    ).toBe(0);

    expect(
      await dataSource.getRepository(FacilityStaff).countBy({
        facilityStaffId: current.facilityStaffId,
      }),
    ).toBe(0);

    expect(
      await dataSource.getRepository(Facility).countBy({
        facilityId: current.facilityId,
      }),
    ).toBe(0);

    expect(
      await dataSource.getRepository(FacilityType).countBy({
        facilityTypeId: current.facilityTypeId,
      }),
    ).toBe(0);

    const users = [
      current.careManagerUser,
      current.facilityUser,
      current.adminUser,
      current.otherCareManagerUser,
    ];

    for (const user of users) {
      expect(
        await dataSource.getRepository(User).countBy({
          userId: user.userId,
        }),
      ).toBe(0);
    }
  });

  it('should allow deleting the same fixture twice', async () => {
    const current = getFixture();

    await deleteInquiryTestFixture(dataSource, current);

    await expect(
      deleteInquiryTestFixture(dataSource, current),
    ).resolves.toBeUndefined();
  });
});
