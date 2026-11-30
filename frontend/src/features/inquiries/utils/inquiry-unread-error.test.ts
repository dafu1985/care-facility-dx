import { AxiosError, AxiosHeaders, CanceledError } from "axios";
import type { AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";

import {
  classifyInquiryUnreadError,
  parseInquiryUnreadRetryAfter,
  getInquiryUnreadRetryAfterMs,
} from "./inquiry-unread-error";

function createHttpError(
  status: number,
  retryAfter?: string,
): AxiosError {
  const headers = new AxiosHeaders();

  if (retryAfter !== undefined) {
    headers.set("Retry-After", retryAfter);
  }

  const response: AxiosResponse = {
    data: {},
    status,
    statusText: "",
    headers,
    config: {
      headers: new AxiosHeaders(),
    },
  };

  return new AxiosError(
    "Request failed",
    undefined,
    response.config,
    undefined,
    response,
  );
}

describe("classifyInquiryUnreadError", () => {
  it("CanceledErrorを通信中断として分類する", () => {
    expect(
      classifyInquiryUnreadError(new CanceledError()),
    ).toBe("cancelled");
  });

  it("ERR_CANCELEDを通信中断として分類する", () => {
    expect(
      classifyInquiryUnreadError(
        new AxiosError("Canceled", "ERR_CANCELED"),
      ),
    ).toBe("cancelled");
  });

  it.each([
    [401, "unauthorized"],
    [403, "forbidden"],
    [429, "rate-limited"],
    [408, "retryable"],
    [500, "retryable"],
    [502, "retryable"],
    [503, "retryable"],
    [504, "retryable"],
    [599, "retryable"],
    [400, "fatal"],
    [404, "fatal"],
    [405, "fatal"],
    [409, "fatal"],
    [422, "fatal"],
    [499, "fatal"],
    [600, "fatal"],
  ] as const)(
    "HTTP %iを%sとして分類する",
    (status, expected) => {
      expect(
        classifyInquiryUnreadError(createHttpError(status)),
      ).toBe(expected);
    },
  );

  it.each([
    "ERR_NETWORK",
    "ECONNABORTED",
    "ETIMEDOUT",
  ])("%sをリトライ可能として分類する", (code) => {
    expect(
      classifyInquiryUnreadError(
        new AxiosError("Communication failed", code),
      ),
    ).toBe("retryable");
  });

  it("Axiosの設定エラーはfatalとして分類する", () => {
    expect(
      classifyInquiryUnreadError(
        new AxiosError("Invalid config", "ERR_BAD_OPTION"),
      ),
    ).toBe("fatal");
  });

  it("通常のErrorはfatalとして分類する", () => {
    expect(
      classifyInquiryUnreadError(new Error("Unexpected")),
    ).toBe("fatal");
  });

  it.each([null, undefined, "error", 123, {}])(
    "Axios以外の値をfatalとして分類する: %j",
    (error) => {
      expect(classifyInquiryUnreadError(error)).toBe("fatal");
    },
  );
});

describe("parseInquiryUnreadRetryAfter", () => {
  const now = Date.parse("2026-11-25T06:00:00.000Z");

  it.each([
    ["120", 120_000],
    [120, 120_000],
    ["0", 0],
    [0, 0],
    [" 60 ", 60_000],
    ["600", 600_000],
    ["0010", 10_000],
  ] as const)(
    "秒数形式 %s を %i ミリ秒に変換する",
    (value, expected) => {
      expect(
        parseInquiryUnreadRetryAfter(value, now),
      ).toBe(expected);
    },
  );

  it("未来のHTTP日時を待機時間に変換する", () => {
    expect(
      parseInquiryUnreadRetryAfter(
        "Wed, 25 Nov 2026 06:10:00 GMT",
        now,
      ),
    ).toBe(600_000);
  });

  it("過去のHTTP日時は0を返す", () => {
    expect(
      parseInquiryUnreadRetryAfter(
        "Wed, 25 Nov 2026 05:59:00 GMT",
        now,
      ),
    ).toBe(0);
  });

  it("現在と同じHTTP日時は0を返す", () => {
    expect(
      parseInquiryUnreadRetryAfter(
        "Wed, 25 Nov 2026 06:00:00 GMT",
        now,
      ),
    ).toBe(0);
  });

  it.each([
    null,
    undefined,
    "",
    "   ",
    "-1",
    -1,
    "1.5",
    1.5,
    "1e3",
    "invalid",
    "120seconds",
    "2026-11-25",
    "Wed, 31 Feb 2026 06:00:00 GMT",
    "Mon, 25 Nov 2026 06:00:00 GMT",
    "Wed, 25 Nov 2026 25:00:00 GMT",
    "999999999999999999999999",
    NaN,
    Infinity,
    true,
    {},
    ["120"],
  ])("不正な値にはnullを返す: %j", (value) => {
    expect(
      parseInquiryUnreadRetryAfter(value, now),
    ).toBeNull();
  });
});

describe("getInquiryUnreadRetryAfterMs", () => {
  const now = Date.parse("2026-11-25T06:00:00.000Z");

  it("429レスポンスから秒数を取得する", () => {
    expect(
      getInquiryUnreadRetryAfterMs(
        createHttpError(429, "120"),
        now,
      ),
    ).toBe(120_000);
  });

  it("429レスポンスからHTTP日時を取得する", () => {
    expect(
      getInquiryUnreadRetryAfterMs(
        createHttpError(
          429,
          "Wed, 25 Nov 2026 06:10:00 GMT",
        ),
        now,
      ),
    ).toBe(600_000);
  });

  it("Retry-Afterが存在しない場合はnullを返す", () => {
    expect(
      getInquiryUnreadRetryAfterMs(
        createHttpError(429),
        now,
      ),
    ).toBeNull();
  });

  it("Retry-Afterが不正な場合はnullを返す", () => {
    expect(
      getInquiryUnreadRetryAfterMs(
        createHttpError(429, "invalid"),
        now,
      ),
    ).toBeNull();
  });

  it("429以外のレスポンスではnullを返す", () => {
    expect(
      getInquiryUnreadRetryAfterMs(
        createHttpError(503, "120"),
        now,
      ),
    ).toBeNull();
  });

  it("レスポンスが存在しない場合はnullを返す", () => {
    expect(
      getInquiryUnreadRetryAfterMs(
        new AxiosError("Network Error", "ERR_NETWORK"),
        now,
      ),
    ).toBeNull();
  });

  it("Axios以外のエラーではnullを返す", () => {
    expect(
      getInquiryUnreadRetryAfterMs(
        new Error("Unexpected"),
        now,
      ),
    ).toBeNull();
  });
});

describe("getInquiryUnreadRetryAfterMs with raw headers", () => {
  const now = Date.parse("2026-11-25T06:00:00.000Z");

  function createRawHeaderError(
    status: number,
    headers: AxiosResponse["headers"],
  ): AxiosError {
    const response: AxiosResponse = {
      data: {},
      status,
      statusText: "",
      headers,
      config: {
        headers: new AxiosHeaders(),
      },
    };

    return new AxiosError(
      "Request failed",
      undefined,
      response.config,
      undefined,
      response,
    );
  }

  it.each([
    "retry-after",
    "RETRY-AFTER",
    "Retry-After",
  ])("ヘッダー名 %s から待機時間を取得する", (key) => {
    const error = createRawHeaderError(429, {
      [key]: "120",
    });

    expect(
      getInquiryUnreadRetryAfterMs(error, now),
    ).toBe(120_000);
  });

  it("HTTP日時形式の待機時間を取得する", () => {
    const error = createRawHeaderError(429, {
      "Retry-After": "Wed, 25 Nov 2026 06:10:00 GMT",
    });

    expect(
      getInquiryUnreadRetryAfterMs(error, now),
    ).toBe(600_000);
  });

  it("ヘッダー未指定の場合はnullを返す", () => {
    const error = createRawHeaderError(429, {});

    expect(
      getInquiryUnreadRetryAfterMs(error, now),
    ).toBeNull();
  });

  it("不正なヘッダー値の場合はnullを返す", () => {
    const error = createRawHeaderError(429, {
      "Retry-After": "invalid",
    });

    expect(
      getInquiryUnreadRetryAfterMs(error, now),
    ).toBeNull();
  });

  it("429以外のレスポンスではnullを返す", () => {
    const error = createRawHeaderError(503, {
      "Retry-After": "120",
    });

    expect(
      getInquiryUnreadRetryAfterMs(error, now),
    ).toBeNull();
  });
});
