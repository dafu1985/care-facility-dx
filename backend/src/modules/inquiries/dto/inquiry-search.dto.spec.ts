import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { InquirySearchDto } from './inquiry-search.dto';
import { InquiryStatus } from '../entities/inquiry.entity';

describe('InquirySearchDto filters', () => {
  const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });
  const parse = (query: Record<string, unknown>) =>
    pipe.transform(query, { type: 'query', metatype: InquirySearchDto }) as Promise<InquirySearchDto>;

  it('既存の単一ステータスを維持する', async () => {
    expect((await parse({ status: 'OPEN' })).status).toBe(InquiryStatus.OPEN);
  });

  it('複数ステータスとtrueを変換する', async () => {
    const dto = await parse({ statuses: 'OPEN,IN_PROGRESS', unanswered: 'true' });
    expect(dto.statuses).toEqual([InquiryStatus.OPEN, InquiryStatus.IN_PROGRESS]);
    expect(dto.unanswered).toBe(true);
  });

  it('falseをtrueに変換しない', async () => {
    expect((await parse({ unanswered: 'false' })).unanswered).toBe(false);
  });

  it('省略時は検索条件を追加しない', async () => {
    const dto = await parse({});
    expect(dto.unanswered).toBeUndefined();
    expect(dto.statuses).toBeUndefined();
    expect(dto.page).toBe(1);
    expect(dto.pageSize).toBe(20);
  });

  it.each([
    { statuses: 'OPEN,INVALID' },
    { statuses: '' },
    { status: 'OPEN,IN_PROGRESS' },
    { unanswered: 'yes' },
    { unanswered: '1' },
    { page: '0' },
    { pageSize: '101' },
  ])('不正な検索条件を拒否する: %j', async (query) => {
    await expect(parse(query)).rejects.toBeInstanceOf(BadRequestException);
  });
});
