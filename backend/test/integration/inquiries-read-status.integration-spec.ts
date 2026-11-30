import { DataSource } from 'typeorm';

import { initializeTestDataSource } from '../helpers/test-data-source';

import {
  createInquiryTestFixture,
  deleteInquiryTestFixture,
} from '../helpers/inquiry-test-fixtures';

import type { InquiryTestFixture } from '../helpers/inquiry-test-fixtures';

import { InquiriesService } from '../../src/modules/inquiries/inquiries.service';

import { InquiryReadStatus } from '../../src/modules/inquiries/entities/inquiry-read-status.entity';

import { randomUUID } from 'node:crypto';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

interface ReadStatusRow {
  inquiry_read_status_id: string;
  inquiry_id: string;
  user_id: string;
  last_read_at: string;
  created_at: string;
  updated_at: string;
}

describe('InquiriesService read status integration', () => {
  let dataSource: DataSource;
  let service: InquiriesService;
  let fixture: InquiryTestFixture | undefined;

  beforeAll(async () => {
    dataSource = await initializeTestDataSource();

    await dataSource.runMigrations({
      transaction: 'all',
    });

    service = new InquiriesService(dataSource);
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

  /**
   * 現在のテスト用Fixtureを取得する。
   */
  function getFixture(): InquiryTestFixture {
    if (!fixture) {
      throw new Error('Fixture is not initialized.');
    }

    return fixture;
  }

  /**
   * 指定ユーザーの既読状態を取得する。
   *
   * JavaScript Dateへの変換を避けるため、
   * PostgreSQL側で日時を文字列化する。
   */
  async function getReadStatusRows(
    inquiryId: string,
    userId: string,
  ): Promise<ReadStatusRow[]> {
    return dataSource.query<ReadStatusRow[]>(
      `
      SELECT
        inquiry_read_status_id,
        inquiry_id,
        user_id,
        to_char(
          last_read_at AT TIME ZONE 'UTC',
          'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
        ) AS last_read_at,
        to_char(
          created_at AT TIME ZONE 'UTC',
          'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
        ) AS created_at,
        to_char(
          updated_at AT TIME ZONE 'UTC',
          'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
        ) AS updated_at
      FROM inquiry_read_status
      WHERE inquiry_id = $1
        AND user_id = $2
      `,
      [inquiryId, userId],
    );
  }

  describe('initial state', () => {
    it('should initialize the actual InquiriesService', () => {
      expect(service).toBeInstanceOf(InquiriesService);
      expect(dataSource.isInitialized).toBe(true);
    });

    it('should not have any initial read status records', async () => {
      const current = getFixture();

      const count = await dataSource.getRepository(InquiryReadStatus).countBy({
        inquiryId: current.inquiryId,
      });

      expect(count).toBe(0);

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toEqual([]);
    });

    it('should return three unread messages initially', async () => {
      const current = getFixture();

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary.totalUnreadCount).toBe(3);
      expect(summary.unreadInquiryCount).toBe(1);
      expect(summary.inquiries).toHaveLength(1);

      expect(summary.inquiries[0]).toEqual({
        inquiryId: current.inquiryId,
        unreadCount: 3,
        latestUnreadMessageAt: new Date(current.messages.newer.createdAt),
      });
    });
  });

  describe('initial mark as read', () => {
    it('should create one read status record', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      const count = await dataSource.getRepository(InquiryReadStatus).countBy({
        inquiryId: current.inquiryId,
      });

      expect(count).toBe(1);
    });

    it('should store the correct inquiry and user IDs', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0]).toMatchObject({
        inquiry_id: current.inquiryId,
        user_id: current.careManagerUser.userId,
      });

      expect(rows[0].inquiry_read_status_id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
    });

    it('should preserve the exact message timestamp on initial read', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.older.createdAt);
    });

    it('should initialize created_at and updated_at', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      const timestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/;

      expect(rows[0].created_at).toMatch(timestampPattern);

      expect(rows[0].updated_at).toMatch(timestampPattern);

      expect(rows[0].created_at).toBe(rows[0].updated_at);
    });

    it('should reduce the unread count from three to two', async () => {
      const current = getFixture();

      const before = await service.getUnreadSummary(current.careManagerUser);

      expect(before.totalUnreadCount).toBe(3);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const after = await service.getUnreadSummary(current.careManagerUser);

      expect(after.totalUnreadCount).toBe(2);
      expect(after.unreadInquiryCount).toBe(1);
      expect(after.inquiries).toHaveLength(1);

      expect(after.inquiries[0]).toEqual({
        inquiryId: current.inquiryId,
        unreadCount: 2,
        latestUnreadMessageAt: new Date(current.messages.newer.createdAt),
      });
    });
  });

  describe('advance read status', () => {
    it('should update the existing record without creating a duplicate', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].inquiry_read_status_id).toBe(
        before[0].inquiry_read_status_id,
      );

      const count = await dataSource.getRepository(InquiryReadStatus).countBy({
        inquiryId: current.inquiryId,
      });

      expect(count).toBe(1);
    });

    it('should advance last_read_at with microsecond precision', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      expect(before[0].last_read_at).toBe(current.messages.older.createdAt);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].last_read_at).toBe(current.messages.middle.createdAt);

      expect(after[0].last_read_at).not.toBe(before[0].last_read_at);
    });

    it('should preserve created_at when advancing read status', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].created_at).toBe(before[0].created_at);
    });

    it('should update updated_at when advancing read status', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      // DB側で日時の差を確保する。
      await dataSource.query('SELECT pg_sleep(0.01)');

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      // UTC・固定長の日時文字列で比較する。
      // JavaScript Dateによる精度欠落を避ける。
      expect(after[0].updated_at > before[0].updated_at).toBe(true);
    });

    it('should reduce the unread count from two to one', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const before = await service.getUnreadSummary(current.careManagerUser);

      expect(before.totalUnreadCount).toBe(2);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const after = await service.getUnreadSummary(current.careManagerUser);

      expect(after.totalUnreadCount).toBe(1);
      expect(after.unreadInquiryCount).toBe(1);
      expect(after.inquiries).toHaveLength(1);

      expect(after.inquiries[0]).toEqual({
        inquiryId: current.inquiryId,
        unreadCount: 1,
        latestUnreadMessageAt: new Date(current.messages.newer.createdAt),
      });
    });
  });

  describe('prevent read status regression', () => {
    it('should not move last_read_at backwards', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      expect(before[0].last_read_at).toBe(current.messages.middle.createdAt);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].last_read_at).toBe(current.messages.middle.createdAt);

      expect(after[0].last_read_at).toBe(before[0].last_read_at);
    });

    it('should preserve the existing record without creating a duplicate', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].inquiry_read_status_id).toBe(
        before[0].inquiry_read_status_id,
      );

      const count = await dataSource.getRepository(InquiryReadStatus).countBy({
        inquiryId: current.inquiryId,
      });

      expect(count).toBe(1);
    });

    it('should preserve created_at and updated_at for an older message', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      // 不要な更新が発生した場合に検出できるよう、
      // DB側で日時の差を確保する。
      await dataSource.query('SELECT pg_sleep(0.01)');

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].created_at).toBe(before[0].created_at);

      expect(after[0].updated_at).toBe(before[0].updated_at);

      // 既読レコード全体が変更されていないことを確認する。
      expect(after).toEqual(before);
    });

    it('should not increase the unread count for an older message', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const before = await service.getUnreadSummary(current.careManagerUser);

      expect(before.totalUnreadCount).toBe(1);
      expect(before.unreadInquiryCount).toBe(1);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const after = await service.getUnreadSummary(current.careManagerUser);

      expect(after.totalUnreadCount).toBe(1);
      expect(after.unreadInquiryCount).toBe(1);

      expect(after).toEqual(before);
    });
  });

  describe('idempotent mark as read', () => {
    it('should allow marking the same message as read repeatedly', async () => {
      const current = getFixture();

      const dto = {
        messageId: current.messages.middle.messageId,
      };

      await service.markAsRead(current.inquiryId, dto, current.careManagerUser);

      for (let i = 0; i < 3; i++) {
        await expect(
          service.markAsRead(current.inquiryId, dto, current.careManagerUser),
        ).resolves.toBeUndefined();
      }

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.middle.createdAt);

      const count = await dataSource.getRepository(InquiryReadStatus).countBy({
        inquiryId: current.inquiryId,
      });

      expect(count).toBe(1);
    });

    it('should preserve the entire read status record for the same message', async () => {
      const current = getFixture();

      const dto = {
        messageId: current.messages.middle.messageId,
      };

      await service.markAsRead(current.inquiryId, dto, current.careManagerUser);

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      expect(before[0].last_read_at).toBe(current.messages.middle.createdAt);

      // 不要な更新を検出するため、
      // DB側で日時の差を確保する。
      await dataSource.query('SELECT pg_sleep(0.01)');

      await service.markAsRead(current.inquiryId, dto, current.careManagerUser);

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].inquiry_read_status_id).toBe(
        before[0].inquiry_read_status_id,
      );

      expect(after[0].last_read_at).toBe(before[0].last_read_at);

      expect(after[0].created_at).toBe(before[0].created_at);

      expect(after[0].updated_at).toBe(before[0].updated_at);

      expect(after).toEqual(before);
    });

    it('should preserve the unread summary for the same message', async () => {
      const current = getFixture();

      const dto = {
        messageId: current.messages.middle.messageId,
      };

      await service.markAsRead(current.inquiryId, dto, current.careManagerUser);

      const before = await service.getUnreadSummary(current.careManagerUser);

      expect(before.totalUnreadCount).toBe(1);
      expect(before.unreadInquiryCount).toBe(1);

      await service.markAsRead(current.inquiryId, dto, current.careManagerUser);

      const after = await service.getUnreadSummary(current.careManagerUser);

      expect(after.totalUnreadCount).toBe(1);
      expect(after.unreadInquiryCount).toBe(1);
      expect(after.inquiries).toHaveLength(1);

      expect(after).toEqual(before);
    });
  });

  describe('read status isolation between users', () => {
    it('should create separate read status records for different users', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.adminUser,
      );

      const careManagerRows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      const adminRows = await getReadStatusRows(
        current.inquiryId,
        current.adminUser.userId,
      );

      expect(careManagerRows).toHaveLength(1);
      expect(adminRows).toHaveLength(1);

      expect(careManagerRows[0].inquiry_read_status_id).not.toBe(
        adminRows[0].inquiry_read_status_id,
      );

      expect(careManagerRows[0].user_id).toBe(current.careManagerUser.userId);

      expect(adminRows[0].user_id).toBe(current.adminUser.userId);

      expect(careManagerRows[0].last_read_at).toBe(
        current.messages.middle.createdAt,
      );

      expect(adminRows[0].last_read_at).toBe(current.messages.older.createdAt);

      const count = await dataSource.getRepository(InquiryReadStatus).countBy({
        inquiryId: current.inquiryId,
      });

      expect(count).toBe(2);
    });

    it('should not modify another user read status when advancing a read position', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.adminUser,
      );

      const adminBefore = await getReadStatusRows(
        current.inquiryId,
        current.adminUser.userId,
      );

      expect(adminBefore).toHaveLength(1);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.newer.messageId,
        },
        current.careManagerUser,
      );

      const careManagerAfter = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      const adminAfter = await getReadStatusRows(
        current.inquiryId,
        current.adminUser.userId,
      );

      expect(careManagerAfter).toHaveLength(1);

      expect(careManagerAfter[0].last_read_at).toBe(
        current.messages.newer.createdAt,
      );

      expect(adminAfter).toEqual(adminBefore);

      expect(adminAfter[0].last_read_at).toBe(current.messages.older.createdAt);
    });

    it('should not change admin unread count when the care manager reads messages', async () => {
      const current = getFixture();

      const adminBefore = await service.getUnreadSummary(current.adminUser);

      const adminInquiryBefore = adminBefore.inquiries.find(
        (item) => item.inquiryId === current.inquiryId,
      );

      expect(adminInquiryBefore?.unreadCount).toBe(3);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const careManagerAfter = await service.getUnreadSummary(
        current.careManagerUser,
      );

      const adminAfter = await service.getUnreadSummary(current.adminUser);

      const adminInquiryAfter = adminAfter.inquiries.find(
        (item) => item.inquiryId === current.inquiryId,
      );

      expect(careManagerAfter.totalUnreadCount).toBe(1);

      expect(adminInquiryAfter?.unreadCount).toBe(3);

      expect(adminInquiryAfter).toEqual(adminInquiryBefore);
    });

    it('should not change care manager unread count when admin reads messages', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const careManagerBefore = await service.getUnreadSummary(
        current.careManagerUser,
      );

      expect(careManagerBefore.totalUnreadCount).toBe(1);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.adminUser,
      );

      const adminAfter = await service.getUnreadSummary(current.adminUser);

      const adminInquiryAfter = adminAfter.inquiries.find(
        (item) => item.inquiryId === current.inquiryId,
      );

      const careManagerAfter = await service.getUnreadSummary(
        current.careManagerUser,
      );

      expect(adminInquiryAfter?.unreadCount).toBe(2);

      expect(careManagerAfter.totalUnreadCount).toBe(1);

      expect(careManagerAfter).toEqual(careManagerBefore);
    });
  });

  describe('unread summary normalization', () => {
    it('should reduce the unread count progressively from three to zero', async () => {
      const current = getFixture();

      const initial = await service.getUnreadSummary(current.careManagerUser);

      expect(initial.totalUnreadCount).toBe(3);
      expect(initial.unreadInquiryCount).toBe(1);

      const steps = [
        {
          messageId: current.messages.older.messageId,
          expectedUnreadCount: 2,
        },
        {
          messageId: current.messages.middle.messageId,
          expectedUnreadCount: 1,
        },
        {
          messageId: current.messages.newer.messageId,
          expectedUnreadCount: 0,
        },
      ];

      for (const step of steps) {
        await service.markAsRead(
          current.inquiryId,
          {
            messageId: step.messageId,
          },
          current.careManagerUser,
        );

        const summary = await service.getUnreadSummary(current.careManagerUser);

        expect(summary.totalUnreadCount).toBe(step.expectedUnreadCount);

        expect(summary.unreadInquiryCount).toBe(
          step.expectedUnreadCount > 0 ? 1 : 0,
        );

        expect(summary.inquiries).toHaveLength(
          step.expectedUnreadCount > 0 ? 1 : 0,
        );
      }
    });

    it('should clear all unread messages when marking the latest message directly', async () => {
      const current = getFixture();

      const before = await service.getUnreadSummary(current.careManagerUser);

      expect(before.totalUnreadCount).toBe(3);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.newer.messageId,
        },
        current.careManagerUser,
      );

      const after = await service.getUnreadSummary(current.careManagerUser);

      expect(after.totalUnreadCount).toBe(0);

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.newer.createdAt);
    });

    it('should remove the inquiry from the unread summary when all messages are read', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.newer.messageId,
        },
        current.careManagerUser,
      );

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });
    });

    it('should not restore unread messages after an older read request', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.newer.messageId,
        },
        current.careManagerUser,
      );

      const before = await service.getUnreadSummary(current.careManagerUser);

      expect(before.totalUnreadCount).toBe(0);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const after = await service.getUnreadSummary(current.careManagerUser);

      expect(after).toEqual(before);

      expect(after).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.newer.createdAt);
    });

    it('should exclude messages sent by the current user from the unread summary', async () => {
      const current = getFixture();

      // Fixture内の3件のメッセージは、
      // すべて施設職員が送信したメッセージである。
      const facilitySummary = await service.getUnreadSummary(
        current.facilityUser,
      );

      expect(facilitySummary).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });

      // 受信側のケアマネには3件の未読が存在する。
      const careManagerSummary = await service.getUnreadSummary(
        current.careManagerUser,
      );

      expect(careManagerSummary.totalUnreadCount).toBe(3);
      expect(careManagerSummary.unreadInquiryCount).toBe(1);

      expect(careManagerSummary.inquiries[0]).toMatchObject({
        inquiryId: current.inquiryId,
        unreadCount: 3,
      });
    });
  });

  describe('read status access control and resource validation', () => {
    it('should reject marking a nonexistent inquiry as read', async () => {
      const current = getFixture();

      await expect(
        service.markAsRead(
          randomUUID(),
          {
            messageId: current.messages.newer.messageId,
          },
          current.careManagerUser,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      const count = await dataSource.getRepository(InquiryReadStatus).countBy({
        userId: current.careManagerUser.userId,
      });

      expect(count).toBe(0);
    });

    it('should reject marking a nonexistent message as read', async () => {
      const current = getFixture();

      await expect(
        service.markAsRead(
          current.inquiryId,
          {
            messageId: randomUUID(),
          },
          current.careManagerUser,
        ),
      ).rejects.toBeInstanceOf(NotFoundException);

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(0);
    });

    it('should reject a message belonging to another inquiry', async () => {
      const current = getFixture();

      const another = await createInquiryTestFixture(dataSource);

      try {
        await expect(
          service.markAsRead(
            current.inquiryId,
            {
              messageId: another.messages.newer.messageId,
            },
            current.careManagerUser,
          ),
        ).rejects.toBeInstanceOf(NotFoundException);

        const currentRows = await getReadStatusRows(
          current.inquiryId,
          current.careManagerUser.userId,
        );

        const anotherRows = await getReadStatusRows(
          another.inquiryId,
          current.careManagerUser.userId,
        );

        expect(currentRows).toHaveLength(0);
        expect(anotherRows).toHaveLength(0);
      } finally {
        await deleteInquiryTestFixture(dataSource, another);
      }
    });

    it('should reject marking an inquiry as read by an unauthorized care manager', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const ownerBefore = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(ownerBefore).toHaveLength(1);

      await expect(
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.newer.messageId,
          },
          current.otherCareManagerUser,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);

      const unauthorizedRows = await getReadStatusRows(
        current.inquiryId,
        current.otherCareManagerUser.userId,
      );

      const ownerAfter = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(unauthorizedRows).toHaveLength(0);
      expect(ownerAfter).toEqual(ownerBefore);
    });

    it('should allow an authorized facility user to mark an inquiry as read', async () => {
      const current = getFixture();

      await expect(
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.newer.messageId,
          },
          current.facilityUser,
        ),
      ).resolves.toBeUndefined();

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.facilityUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].user_id).toBe(current.facilityUser.userId);

      expect(rows[0].last_read_at).toBe(current.messages.newer.createdAt);

      const careManagerRows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(careManagerRows).toHaveLength(0);

      const careManagerSummary = await service.getUnreadSummary(
        current.careManagerUser,
      );

      expect(careManagerSummary.totalUnreadCount).toBe(3);
    });

    it('should exclude inaccessible inquiries from another care manager unread summary', async () => {
      const current = getFixture();

      const summary = await service.getUnreadSummary(
        current.otherCareManagerUser,
      );

      expect(summary).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });

      const ownerSummary = await service.getUnreadSummary(
        current.careManagerUser,
      );

      expect(ownerSummary.totalUnreadCount).toBe(3);
      expect(ownerSummary.unreadInquiryCount).toBe(1);
    });
  });

  describe('microsecond timestamp precision', () => {
    it('should reproduce JavaScript Date precision loss within the same millisecond', () => {
      const current = getFixture();

      const older = new Date(current.messages.older.createdAt);

      const middle = new Date(current.messages.middle.createdAt);

      const newer = new Date(current.messages.newer.createdAt);

      // JavaScript Dateではマイクロ秒を区別できない。
      expect(older.getTime()).toBe(middle.getTime());

      expect(middle.getTime()).toBe(newer.getTime());

      expect(older.toISOString()).toBe('2026-01-01T10:00:00.123Z');

      // 元のタイムスタンプ文字列は異なる。
      expect(
        new Set([
          current.messages.older.createdAt,
          current.messages.middle.createdAt,
          current.messages.newer.createdAt,
        ]).size,
      ).toBe(3);
    });

    it('should distinguish timestamps within the same millisecond in PostgreSQL', async () => {
      const current = getFixture();

      const rows = await dataSource.query<
        {
          distinct_timestamp_count: number;
          distinct_millisecond_count: number;
        }[]
      >(
        `
        SELECT
          COUNT(DISTINCT created_at)::int
            AS distinct_timestamp_count,
          COUNT(
            DISTINCT date_trunc(
              'milliseconds',
              created_at
            )
          )::int AS distinct_millisecond_count
        FROM inquiry_message
        WHERE inquiry_id = $1
        `,
        [current.inquiryId],
      );

      expect(rows).toHaveLength(1);

      // PostgreSQLのマイクロ秒精度では3件を区別できる。
      expect(rows[0].distinct_timestamp_count).toBe(3);

      // ミリ秒単位ではすべて同一時刻になる。
      expect(rows[0].distinct_millisecond_count).toBe(1);
    });

    it('should advance the read position accurately within the same millisecond', async () => {
      const current = getFixture();

      const steps = [
        {
          message: current.messages.older,
          expectedUnreadCount: 2,
        },
        {
          message: current.messages.middle,
          expectedUnreadCount: 1,
        },
        {
          message: current.messages.newer,
          expectedUnreadCount: 0,
        },
      ];

      let previousReadAt: string | undefined;
      let previousRecordId: string | undefined;

      for (const step of steps) {
        await service.markAsRead(
          current.inquiryId,
          {
            messageId: step.message.messageId,
          },
          current.careManagerUser,
        );

        const rows = await getReadStatusRows(
          current.inquiryId,
          current.careManagerUser.userId,
        );

        expect(rows).toHaveLength(1);

        const row = rows[0];

        // マイクロ秒まで完全一致すること。
        expect(row.last_read_at).toBe(step.message.createdAt);

        if (previousReadAt !== undefined) {
          expect(row.last_read_at > previousReadAt).toBe(true);

          // JavaScript Dateでは同一時刻になる。
          expect(new Date(row.last_read_at).getTime()).toBe(
            new Date(previousReadAt).getTime(),
          );
        }

        if (previousRecordId !== undefined) {
          expect(row.inquiry_read_status_id).toBe(previousRecordId);
        }

        const summary = await service.getUnreadSummary(current.careManagerUser);

        expect(summary.totalUnreadCount).toBe(step.expectedUnreadCount);

        previousReadAt = row.last_read_at;
        previousRecordId = row.inquiry_read_status_id;
      }

      const finalSummary = await service.getUnreadSummary(
        current.careManagerUser,
      );

      expect(finalSummary).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });
    });
  });

  describe('legacy read status repair', () => {
    const legacyReadAt = '2026-01-01T10:00:00.123000Z';

    async function insertLegacyReadStatus(
      current: InquiryTestFixture,
    ): Promise<void> {
      // 修正前のJavaScript Dateによる
      // マイクロ秒精度の欠落を再現する。
      await dataSource.query(
        `
        INSERT INTO inquiry_read_status (
          inquiry_id,
          user_id,
          last_read_at
        )
        VALUES ($1, $2, $3::timestamptz)
        `,
        [current.inquiryId, current.careManagerUser.userId, legacyReadAt],
      );
    }

    it('should reproduce incorrect unread counts caused by legacy timestamp precision loss', async () => {
      const current = getFixture();

      await insertLegacyReadStatus(current);

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(legacyReadAt);

      // JavaScript Dateでは同じ時刻に見える。
      expect(new Date(rows[0].last_read_at).getTime()).toBe(
        new Date(current.messages.newer.createdAt).getTime(),
      );

      // PostgreSQLでは既読日時より後に
      // 3件のメッセージが存在する。
      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary.totalUnreadCount).toBe(3);
      expect(summary.unreadInquiryCount).toBe(1);
    });

    it('should repair legacy read status with the exact message timestamp', async () => {
      const current = getFixture();

      await insertLegacyReadStatus(current);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.newer.messageId,
        },
        current.careManagerUser,
      );

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.newer.createdAt);

      expect(rows[0].last_read_at).not.toBe(legacyReadAt);
    });

    it('should preserve the existing record identity when repairing legacy read status', async () => {
      const current = getFixture();

      await insertLegacyReadStatus(current);

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      await dataSource.query('SELECT pg_sleep(0.01)');

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.newer.messageId,
        },
        current.careManagerUser,
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].inquiry_read_status_id).toBe(
        before[0].inquiry_read_status_id,
      );

      expect(after[0].created_at).toBe(before[0].created_at);

      expect(after[0].updated_at > before[0].updated_at).toBe(true);

      expect(after[0].last_read_at).toBe(current.messages.newer.createdAt);
    });

    it('should normalize the unread summary after repairing legacy read status', async () => {
      const current = getFixture();

      await insertLegacyReadStatus(current);

      const before = await service.getUnreadSummary(current.careManagerUser);

      expect(before.totalUnreadCount).toBe(3);
      expect(before.unreadInquiryCount).toBe(1);

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.newer.messageId,
        },
        current.careManagerUser,
      );

      const after = await service.getUnreadSummary(current.careManagerUser);

      expect(after).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });
    });
  });

  describe('concurrent initial read status creation', () => {
    it('should create only one record for concurrent reads of the same message', async () => {
      const current = getFixture();

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(0);

      const results = await Promise.allSettled([
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.newer.messageId,
          },
          current.careManagerUser,
        ),
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.newer.messageId,
          },
          current.careManagerUser,
        ),
      ]);

      expect(results).toEqual([
        { status: 'fulfilled', value: undefined },
        { status: 'fulfilled', value: undefined },
      ]);

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.newer.createdAt);

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary.totalUnreadCount).toBe(0);
    });

    it('should preserve the latest timestamp for concurrent initial reads of different messages', async () => {
      const current = getFixture();

      const results = await Promise.allSettled([
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.older.messageId,
          },
          current.careManagerUser,
        ),
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.middle.messageId,
          },
          current.careManagerUser,
        ),
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.newer.messageId,
          },
          current.careManagerUser,
        ),
      ]);

      expect(results).toEqual(
        Array.from({ length: 3 }, () => ({
          status: 'fulfilled',
          value: undefined,
        })),
      );

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.newer.createdAt);

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });
    });

    it('should preserve the latest timestamp when concurrent initial reads are started in reverse order', async () => {
      const current = getFixture();

      const results = await Promise.allSettled([
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.newer.messageId,
          },
          current.careManagerUser,
        ),
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.middle.messageId,
          },
          current.careManagerUser,
        ),
        service.markAsRead(
          current.inquiryId,
          {
            messageId: current.messages.older.messageId,
          },
          current.careManagerUser,
        ),
      ]);

      expect(results).toEqual(
        Array.from({ length: 3 }, () => ({
          status: 'fulfilled',
          value: undefined,
        })),
      );

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.newer.createdAt);

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary.totalUnreadCount).toBe(0);
    });

    it('should handle ten concurrent initial read requests without duplicate records', async () => {
      const current = getFixture();

      const messageIds = [
        current.messages.older.messageId,
        current.messages.middle.messageId,
        current.messages.newer.messageId,
      ];

      const results = await Promise.allSettled(
        Array.from({ length: 10 }, (_, index) =>
          service.markAsRead(
            current.inquiryId,
            {
              messageId: messageIds[index % messageIds.length],
            },
            current.careManagerUser,
          ),
        ),
      );

      expect(results).toEqual(
        Array.from({ length: 10 }, () => ({
          status: 'fulfilled',
          value: undefined,
        })),
      );

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.newer.createdAt);

      const count = await dataSource.getRepository(InquiryReadStatus).countBy({
        inquiryId: current.inquiryId,
      });

      expect(count).toBe(1);

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });
    });
  });

  describe('concurrent read status updates', () => {
    async function markMessagesConcurrently(
      current: InquiryTestFixture,
      messageIds: string[],
    ): Promise<void> {
      const results = await Promise.allSettled(
        messageIds.map((messageId) =>
          service.markAsRead(
            current.inquiryId,
            { messageId },
            current.careManagerUser,
          ),
        ),
      );

      expect(results).toEqual(
        Array.from({ length: messageIds.length }, () => ({
          status: 'fulfilled',
          value: undefined,
        })),
      );
    }

    it('should preserve the latest timestamp during concurrent updates', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      await markMessagesConcurrently(current, [
        current.messages.middle.messageId,
        current.messages.newer.messageId,
      ]);

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].last_read_at).toBe(current.messages.newer.createdAt);

      expect(after[0].inquiry_read_status_id).toBe(
        before[0].inquiry_read_status_id,
      );

      expect(after[0].created_at).toBe(before[0].created_at);

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary.totalUnreadCount).toBe(0);
    });

    it('should preserve the latest timestamp when concurrent updates are started in reverse order', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      await markMessagesConcurrently(current, [
        current.messages.newer.messageId,
        current.messages.middle.messageId,
        current.messages.older.messageId,
      ]);

      const rows = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(rows).toHaveLength(1);

      expect(rows[0].last_read_at).toBe(current.messages.newer.createdAt);

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });
    });

    it('should prevent regression during concurrent reads of older messages', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.newer.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      await dataSource.query('SELECT pg_sleep(0.01)');

      await markMessagesConcurrently(current, [
        current.messages.older.messageId,
        current.messages.middle.messageId,
        current.messages.older.messageId,
      ]);

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      // 古い既読リクエストでは、
      // updated_atを含むレコード全体が変化しない。
      expect(after).toEqual(before);

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary.totalUnreadCount).toBe(0);
    });

    it('should preserve idempotency during concurrent reads of the same message', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.middle.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      const summaryBefore = await service.getUnreadSummary(
        current.careManagerUser,
      );

      expect(summaryBefore.totalUnreadCount).toBe(1);

      await dataSource.query('SELECT pg_sleep(0.01)');

      await markMessagesConcurrently(
        current,
        Array.from({ length: 5 }, () => current.messages.middle.messageId),
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toEqual(before);

      const summaryAfter = await service.getUnreadSummary(
        current.careManagerUser,
      );

      expect(summaryAfter).toEqual(summaryBefore);
    });

    it('should handle ten concurrent updates while preserving record identity and the latest timestamp', async () => {
      const current = getFixture();

      await service.markAsRead(
        current.inquiryId,
        {
          messageId: current.messages.older.messageId,
        },
        current.careManagerUser,
      );

      const before = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(before).toHaveLength(1);

      const messageIds = [
        current.messages.newer.messageId,
        current.messages.older.messageId,
        current.messages.middle.messageId,
      ];

      await markMessagesConcurrently(
        current,
        Array.from(
          { length: 10 },
          (_, index) => messageIds[index % messageIds.length],
        ),
      );

      const after = await getReadStatusRows(
        current.inquiryId,
        current.careManagerUser.userId,
      );

      expect(after).toHaveLength(1);

      expect(after[0].inquiry_read_status_id).toBe(
        before[0].inquiry_read_status_id,
      );

      expect(after[0].created_at).toBe(before[0].created_at);

      expect(after[0].last_read_at).toBe(current.messages.newer.createdAt);

      const count = await dataSource.getRepository(InquiryReadStatus).countBy({
        inquiryId: current.inquiryId,
      });

      expect(count).toBe(1);

      const summary = await service.getUnreadSummary(current.careManagerUser);

      expect(summary).toEqual({
        totalUnreadCount: 0,
        unreadInquiryCount: 0,
        inquiries: [],
      });
    });
  });
});
