import { describe, expect, it } from '@jest/globals';
import { BadRequestException, ValidationPipe } from '@nestjs/common';

import { CreatePlacementCaseDto } from './create-placement-case.dto';

describe('CreatePlacementCaseDto', () => {
  const pipe = new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
  });

  function validate(body: Record<string, unknown>) {
    return pipe.transform(body, {
      type: 'body',
      metatype: CreatePlacementCaseDto,
    });
  }

  it.each(['2026-12-31', '2024-02-29', '2020-01-01'])(
    '実在する日付 %s を受け付ける（過去日も許容）',
    async (desiredMoveInDate) => {
      const result = await validate({ desiredMoveInDate });

      expect(result).toBeInstanceOf(CreatePlacementCaseDto);
      expect(result.desiredMoveInDate).toBe(desiredMoveInDate);
    },
  );

  it('緊急度・メモの既存入力仕様を維持する', async () => {
    const body = {
      desiredMoveInDate: '2026-12-31',
      urgency: 'HIGH',
      note: 'テスト案件',
    };

    await expect(validate(body)).resolves.toMatchObject(body);
  });

  it.each([
    { label: '未指定', body: {} },
    { label: 'undefined', body: { desiredMoveInDate: undefined } },
    { label: 'NULL', body: { desiredMoveInDate: null } },
    { label: '空文字', body: { desiredMoveInDate: '' } },
    { label: '空白のみ', body: { desiredMoveInDate: '   ' } },
    { label: '前後の空白', body: { desiredMoveInDate: ' 2026-12-31 ' } },
    { label: '存在しない日', body: { desiredMoveInDate: '2026-02-30' } },
    { label: '平年の閏日', body: { desiredMoveInDate: '2026-02-29' } },
    { label: '存在しない月', body: { desiredMoveInDate: '2026-13-01' } },
    { label: '0日', body: { desiredMoveInDate: '2026-12-00' } },
    { label: 'スラッシュ区切り', body: { desiredMoveInDate: '2026/12/31' } },
    { label: '桁不足', body: { desiredMoveInDate: '2026-1-1' } },
    { label: '年のみ', body: { desiredMoveInDate: '2026' } },
    { label: '0年', body: { desiredMoveInDate: '0000-01-01' } },
    {
      label: '日時形式',
      body: { desiredMoveInDate: '2026-12-31T12:00:00Z' },
    },
    { label: '数値', body: { desiredMoveInDate: 20261231 } },
    { label: '真偽値', body: { desiredMoveInDate: true } },
    { label: '配列', body: { desiredMoveInDate: ['2026-12-31'] } },
    { label: 'オブジェクト', body: { desiredMoveInDate: {} } },
  ])('$label の入力は400相当の例外で拒否する', async ({ body }) => {
    await expect(validate(body)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('未指定時は必須入力の日本語エラーを含む', async () => {
    await expect(validate({})).rejects.toMatchObject({
      response: {
        statusCode: 400,
        message: expect.arrayContaining(['入居希望日は必須です。']),
      },
    });
  });

  it('サーバー管理項目の送信は従来どおり拒否する', async () => {
    await expect(
      validate({ desiredMoveInDate: '2026-12-31', caseCode: 'NIG-999999' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
