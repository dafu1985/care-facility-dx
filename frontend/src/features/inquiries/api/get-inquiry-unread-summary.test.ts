import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "../../../api/api-client";

import { getInquiryUnreadSummary } from "./get-inquiry-unread-summary";

import type { InquiryUnreadSummary } from "../types/inquiry";

/**
 * 共通APIクライアントをモック化する。
 *
 * HTTP通信は実行せず、
 * API呼び出し時の引数と戻り値を検証する。
 */
vi.mock("../../../api/api-client", () => ({
  apiClient: {
    get: vi.fn(),
  },
}));

const mockApiGet = vi.mocked(apiClient.get);

/**
 * 未読サマリーのテストデータ。
 */
const unreadSummary: InquiryUnreadSummary = {
  totalUnreadCount: 2,
  unreadInquiryCount: 1,
  inquiries: [
    {
      inquiryId: "inquiry-001",
      unreadCount: 2,
      latestUnreadMessageAt: "2026-11-27T01:00:00.000Z",
    },
  ],
};

describe("getInquiryUnreadSummary", () => {
  beforeEach(() => {
    mockApiGet.mockReset();

    mockApiGet.mockResolvedValue({
      data: unreadSummary,
    });
  });

  it("未読サマリー取得エンドポイントにGETリクエストを送信する", async () => {
    await getInquiryUnreadSummary();

    expect(mockApiGet).toHaveBeenCalledTimes(1);

    expect(mockApiGet).toHaveBeenCalledWith(
      "/inquiries/unread-summary",
      expect.any(Object),
    );
  });

  it("通信タイムアウトに10000ミリ秒を指定する", async () => {
    await getInquiryUnreadSummary();

    expect(mockApiGet).toHaveBeenCalledWith(
      "/inquiries/unread-summary",
      expect.objectContaining({
        timeout: 10_000,
      }),
    );
  });

  it("指定されたAbortSignalをAxiosへ渡す", async () => {
    const controller = new AbortController();

    await getInquiryUnreadSummary(controller.signal);

    expect(mockApiGet).toHaveBeenCalledWith(
      "/inquiries/unread-summary",
      expect.objectContaining({
        signal: controller.signal,
      }),
    );

    expect(mockApiGet.mock.calls[0]?.[1]?.signal).toBe(controller.signal);
  });

  it("AbortSignalを省略しても正常に取得できる", async () => {
    const result = await getInquiryUnreadSummary();

    expect(mockApiGet).toHaveBeenCalledWith("/inquiries/unread-summary", {
      signal: undefined,
      timeout: 10_000,
    });

    expect(result).toEqual(unreadSummary);
  });

  it("レスポンスから未読サマリーデータを返す", async () => {
    const result = await getInquiryUnreadSummary();

    expect(result).toEqual(unreadSummary);

    expect(result).toBe(unreadSummary);
  });

  it("APIエラーを呼び出し元へ伝播する", async () => {
    const error = new Error("未読サマリー取得エラー");

    mockApiGet.mockRejectedValueOnce(error);

    await expect(getInquiryUnreadSummary()).rejects.toBe(error);
  });
});
