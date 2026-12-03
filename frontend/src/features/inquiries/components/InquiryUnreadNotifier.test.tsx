import { StrictMode } from "react";

import {
  AxiosError,
  AxiosHeaders,
  CanceledError,
} from "axios";

import {
  act,
  cleanup,
  render,
  screen,
} from "@testing-library/react";

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { InquiryUnreadNotifier } from "./InquiryUnreadNotifier";

import {
  getInquiryUnreadSummary,
} from "../api/get-inquiry-unread-summary";

import type {
  InquiryUnreadItem,
  InquiryUnreadSummary,
} from "../types/inquiry";

/**
 * 未読サマリーAPIのみをモック化する。
 *
 * エラー分類、バックオフ、新着判定については
 * 実際のユーティリティ関数を使用する。
 */
vi.mock("../api/get-inquiry-unread-summary", () => ({
  getInquiryUnreadSummary: vi.fn(),
}));

const mockGetInquiryUnreadSummary = vi.mocked(
  getInquiryUnreadSummary,
);

const INITIAL_TIME = "2026-11-27T06:00:00.000Z";
const OLD_TIMESTAMP = "2026-11-27T01:00:00.000Z";

let online: boolean;
let visibility: DocumentVisibilityState;

/**
 * 問い合わせ単位の未読情報を生成する。
 */
function createUnreadItem(
  inquiryId: string,
  unreadCount: number,
  latestUnreadMessageAt: string = OLD_TIMESTAMP,
): InquiryUnreadItem {
  return {
    inquiryId,
    unreadCount,
    latestUnreadMessageAt,
  };
}

/**
 * 未読サマリーを生成する。
 */
function createUnreadSummary(
  ...inquiries: InquiryUnreadItem[]
): InquiryUnreadSummary {
  return {
    totalUnreadCount: inquiries.reduce(
      (total, inquiry) => total + inquiry.unreadCount,
      0,
    ),
    unreadInquiryCount: inquiries.filter(
      (inquiry) => inquiry.unreadCount > 0,
    ).length,
    inquiries,
  };
}

/**
 * 未読件数を検証可能な形式で描画する。
 */
function renderNotifier() {
  return render(
    <InquiryUnreadNotifier>
      {(unreadCount) => (
        <div data-testid="unread-count">
          {unreadCount}
        </div>
      )}
    </InquiryUnreadNotifier>,
  );
}

/**
 * 仮想時間を指定したミリ秒だけ進める。
 */
async function advanceTime(milliseconds: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });
}

/**
 * 非同期処理とReactの状態更新を反映する。
 */
async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
  });
}

/**
 * ネットワーク状態を変更する。
 */
function setOnline(value: boolean) {
  act(() => {
    online = value;

    window.dispatchEvent(
      new Event(value ? "online" : "offline"),
    );
  });
}

/**
 * 画面表示状態を変更する。
 */
function setVisibility(value: DocumentVisibilityState) {
  act(() => {
    visibility = value;

    document.dispatchEvent(
      new Event("visibilitychange"),
    );
  });
}

/**
 * Promiseの完了タイミングを外部から制御する。
 */
function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>(
    (resolvePromise, rejectPromise) => {
      resolve = resolvePromise;
      reject = rejectPromise;
    },
  );

  return {
    promise,
    resolve,
    reject,
  };
}

/**
 * テスト用のHTTPエラーを生成する。
 */
function createHttpError(
  status: number,
  retryAfter?: string,
): AxiosError {
  const headers = new AxiosHeaders();

  if (retryAfter !== undefined) {
    headers.set("Retry-After", retryAfter);
  }

  const config = {
    headers: new AxiosHeaders(),
  };

  return new AxiosError(
    `HTTP ${status}`,
    status >= 500
      ? "ERR_BAD_RESPONSE"
      : "ERR_BAD_REQUEST",
    config,
    undefined,
    {
      status,
      statusText: String(status),
      data: {},
      headers,
      config,
    },
  );
}

