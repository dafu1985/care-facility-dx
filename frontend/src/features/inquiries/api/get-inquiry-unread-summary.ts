import { apiClient } from "../../../api/api-client";
import type { InquiryUnreadSummary } from "../types/inquiry";

/**
 * 未読サマリーAPIの通信タイムアウト（ミリ秒）。
 */
const INQUIRY_UNREAD_SUMMARY_TIMEOUT_MS = 10_000;

/**
 * ログインユーザーの未読メッセージサマリーを取得する。
 *
 * 未読対象はBackend側で以下に限定される。
 * - MESSAGEのみ
 * - 自分以外が送信したメッセージのみ
 *
 * @param signal API通信を中断するためのAbortSignal
 * @returns 未読メッセージサマリー
 */
export async function getInquiryUnreadSummary(
  signal?: AbortSignal,
): Promise<InquiryUnreadSummary> {
  const response = await apiClient.get<InquiryUnreadSummary>(
    "/inquiries/unread-summary",
    {
      signal,
      timeout: INQUIRY_UNREAD_SUMMARY_TIMEOUT_MS,
    },
  );

  return response.data;
}
