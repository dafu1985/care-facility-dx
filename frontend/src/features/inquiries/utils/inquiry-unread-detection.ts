import type { InquiryUnreadSummary } from "../types/inquiry";

/**
 * 前回と今回の未読サマリーを比較し、
 * 新着未読メッセージの有無を判定する。
 *
 * 判定条件:
 * - 初回取得時は通知しない
 * - 未読総件数が増加した場合は通知する
 * - 新しい未読問い合わせが存在する場合は通知する
 * - 問い合わせ単位の最新未読日時が更新された場合は通知する
 *
 * 未読件数の減少や配列順序の変更だけでは通知しない。
 *
 * @param previous 前回取得した未読サマリー
 * @param current 今回取得した未読サマリー
 * @returns 新着未読メッセージが存在する場合はtrue
 */
export function hasNewInquiryUnreadMessages(
  previous: InquiryUnreadSummary | null,
  current: InquiryUnreadSummary,
): boolean {
  // 初回取得時は既存未読を新着として扱わない。
  if (previous === null) {
    return false;
  }

  // 未読総件数が増加した場合。
  if (
    current.totalUnreadCount >
    previous.totalUnreadCount
  ) {
    return true;
  }

  // 前回の未読情報を問い合わせID単位で管理する。
  const previousInquiryMap = new Map(
    previous.inquiries.map((inquiry) => [
      inquiry.inquiryId,
      inquiry,
    ]),
  );

  for (const currentInquiry of current.inquiries) {
    // 未読メッセージが存在しない項目は対象外。
    if (currentInquiry.unreadCount <= 0) {
      continue;
    }

    const previousInquiry = previousInquiryMap.get(
      currentInquiry.inquiryId,
    );

    // 前回は未読が存在しなかった問い合わせ。
    if (
      previousInquiry === undefined ||
      previousInquiry.unreadCount <= 0
    ) {
      return true;
    }

    const previousTimestamp = Date.parse(
      previousInquiry.latestUnreadMessageAt,
    );

    const currentTimestamp = Date.parse(
      currentInquiry.latestUnreadMessageAt,
    );

    // 不正な日時は日時比較の対象外とする。
    if (
      !Number.isFinite(previousTimestamp) ||
      !Number.isFinite(currentTimestamp)
    ) {
      continue;
    }

    // 最新未読メッセージ日時が更新された場合。
    if (currentTimestamp > previousTimestamp) {
      return true;
    }
  }

  return false;
}