describe("InquiryUnreadNotifier", () => {
  beforeEach(() => {
    vi.useFakeTimers();

    vi.setSystemTime(new Date(INITIAL_TIME));

    online = true;
    visibility = "visible";

    vi.spyOn(
      navigator,
      "onLine",
      "get",
    ).mockImplementation(() => online);

    vi.spyOn(
      document,
      "visibilityState",
      "get",
    ).mockImplementation(() => visibility);

    mockGetInquiryUnreadSummary.mockReset();

    mockGetInquiryUnreadSummary.mockResolvedValue(
      createUnreadSummary(),
    );
  });

  afterEach(() => {
    cleanup();

    vi.clearAllTimers();

    vi.useRealTimers();

    vi.restoreAllMocks();

    mockGetInquiryUnreadSummary.mockReset();
  });

  describe("テスト基盤", () => {
    it("初回API取得結果を未読件数に反映する", async () => {
      mockGetInquiryUnreadSummary.mockResolvedValue(
        createUnreadSummary(
          createUnreadItem("A", 3),
        ),
      );

      renderNotifier();

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent("3");
    });

    it("仮想時間を進めて定期取得を実行できる", async () => {
      renderNotifier();

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(30_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("ネットワーク状態を変更できる", async () => {
      setOnline(false);

      renderNotifier();

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).not.toHaveBeenCalled();

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("画面表示状態を変更できる", async () => {
      setVisibility("hidden");

      renderNotifier();

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).not.toHaveBeenCalled();

      setVisibility("visible");

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("APIレスポンスの返却タイミングを制御できる", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      renderNotifier();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent("0");

      await act(async () => {
        deferred.resolve(
          createUnreadSummary(
            createUnreadItem("A", 5),
          ),
        );

        await deferred.promise;
      });

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent("5");
    });
  });


  describe("初期表示・通常ポーリング", () => {
    it("API取得前は未読0件を表示する", () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      renderNotifier();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^0$/);
    });

    it("初回取得時にAbortSignalを渡す", async () => {
      renderNotifier();

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      const signal =
        mockGetInquiryUnreadSummary.mock.calls[0][0];

      expect(signal).toBeInstanceOf(AbortSignal);
      expect(signal?.aborted).toBe(false);
    });

    it("初回取得時に既存未読があっても通知しない", async () => {
      mockGetInquiryUnreadSummary.mockResolvedValue(
        createUnreadSummary(
          createUnreadItem("A", 5),
        ),
      );

      renderNotifier();

      await flushPromises();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^5$/);

      expect(
        screen.queryByText(
          "新しいメッセージが届きました。",
        ),
      ).not.toBeInTheDocument();
    });

    it("初回取得時に未読0件なら通知しない", async () => {
      renderNotifier();

      await flushPromises();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^0$/);

      expect(
        screen.queryByText(
          "新しいメッセージが届きました。",
        ),
      ).not.toBeInTheDocument();
    });

    it("30秒経過前には再取得しない", async () => {
      renderNotifier();

      await flushPromises();

      await advanceTime(29_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("30秒経過時に再取得する", async () => {
      renderNotifier();

      await flushPromises();

      await advanceTime(29_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("継続的に30秒間隔で取得する", async () => {
      renderNotifier();

      await flushPromises();

      for (let index = 1; index <= 5; index += 1) {
        await advanceTime(30_000);

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(index + 1);
      }
    });

    it("通信中に次のAPI通信を開始しない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      renderNotifier();

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await act(async () => {
        deferred.resolve(createUnreadSummary());
        await deferred.promise;
      });
    });

    it("通信完了時点から30秒後に再取得する", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      renderNotifier();

      await advanceTime(40_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await act(async () => {
        deferred.resolve(createUnreadSummary());
        await deferred.promise;
      });

      await advanceTime(29_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("再取得した未読件数を画面に反映する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 2),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 5),
          ),
        );

      renderNotifier();

      await flushPromises();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^2$/);

      await advanceTime(30_000);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^5$/);
    });

    it("全件既読になった場合に0件を表示する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 5),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(),
        );

      renderNotifier();

      await flushPromises();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^5$/);

      await advanceTime(30_000);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^0$/);

      expect(
        screen.queryByText(
          "新しいメッセージが届きました。",
        ),
      ).not.toBeInTheDocument();
    });

    it("再レンダリングによって通信が重複しない", async () => {
      const { rerender } = renderNotifier();

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      rerender(
        <InquiryUnreadNotifier>
          {(unreadCount) => (
            <div data-testid="unread-count">
              {unreadCount}
            </div>
          )}
        </InquiryUnreadNotifier>,
      );

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(30_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });
  });


  describe("エラー・指数バックオフ", () => {
    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });

    it("HTTP 500発生後は60秒待機する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(500),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(59_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("連続失敗時に指数バックオフを適用する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValue(
        createHttpError(500),
      );

      renderNotifier();

      await flushPromises();

      const delays = [
        60_000,
        120_000,
        240_000,
        300_000,
      ];

      for (const [index, delay] of delays.entries()) {
        await advanceTime(delay - 1);

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(index + 1);

        await advanceTime(1);

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(index + 2);
      }
    });

    it("バックオフの上限を300秒とする", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValue(
        createHttpError(503),
      );

      renderNotifier();

      await flushPromises();

      for (const delay of [
        60_000,
        120_000,
        240_000,
        300_000,
      ]) {
        await advanceTime(delay);
      }

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(5);

      for (let index = 0; index < 3; index += 1) {
        await advanceTime(299_999);

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(5 + index);

        await advanceTime(1);

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(6 + index);
      }
    });

    it("正常取得後にバックオフをリセットする", async () => {
      mockGetInquiryUnreadSummary
        .mockRejectedValueOnce(createHttpError(500))
        .mockRejectedValueOnce(createHttpError(500))
        .mockResolvedValueOnce(createUnreadSummary())
        .mockRejectedValueOnce(createHttpError(500));

      renderNotifier();

      await flushPromises();

      await advanceTime(60_000);
      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);

      // 正常取得後は通常の30秒間隔に戻る。
      await advanceTime(29_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(4);

      // 次の失敗は連続失敗1回目として扱う。
      await advanceTime(59_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(4);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(5);
    });

    it("ネットワークエラー時に再試行する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        new AxiosError(
          "Network Error",
          "ERR_NETWORK",
        ),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(59_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("タイムアウト時に再試行する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        new AxiosError(
          "timeout of 10000ms exceeded",
          "ECONNABORTED",
        ),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(59_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("HTTP 408発生時に再試行する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(408),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(59_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("通信キャンセルを失敗回数に含めない", async () => {
      mockGetInquiryUnreadSummary
        .mockRejectedValueOnce(new CanceledError())
        .mockRejectedValueOnce(createHttpError(500));

      renderNotifier();

      await flushPromises();

      await advanceTime(29_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(59_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("通信失敗時に既存未読件数を維持する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 5),
          ),
        )
        .mockRejectedValueOnce(createHttpError(500));

      renderNotifier();

      await flushPromises();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^5$/);

      await advanceTime(30_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^5$/);
    });

    it.each([401, 403])(
      "HTTP %i発生時に未読件数をクリアして停止する",
      async (status) => {
        mockGetInquiryUnreadSummary
          .mockResolvedValueOnce(
            createUnreadSummary(
              createUnreadItem("A", 5),
            ),
          )
          .mockRejectedValueOnce(
            createHttpError(status),
          );

        renderNotifier();

        await flushPromises();

        expect(
          screen.getByTestId("unread-count"),
        ).toHaveTextContent(/^5$/);

        await advanceTime(30_000);

        expect(
          screen.getByTestId("unread-count"),
        ).toHaveTextContent(/^0$/);

        await advanceTime(600_000);

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(2);

        // 環境復帰でも通信を再開しない。
        setOnline(false);
        setOnline(true);

        setVisibility("hidden");
        setVisibility("visible");

        await flushPromises();

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(2);
      },
    );

    it("HTTP 400発生時に既存未読件数を維持して停止する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 5),
          ),
        )
        .mockRejectedValueOnce(createHttpError(400));

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^5$/);

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("HTTP 404発生時に通信を停止する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(404),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("予期しないエラー発生時に通信を停止する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        new Error("Unexpected error"),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("HTTP 429でRetry-Afterを優先する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, "600"),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(599_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("Retry-Afterが短い場合はバックオフを優先する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, "10"),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(59_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("Retry-Afterが不正な場合はバックオフを適用する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, "invalid-value"),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(59_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("HTTP日付形式のRetry-Afterを処理する", async () => {
      const retryAfter = new Date(
        Date.now() + 180_000,
      ).toUTCString();

      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, retryAfter),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(179_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });
  });


  describe("オフライン・オンライン復帰", () => {
    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });

    it("初回オフライン時は通信しない", async () => {
      setOnline(false);

      renderNotifier();

      await flushPromises();

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).not.toHaveBeenCalled();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^0$/);
    });

    it("オフライン移行時に定期取得を停止する", async () => {
      renderNotifier();

      await flushPromises();

      await advanceTime(15_000);

      setOnline(false);

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("オフライン中も既存未読件数を維持する", async () => {
      mockGetInquiryUnreadSummary.mockResolvedValue(
        createUnreadSummary(
          createUnreadItem("A", 5),
        ),
      );

      renderNotifier();

      await flushPromises();

      setOnline(false);

      await advanceTime(600_000);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^5$/);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("オンライン復帰時に即時取得する", async () => {
      renderNotifier();

      await flushPromises();

      setOnline(false);

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("オンライン復帰後は通常の30秒間隔に戻る", async () => {
      renderNotifier();

      await flushPromises();

      await advanceTime(10_000);

      setOnline(false);

      await advanceTime(120_000);

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(29_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("重複したonlineイベントで多重通信しない", async () => {
      renderNotifier();

      await flushPromises();

      setOnline(false);
      setOnline(true);

      await flushPromises();

      setOnline(true);
      setOnline(true);
      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(30_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("重複したofflineイベントで問題が発生しない", async () => {
      renderNotifier();

      await flushPromises();

      setOnline(false);
      setOnline(false);
      setOnline(false);

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("通信中のオフライン移行でAbortSignalを中断する", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      renderNotifier();

      const signal =
        mockGetInquiryUnreadSummary.mock.calls[0][0];

      expect(signal?.aborted).toBe(false);

      setOnline(false);

      expect(signal?.aborted).toBe(true);

      await act(async () => {
        deferred.reject(new CanceledError());
        await Promise.resolve();
      });

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("中断済み通信のレスポンスを反映しない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 3),
          ),
        )
        .mockReturnValueOnce(deferred.promise);

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      setOnline(false);

      await act(async () => {
        deferred.resolve(
          createUnreadSummary(
            createUnreadItem("A", 99),
          ),
        );

        await deferred.promise;
      });

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^3$/);

      expect(
        screen.queryByText(
          "新しいメッセージが届きました。",
        ),
      ).not.toBeInTheDocument();
    });

    it("中断済み通信の完了前に復帰しても多重通信しない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary
        .mockReturnValueOnce(deferred.promise)
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 2),
          ),
        );

      renderNotifier();

      const signal =
        mockGetInquiryUnreadSummary.mock.calls[0][0];

      setOnline(false);

      expect(signal?.aborted).toBe(true);

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await act(async () => {
        deferred.reject(new CanceledError());
        await Promise.resolve();
      });

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^2$/);

      await advanceTime(29_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("バックオフ待機中のオンライン復帰で即時取得する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        new AxiosError(
          "Network Error",
          "ERR_NETWORK",
        ),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(10_000);

      setOnline(false);

      await advanceTime(10_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("HTTP 429待機中のオンライン復帰で再試行期限を維持する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, "180"),
      );

      renderNotifier();

      await flushPromises();

      // 初回失敗から30秒経過。
      await advanceTime(30_000);

      setOnline(false);

      // 初回失敗から60秒経過。
      await advanceTime(30_000);

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      // 再試行期限の1ミリ秒前。
      await advanceTime(119_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("HTTP 429待機期限経過後のオンライン復帰で即時取得する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, "180"),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      setOnline(false);

      await advanceTime(180_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });
  });


  describe("画面表示状態", () => {
    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });

    it("初回画面非表示時は通信しない", async () => {
      setVisibility("hidden");

      renderNotifier();

      await flushPromises();

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).not.toHaveBeenCalled();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^0$/);
    });

    it("画面非表示時に定期取得を停止する", async () => {
      renderNotifier();

      await flushPromises();

      await advanceTime(15_000);

      setVisibility("hidden");

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("画面非表示中も既存未読件数を維持する", async () => {
      mockGetInquiryUnreadSummary.mockResolvedValue(
        createUnreadSummary(
          createUnreadItem("A", 5),
        ),
      );

      renderNotifier();

      await flushPromises();

      setVisibility("hidden");

      await advanceTime(600_000);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^5$/);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("画面表示復帰時に即時取得する", async () => {
      renderNotifier();

      await flushPromises();

      setVisibility("hidden");

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      setVisibility("visible");

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("画面表示復帰後は30秒間隔に戻る", async () => {
      renderNotifier();

      await flushPromises();

      await advanceTime(10_000);

      setVisibility("hidden");

      await advanceTime(120_000);

      setVisibility("visible");

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(29_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("重複したvisibilitychangeイベントで多重通信しない", async () => {
      renderNotifier();

      await flushPromises();

      setVisibility("hidden");
      setVisibility("hidden");
      setVisibility("hidden");

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      setVisibility("visible");
      setVisibility("visible");
      setVisibility("visible");

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(30_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("通信中の画面非表示で通信を中断する", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      renderNotifier();

      const signal =
        mockGetInquiryUnreadSummary.mock.calls[0][0];

      expect(signal?.aborted).toBe(false);

      setVisibility("hidden");

      expect(signal?.aborted).toBe(true);

      await act(async () => {
        deferred.reject(new CanceledError());
        await Promise.resolve();
      });

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("中断済みレスポンスを反映しない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 3),
          ),
        )
        .mockReturnValueOnce(deferred.promise);

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      setVisibility("hidden");

      await act(async () => {
        deferred.resolve(
          createUnreadSummary(
            createUnreadItem("A", 99),
          ),
        );

        await deferred.promise;
      });

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^3$/);

      expect(
        screen.queryByText(
          "新しいメッセージが届きました。",
        ),
      ).not.toBeInTheDocument();
    });

    it("通信中断完了前の画面表示復帰で多重通信しない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary
        .mockReturnValueOnce(deferred.promise)
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 2),
          ),
        );

      renderNotifier();

      const signal =
        mockGetInquiryUnreadSummary.mock.calls[0][0];

      setVisibility("hidden");

      expect(signal?.aborted).toBe(true);

      setVisibility("visible");

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await act(async () => {
        deferred.reject(new CanceledError());
        await Promise.resolve();
      });

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^2$/);

      await advanceTime(29_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("オフライン中の画面表示復帰では通信しない", async () => {
      setOnline(false);
      setVisibility("hidden");

      renderNotifier();

      await flushPromises();

      setVisibility("visible");

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).not.toHaveBeenCalled();
    });

    it("画面非表示中のオンライン復帰では通信しない", async () => {
      setOnline(false);
      setVisibility("hidden");

      renderNotifier();

      await flushPromises();

      setOnline(true);

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).not.toHaveBeenCalled();
    });

    it("両方の復帰条件を満たした時点で通信する", async () => {
      renderNotifier();

      await flushPromises();

      setOnline(false);
      setVisibility("hidden");

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      // オンラインだけ復帰しても通信しない。
      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      // 両方の条件を満たした時点で通信する。
      setVisibility("visible");

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      // 復帰順序を逆にしても同様に動作する。
      setVisibility("hidden");
      setOnline(false);

      setVisibility("visible");

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);

      await advanceTime(30_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(4);
    });

    it("HTTP 429待機中の画面表示復帰で再試行期限を維持する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, "180"),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      setVisibility("hidden");

      await advanceTime(30_000);

      setVisibility("visible");

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(119_999);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await advanceTime(1);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("HTTP 429待機期限経過後の画面表示復帰で即時取得する", async () => {
      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, "180"),
      );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      setVisibility("hidden");

      await advanceTime(180_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      setVisibility("visible");

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });
  });


  describe("新着通知", () => {
    const NEW_TIMESTAMP = "2026-11-27T02:00:00.000Z";
    const LATEST_TIMESTAMP = "2026-11-27T03:00:00.000Z";

    const NOTIFICATION_MESSAGE =
      "新しいメッセージが届きました。";

    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });

    function expectNotificationVisible() {
      expect(
        screen.getByText(NOTIFICATION_MESSAGE),
      ).toBeInTheDocument();
    }

    function expectNotificationHidden() {
      expect(
        screen.queryByText(NOTIFICATION_MESSAGE),
      ).not.toBeInTheDocument();
    }

    function expectUnreadCount(count: number) {
      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(
        new RegExp(`^${count}$`),
      );
    }

    /**
     * MUIの終了アニメーションも含めて
     * 通知がDOMから削除されるまで時間を進める。
     */
    async function waitForNotificationToClose() {
      await advanceTime(6_000);
      await advanceTime(1_000);
    }

    it("未読件数が増加した場合に通知する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 3),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 4),
          ),
        );

      renderNotifier();

      await flushPromises();

      expectUnreadCount(3);
      expectNotificationHidden();

      await advanceTime(30_000);

      expectUnreadCount(4);
      expectNotificationVisible();
    });

    it("同じ未読件数でも最新日時が更新された場合に通知する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 3),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem(
              "A",
              3,
              NEW_TIMESTAMP,
            ),
          ),
        );

      renderNotifier();

      await flushPromises();

      expectNotificationHidden();

      await advanceTime(30_000);

      expectUnreadCount(3);
      expectNotificationVisible();
    });

    it("未読件数が減少しても最新日時が更新された場合に通知する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 5),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem(
              "A",
              3,
              NEW_TIMESTAMP,
            ),
          ),
        );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expectUnreadCount(3);
      expectNotificationVisible();
    });

    it("新しい未読問い合わせが発生した場合に通知する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 3),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 2),
            createUnreadItem("B", 1),
          ),
        );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expectUnreadCount(3);
      expectNotificationVisible();
    });

    it("未読件数が減少しただけでは通知しない", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 5),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 3),
          ),
        );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expectUnreadCount(3);
      expectNotificationHidden();
    });

    it("未読サマリーに変化がなければ通知しない", async () => {
      mockGetInquiryUnreadSummary.mockResolvedValue(
        createUnreadSummary(
          createUnreadItem("A", 3),
        ),
      );

      renderNotifier();

      await flushPromises();

      for (let index = 0; index < 3; index += 1) {
        await advanceTime(30_000);

        expectUnreadCount(3);
        expectNotificationHidden();
      }

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(4);
    });

    it("問い合わせの並び順が変わっただけでは通知しない", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 2),
            createUnreadItem("B", 3),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("B", 3),
            createUnreadItem("A", 2),
          ),
        );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expectUnreadCount(5);
      expectNotificationHidden();
    });

    it("通知を6秒経過後に自動で閉じる", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 1),
          ),
        );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expectNotificationVisible();

      await advanceTime(5_999);

      expectNotificationVisible();

      await advanceTime(1);

      // MUIの終了アニメーションを完了させる。
      await advanceTime(1_000);

      expectNotificationHidden();
      expectUnreadCount(1);
    });

    it("閉じるボタンで通知を閉じる", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 1),
          ),
        );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expectNotificationVisible();

      const closeButton = screen.getByRole(
        "button",
        {
          name: /close/i,
        },
      );

      act(() => {
        closeButton.click();
      });

      await advanceTime(1_000);

      expectNotificationHidden();
      expectUnreadCount(1);
    });

    it("同じ未読サマリーで再通知しない", async () => {
      const summary = createUnreadSummary(
        createUnreadItem("A", 3),
      );

      mockGetInquiryUnreadSummary
        .mockResolvedValue(summary)
        .mockResolvedValueOnce(
          createUnreadSummary(),
        );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expectNotificationVisible();

      await waitForNotificationToClose();

      expectNotificationHidden();

      // 前回取得から合計30秒経過。
      await advanceTime(23_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);

      expectUnreadCount(3);
      expectNotificationHidden();
    });

    it("通知終了後に別の新着を検知した場合は再通知する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem(
              "A",
              1,
              NEW_TIMESTAMP,
            ),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem(
              "A",
              2,
              LATEST_TIMESTAMP,
            ),
          ),
        );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expectNotificationVisible();
      expectUnreadCount(1);

      await waitForNotificationToClose();

      expectNotificationHidden();

      await advanceTime(23_000);

      expectNotificationVisible();
      expectUnreadCount(2);
    });

    it("通信失敗後も前回正常取得時の情報を基準に判定する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 3),
          ),
        )
        .mockRejectedValueOnce(
          new AxiosError(
            "Network Error",
            "ERR_NETWORK",
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem(
              "A",
              3,
              NEW_TIMESTAMP,
            ),
          ),
        );

      renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      expectUnreadCount(3);
      expectNotificationHidden();

      // 通信失敗後のバックオフ。
      await advanceTime(60_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);

      expectUnreadCount(3);
      expectNotificationVisible();
    });

    it("初回取得に失敗した場合は初回正常取得時も通知しない", async () => {
      mockGetInquiryUnreadSummary
        .mockRejectedValueOnce(
          new AxiosError(
            "Network Error",
            "ERR_NETWORK",
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 5),
          ),
        );

      renderNotifier();

      await flushPromises();

      expectUnreadCount(0);
      expectNotificationHidden();

      await advanceTime(60_000);

      expectUnreadCount(5);
      expectNotificationHidden();
    });

    it.each([401, 403])(
      "HTTP %i発生時に表示中の通知を閉じる",
      async (status) => {
        const error = createHttpError(status);

        mockGetInquiryUnreadSummary
          .mockResolvedValueOnce(
            createUnreadSummary(),
          )
          .mockResolvedValueOnce(
            createUnreadSummary(
              createUnreadItem("A", 1),
            ),
          )
          .mockRejectedValueOnce(error);

        renderNotifier();

        await flushPromises();

        await advanceTime(30_000);

        expectNotificationVisible();
        expectUnreadCount(1);

        // 通知表示中に即時再取得を発生させる。
        setOnline(false);
        setOnline(true);

        await flushPromises();

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(3);

        expectUnreadCount(0);

        // 自動非表示の6秒より前に
        // 認証・認可エラーによって閉じることを確認。
        await advanceTime(1_000);

        expectNotificationHidden();

        await advanceTime(120_000);

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(3);
      },
    );
  });


  describe("通信競合・ライフサイクル", () => {
    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });

    it("アンマウント時にポーリングタイマーを解除する", async () => {
      const { unmount } = renderNotifier();

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      expect(vi.getTimerCount()).toBeGreaterThan(0);

      unmount();

      expect(vi.getTimerCount()).toBe(0);

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("通信中のアンマウントでAbortSignalを中断する", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      const { unmount } = renderNotifier();

      const signal =
        mockGetInquiryUnreadSummary.mock.calls[0][0];

      expect(signal?.aborted).toBe(false);

      unmount();

      expect(signal?.aborted).toBe(true);

      await act(async () => {
        deferred.reject(new CanceledError());
        await Promise.resolve();
      });

      expect(vi.getTimerCount()).toBe(0);
    });

    it("アンマウント後の正常レスポンスで通信を再開しない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      const { unmount } = renderNotifier();

      unmount();

      await act(async () => {
        deferred.resolve(
          createUnreadSummary(
            createUnreadItem("A", 99),
          ),
        );

        await deferred.promise;
      });

      expect(vi.getTimerCount()).toBe(0);

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("アンマウント後のエラーレスポンスで通信を再開しない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      const { unmount } = renderNotifier();

      unmount();

      await act(async () => {
        deferred.reject(
          new AxiosError(
            "Network Error",
            "ERR_NETWORK",
          ),
        );

        await Promise.resolve();
      });

      expect(vi.getTimerCount()).toBe(0);

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("アンマウント時にイベントリスナーを解除する", async () => {
      const windowAddSpy = vi.spyOn(
        window,
        "addEventListener",
      );

      const windowRemoveSpy = vi.spyOn(
        window,
        "removeEventListener",
      );

      const documentAddSpy = vi.spyOn(
        document,
        "addEventListener",
      );

      const documentRemoveSpy = vi.spyOn(
        document,
        "removeEventListener",
      );

      const { unmount } = renderNotifier();

      await flushPromises();

      const onlineListener =
        windowAddSpy.mock.calls.find(
          ([eventName]) => eventName === "online",
        )?.[1];

      const offlineListener =
        windowAddSpy.mock.calls.find(
          ([eventName]) => eventName === "offline",
        )?.[1];

      const visibilityListener =
        documentAddSpy.mock.calls.find(
          ([eventName]) =>
            eventName === "visibilitychange",
        )?.[1];

      expect(onlineListener).toBeDefined();
      expect(offlineListener).toBeDefined();
      expect(visibilityListener).toBeDefined();

      unmount();

      expect(
        windowRemoveSpy,
      ).toHaveBeenCalledWith(
        "online",
        onlineListener,
      );

      expect(
        windowRemoveSpy,
      ).toHaveBeenCalledWith(
        "offline",
        offlineListener,
      );

      expect(
        documentRemoveSpy,
      ).toHaveBeenCalledWith(
        "visibilitychange",
        visibilityListener,
      );
    });

    it("アンマウント後の環境変化で通信しない", async () => {
      const { unmount } = renderNotifier();

      await flushPromises();

      unmount();

      setOnline(false);
      setOnline(true);

      setVisibility("hidden");
      setVisibility("visible");

      await flushPromises();

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("再マウント時に未読件数を初期化する", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 5),
          ),
        )
        .mockReturnValueOnce(deferred.promise);

      const { unmount } = renderNotifier();

      await flushPromises();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^5$/);

      unmount();

      renderNotifier();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^0$/);

      await act(async () => {
        deferred.resolve(
          createUnreadSummary(
            createUnreadItem("B", 2),
          ),
        );

        await deferred.promise;
      });

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^2$/);
    });

    it("再マウント時に初回通知を抑制する", async () => {
      mockGetInquiryUnreadSummary
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 2),
          ),
        )
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("B", 10),
          ),
        );

      const { unmount } = renderNotifier();

      await flushPromises();

      unmount();

      renderNotifier();

      await flushPromises();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^10$/);

      expect(
        screen.queryByText(
          "新しいメッセージが届きました。",
        ),
      ).not.toBeInTheDocument();
    });

    it("再マウント後に旧レスポンスの影響を受けない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary
        .mockReturnValueOnce(deferred.promise)
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("B", 2),
          ),
        );

      const { unmount } = renderNotifier();

      const oldSignal =
        mockGetInquiryUnreadSummary.mock.calls[0][0];

      unmount();

      expect(oldSignal?.aborted).toBe(true);

      renderNotifier();

      await flushPromises();

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^2$/);

      await act(async () => {
        deferred.resolve(
          createUnreadSummary(
            createUnreadItem("A", 99),
          ),
        );

        await deferred.promise;
      });

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^2$/);

      expect(
        screen.queryByText(
          "新しいメッセージが届きました。",
        ),
      ).not.toBeInTheDocument();

      await advanceTime(30_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("StrictModeのEffect再実行で旧通信を中断する", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary
        .mockReturnValueOnce(deferred.promise)
        .mockResolvedValueOnce(
          createUnreadSummary(
            createUnreadItem("A", 2),
          ),
        );

      render(
        <StrictMode>
          <InquiryUnreadNotifier>
            {(unreadCount) => (
              <div data-testid="unread-count">
                {unreadCount}
              </div>
            )}
          </InquiryUnreadNotifier>
        </StrictMode>,
      );

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      const oldSignal =
        mockGetInquiryUnreadSummary.mock.calls[0][0];

      const currentSignal =
        mockGetInquiryUnreadSummary.mock.calls[1][0];

      expect(oldSignal?.aborted).toBe(true);
      expect(currentSignal?.aborted).toBe(false);

      await act(async () => {
        deferred.resolve(
          createUnreadSummary(
            createUnreadItem("A", 99),
          ),
        );

        await deferred.promise;
      });

      expect(
        screen.getByTestId("unread-count"),
      ).toHaveTextContent(/^2$/);

      expect(
        screen.queryByText(
          "新しいメッセージが届きました。",
        ),
      ).not.toBeInTheDocument();
    });

    it("StrictModeでポーリングが重複しない", async () => {
      render(
        <StrictMode>
          <InquiryUnreadNotifier>
            {(unreadCount) => (
              <div data-testid="unread-count">
                {unreadCount}
              </div>
            )}
          </InquiryUnreadNotifier>
        </StrictMode>,
      );

      await flushPromises();

      // 開発時のEffect再実行による初回2回。
      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      for (let index = 1; index <= 5; index += 1) {
        await advanceTime(30_000);

        expect(
          mockGetInquiryUnreadSummary,
        ).toHaveBeenCalledTimes(2 + index);
      }
    });

    it("短時間のオンライン・オフライン切替に対応する", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      renderNotifier();

      for (let index = 0; index < 10; index += 1) {
        setOnline(false);
        setOnline(true);
      }

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await act(async () => {
        deferred.reject(new CanceledError());
        await Promise.resolve();
      });

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(30_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("複合的な環境変化でも通信を重複させない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      renderNotifier();

      for (let index = 0; index < 5; index += 1) {
        setOnline(false);
        setVisibility("hidden");

        setOnline(true);
        setVisibility("visible");

        setVisibility("hidden");
        setOnline(false);

        setVisibility("visible");
        setOnline(true);
      }

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      await act(async () => {
        deferred.reject(new CanceledError());
        await Promise.resolve();
      });

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);

      await advanceTime(30_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(3);
    });

    it("復帰要求後に再停止した場合は通信を再開しない", async () => {
      const deferred =
        createDeferred<InquiryUnreadSummary>();

      mockGetInquiryUnreadSummary.mockReturnValueOnce(
        deferred.promise,
      );

      renderNotifier();

      setOnline(false);
      setOnline(true);
      setOnline(false);

      await act(async () => {
        deferred.reject(new CanceledError());
        await Promise.resolve();
      });

      await advanceTime(120_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);

      setOnline(true);

      await flushPromises();

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(2);
    });

    it("HTTP 429の待機中にアンマウントしても再試行しない", async () => {
      const error = createHttpError(429, "600");

      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        error,
      );

      const { unmount } = renderNotifier();

      await flushPromises();

      await advanceTime(30_000);

      unmount();

      expect(vi.getTimerCount()).toBe(0);

      await advanceTime(600_000);

      expect(
        mockGetInquiryUnreadSummary,
      ).toHaveBeenCalledTimes(1);
    });

    it("タイマー上限を超えるRetry-Afterを分割して待機する", async () => {
      const maxTimerDelayMs = 2_147_483_647;
      const retryAfterSeconds = 2_147_484;
      const retryAfterMs = retryAfterSeconds * 1000;

      const remainingDelayMs = retryAfterMs - maxTimerDelayMs;

      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, String(retryAfterSeconds)),
      );

      renderNotifier();

      await flushPromises();

      // 初回通信のみ実行されていること。
      expect(mockGetInquiryUnreadSummary).toHaveBeenCalledTimes(1);

      // 第1タイマーの期限直前。
      await advanceTime(maxTimerDelayMs - 1);

      expect(mockGetInquiryUnreadSummary).toHaveBeenCalledTimes(1);

      // 第1タイマーの期限到達。
      // 残り時間の待機へ移行するため、
      // この時点では通信しない。
      await advanceTime(1);

      expect(mockGetInquiryUnreadSummary).toHaveBeenCalledTimes(1);

      expect(vi.getTimerCount()).toBe(1);

      // 第2タイマーの期限直前。
      await advanceTime(remainingDelayMs - 1);

      expect(mockGetInquiryUnreadSummary).toHaveBeenCalledTimes(1);

      // Retry-Afterの待機期限到達。
      await advanceTime(1);

      expect(mockGetInquiryUnreadSummary).toHaveBeenCalledTimes(2);

      // 正常取得後は通常の30秒間隔へ戻る。
      await advanceTime(29_999);

      expect(mockGetInquiryUnreadSummary).toHaveBeenCalledTimes(2);

      await advanceTime(1);

      expect(mockGetInquiryUnreadSummary).toHaveBeenCalledTimes(3);
    });

    /**
     * 分割された待機タイマーの実行中に
     * アンマウントされた場合のクリーンアップを確認する。
     */
    it("長時間待機の分割タイマー中にアンマウントしても再試行しない", async () => {
      const maxTimerDelayMs = 2_147_483_647;
      const retryAfterSeconds = 2_147_484;
      const retryAfterMs = retryAfterSeconds * 1000;

      const remainingDelayMs = retryAfterMs - maxTimerDelayMs;

      mockGetInquiryUnreadSummary.mockRejectedValueOnce(
        createHttpError(429, String(retryAfterSeconds)),
      );

      const { unmount } = renderNotifier();

      await flushPromises();

      // 第1タイマーを完了させる。
      await advanceTime(maxTimerDelayMs);

      expect(mockGetInquiryUnreadSummary).toHaveBeenCalledTimes(1);

      // 第2タイマーが存在すること。
      expect(vi.getTimerCount()).toBe(1);

      // 第2タイマーの待機中にアンマウントする。
      unmount();

      expect(vi.getTimerCount()).toBe(0);

      // 本来のRetry-After期限を超過させる。
      await advanceTime(remainingDelayMs + 30_000);

      // アンマウント後は通信を再開しない。
      expect(mockGetInquiryUnreadSummary).toHaveBeenCalledTimes(1);

      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
