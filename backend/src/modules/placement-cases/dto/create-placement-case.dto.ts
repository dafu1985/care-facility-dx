import {
  IsDateString,
  IsDefined,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * 施設探し案件作成DTO。
 *
 * careManagerId:
 *   ログインユーザーからサーバー側で設定する。
 *
 * caseCode:
 *   サーバー側で自動生成する。
 *
 * status:
 *   作成時はSEARCHINGを初期値として使用する。
 */
export class CreatePlacementCaseDto {
  /**
   * 入居希望日。
   *
   * 新規案件作成時の必須項目。
   * YYYY-MM-DD形式の実在する日付を受け取る。
   * 例: 2026-10-01
   */
  @ApiProperty({
    description: '入居希望日（必須）',
    type: String,
    format: 'date',
    example: '2026-10-01',
  })
  @IsDefined({ message: '入居希望日は必須です。' })
  @Matches(/^(?!0000)[0-9]{4}-[0-9]{2}-[0-9]{2}$/, {
    message: '入居希望日はYYYY-MM-DD形式で入力してください。',
  })
  @IsDateString(
    { strict: true },
    { message: '入居希望日は実在する日付を入力してください。' },
  )
  desiredMoveInDate: string;

  /**
   * 緊急度。
   *
   * 現段階ではenum化せず文字列として保持する。
   */
  @ApiPropertyOptional({
    description: '案件の緊急度',
    example: 'HIGH',
    maxLength: 30,
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  urgency?: string;

  /**
   * 案件に関するメモ。
   *
   * 利用者氏名・電話番号など、
   * 不要な直接識別情報は入力しない想定。
   */
  @ApiPropertyOptional({
    description: '案件に関するメモ',
    example: '要介護3。できるだけ早い入居を希望。',
  })
  @IsOptional()
  @IsString()
  note?: string;
}
