import type { SelectQueryBuilder } from 'typeorm';
import { Inquiry, InquiryStatus } from './entities/inquiry.entity';
import { InquiryMessage, InquiryMessageType } from './entities/inquiry-message.entity';
import { UserRole } from '../users/entities/user.entity';

/** 施設側の返信待ち判定。呼び出し元の認可・施設条件は維持する。 */
export function applyUnansweredFilter(query: SelectQueryBuilder<Inquiry>): void {
  const latestSenderRole = query.subQuery()
    .select('unansweredSender.role')
    .from(InquiryMessage, 'unansweredMessage')
    .leftJoin('unansweredMessage.senderUser', 'unansweredSender')
    .where(`unansweredMessage.inquiryId = ${query.alias}.inquiryId`)
    .andWhere('unansweredMessage.type = :unansweredMessageType')
    .orderBy('unansweredMessage.createdAt', 'DESC')
    .addOrderBy('unansweredMessage.messageId', 'DESC')
    .limit(1)
    .getQuery();

  query.andWhere(`${query.alias}.status IN (:...unansweredStatuses)`, {
    unansweredStatuses: [InquiryStatus.OPEN, InquiryStatus.IN_PROGRESS],
  });
  query.andWhere(`${latestSenderRole} = :unansweredSenderRole`, {
    unansweredMessageType: InquiryMessageType.MESSAGE,
    unansweredSenderRole: UserRole.CARE_MANAGER,
  });
}
