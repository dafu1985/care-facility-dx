import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { initializeTestDataSource } from '../helpers/test-data-source';
import { createInquiryTestFixture, deleteInquiryTestFixture } from '../helpers/inquiry-test-fixtures';
import type { InquiryTestFixture } from '../helpers/inquiry-test-fixtures';
import { InquiriesService } from '../../src/modules/inquiries/inquiries.service';
import { Inquiry, InquiryStatus } from '../../src/modules/inquiries/entities/inquiry.entity';
import { FacilitiesService } from '../../src/modules/facilities/facilities.service';
import { Facility } from '../../src/modules/facilities/entities/facility.entity';
import { FacilityAvailability } from '../../src/modules/facilities/entities/facility-availability.entity';
import { FacilityStaff } from '../../src/modules/facilities/entities/facility-staff.entity';
import { FacilityRequirement } from '../../src/modules/facilities/entities/facility-requirement.entity';
import { FacilityPricing } from '../../src/modules/facilities/entities/facility-pricing.entity';
import { FacilityMedicalCapability } from '../../src/modules/facilities/entities/facility-medical-capability.entity';
import { MedicalConditionMaster } from '../../src/modules/medical-conditions/entities/medical-condition-master.entity';

describe('Facility unanswered inquiry integration', () => {
  let db: DataSource;
  let service: InquiriesService;
  let facilities: FacilitiesService;
  let fixture: InquiryTestFixture | undefined;
  let other: InquiryTestFixture | undefined;
  const active = [InquiryStatus.OPEN, InquiryStatus.IN_PROGRESS];

  beforeAll(async () => {
    db = await initializeTestDataSource();
    await db.runMigrations({ transaction: 'all' });
    service = new InquiriesService(db);
    facilities = new FacilitiesService(
      db.getRepository(Facility), db.getRepository(FacilityAvailability),
      db.getRepository(FacilityStaff), db.getRepository(FacilityRequirement),
      db.getRepository(FacilityPricing), db.getRepository(Inquiry),
      db.getRepository(FacilityMedicalCapability), db.getRepository(MedicalConditionMaster), db,
    );
  }, 120000);

  beforeEach(async () => {
    fixture = await createInquiryTestFixture(db);
  });

  afterEach(async () => {
    if (other) {
      await deleteInquiryTestFixture(db, other);
      other = undefined;
    }
    if (fixture) {
      // このテスト専用Fixture施設の追加問い合わせだけ削除する。
      await db.getRepository(Inquiry).createQueryBuilder().delete()
        .where('facility_id = :facilityId AND inquiry_id <> :inquiryId', {
          facilityId: fixture.facilityId, inquiryId: fixture.inquiryId,
        }).execute();
      await deleteInquiryTestFixture(db, fixture);
      fixture = undefined;
    }
  });

  afterAll(async () => {
    if (db?.isInitialized) await db.destroy();
  });

  function current(): InquiryTestFixture {
    if (!fixture) throw new Error('Fixture is not initialized');
    return fixture;
  }

  async function addMessage(sender: string | null, type = 'MESSAGE',
    at = '2026-01-01T10:00:01.123900Z', id = randomUUID(), inquiryId = current().inquiryId) {
    await db.query(
      `INSERT INTO inquiry_message (message_id, inquiry_id, sender_user_id, type, body, created_at)
       VALUES ($1,$2,$3,$4,$5,$6::timestamptz)`,
      [id, inquiryId, sender, type, 'STEP41 test', at],
    );
  }

  async function list(unanswered = true, page = 1, pageSize = 20) {
    const f = current();
    return service.findAll({ facilityId: f.facilityId, statuses: active, unanswered, page, pageSize }, f.facilityUser);
  }

  async function assertCount(expected: number) {
    const f = current();
    const result = await list();
    const dashboard = await facilities.getDashboard(f.facilityId, f.facilityUser);
    expect(result.total).toBe(expected);
    expect(result.items).toHaveLength(expected);
    expect(dashboard.inquirySummary.unansweredCount).toBe(expected);
    return dashboard;
  }

  it.each(active)('%sで最新MESSAGEがケアマネなら対象', async (status) => {
    const f = current();
    await db.getRepository(Inquiry).update(f.inquiryId, { status });
    await addMessage(f.careManagerUser.userId);
    await assertCount(1);
  });

  it('施設返信で除外し、ケアマネ再返信で対象に戻る', async () => {
    const f = current();
    await addMessage(f.careManagerUser.userId);
    await assertCount(1);
    await addMessage(f.facilityUser.userId, 'MESSAGE', '2026-01-01T10:00:02Z');
    await assertCount(0);
    await addMessage(f.careManagerUser.userId, 'MESSAGE', '2026-01-01T10:00:03Z');
    await assertCount(1);
  });

  it.each([InquiryStatus.ANSWERED, InquiryStatus.CLOSED, InquiryStatus.CANCELLED])(
    '%sは最新MESSAGEがケアマネでも対象外', async (status) => {
      const f = current();
      await db.getRepository(Inquiry).update(f.inquiryId, { status });
      await addMessage(f.careManagerUser.userId);
      await assertCount(0);
    },
  );

  it.each(['SYSTEM', 'STATUS_CHANGE'])('%sは最新通常メッセージの判定に影響しない', async (type) => {
    await addMessage(current().careManagerUser.userId);
    await addMessage(null, type, '2026-01-01T10:00:02Z');
    await assertCount(1);
  });

  it('通常メッセージなしは対象外', async () => {
    await db.query('DELETE FROM inquiry_message WHERE inquiry_id = $1', [current().inquiryId]);
    await addMessage(null, 'SYSTEM');
    await assertCount(0);
  });

  it('マイクロ秒の差を保持して最新送信者を判定する', async () => {
    const f = current();
    await addMessage(f.careManagerUser.userId, 'MESSAGE', '2026-01-01T10:00:01.123900Z');
    await addMessage(f.facilityUser.userId, 'MESSAGE', '2026-01-01T10:00:01.123100Z');
    await assertCount(1);
  });

  it('同一日時ではmessageId降順で一貫して判定する', async () => {
    const f = current();
    const [lower, higher] = [randomUUID(), randomUUID()].sort();
    await addMessage(f.careManagerUser.userId, 'MESSAGE', undefined, lower);
    await addMessage(f.facilityUser.userId, 'MESSAGE', undefined, higher);
    await assertCount(0);
  });

  it('他施設の未返信を取得できない', async () => {
    const f = current();
    other = await createInquiryTestFixture(db);
    await addMessage(other.careManagerUser.userId, 'MESSAGE', undefined, undefined, other.inquiryId);
    const result = await service.findAll({ facilityId: other.facilityId, unanswered: true, page: 1, pageSize: 20 }, f.facilityUser);
    expect(result.total).toBe(0);
    expect(result.items).toEqual([]);
  });

  it('絞り込み後の総件数とページ分割が正しい', async () => {
    const f = current();
    await addMessage(f.careManagerUser.userId);
    const repo = db.getRepository(Inquiry);
    for (let i = 0; i < 22; i++) {
      const row = await repo.save(repo.create({
        facilityId: f.facilityId, createdByUserId: f.careManagerUser.userId,
        subject: `STEP41 page ${i}`, status: InquiryStatus.IN_PROGRESS,
        placementCaseId: null, candidateFacilityId: null, lastMessageAt: null,
      }));
      await addMessage(i === 21 ? f.facilityUser.userId : f.careManagerUser.userId,
        'MESSAGE', undefined, undefined, row.inquiryId);
    }
    const first = await list(true, 1);
    const second = await list(true, 2);
    expect(first.total).toBe(22);
    expect(second.total).toBe(22);
    expect(first.items).toHaveLength(20);
    expect(second.items).toHaveLength(2);
    expect(new Set([...first.items, ...second.items].map(x => x.inquiryId)).size).toBe(22);
    const dashboard = await facilities.getDashboard(f.facilityId, f.facilityUser);
    expect(dashboard.inquirySummary.openCount).toBe(23);
    expect(dashboard.inquirySummary.unansweredCount).toBe(22);
    expect((await list(false)).total).toBe(23);
    expect((await service.findAll({ facilityId: f.facilityId, status: InquiryStatus.OPEN, page: 1, pageSize: 20 }, f.facilityUser)).total).toBe(1);
  });
});
