import { describe, expect, it } from "vitest";

import {
  INQUIRY_UNREAD_POLL_INTERVAL_MS,
  INQUIRY_UNREAD_MAX_BACKOFF_MS,
  INQUIRY_UNREAD_MAX_TIMER_DELAY_MS,
  getInquiryUnreadBackoffMs,
  getInquiryUnreadRetryDelayMs,
  getInquiryUnreadTimerDelayMs,
  getInquiryUnreadDeadlineMs,
} from "./inquiry-unread-polling";

describe("getInquiryUnreadBackoffMs", () => {
  it.each([
    [0, 30_000],
    [1, 60_000],
    [2, 120_000],
    [3, 240_000],
    [4, 300_000],
    [5, 300_000],
    [10, 300_000],
    [1000, 300_000],
    [Number.MAX_SAFE_INTEGER, 300_000],
  ])(
    "連続失敗回数 %i に対して %i ミリ秒を返す",
    (failures, expected) => {
      expect(
        getInquiryUnreadBackoffMs(failures),
      ).toBe(expected);
    },
  );

  it.each([
    -1,
    -100,
    NaN,
    Infinity,
    -Infinity,
  ])("不正な失敗回数 %s は通常間隔を返す", (value) => {
    expect(
      getInquiryUnreadBackoffMs(value),
    ).toBe(INQUIRY_UNREAD_POLL_INTERVAL_MS);
  });

  it.each([
    [0.5, 30_000],
    [1.9, 60_000],
    [2.9, 120_000],
    [3.9, 240_000],
  ])(
    "小数の失敗回数 %s は切り捨てて計算する",
    (failures, expected) => {
      expect(
        getInquiryUnreadBackoffMs(failures),
      ).toBe(expected);
    },
  );

  it("バックオフ時間は最大値を超えない", () => {
    expect(
      getInquiryUnreadBackoffMs(100),
    ).toBe(INQUIRY_UNREAD_MAX_BACKOFF_MS);
  });
});

describe("getInquiryUnreadRetryDelayMs", () => {
  it("Retry-After未指定時はバックオフ時間を返す", () => {
    expect(
      getInquiryUnreadRetryDelayMs(1),
    ).toBe(60_000);
  });

  it.each([
    [1, null, 60_000],
    [1, 0, 60_000],
    [1, 30_000, 60_000],
    [1, 60_000, 60_000],
    [1, 120_000, 120_000],
    [2, 60_000, 120_000],
    [3, 300_000, 300_000],
    [4, 600_000, 600_000],
    [10, 3_600_000, 3_600_000],
    [1, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  ] as const)(
    "失敗回数 %i とRetry-After %s から待機時間を計算する",
    (failures, retryAfterMs, expected) => {
      expect(
        getInquiryUnreadRetryDelayMs(
          failures,
          retryAfterMs,
        ),
      ).toBe(expected);
    },
  );

  it.each([
    -1,
    -60_000,
    NaN,
    Infinity,
    -Infinity,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
  ])("不正なRetry-After %s は無視する", (value) => {
    expect(
      getInquiryUnreadRetryDelayMs(1, value),
    ).toBe(60_000);
  });
});

describe("getInquiryUnreadTimerDelayMs", () => {
  it.each([
    [0, 0],
    [1, 1],
    [30_000, 30_000],
    [300_000, 300_000],
    [600_000, 600_000],
    [0.1, 1],
    [1.1, 2],
    [1000.5, 1001],
  ])(
    "残り時間 %s を安全なタイマー値に変換する",
    (remainingMs, expected) => {
      expect(
        getInquiryUnreadTimerDelayMs(remainingMs),
      ).toBe(expected);
    },
  );

  it.each([
    -1,
    -30_000,
    NaN,
    Infinity,
    -Infinity,
  ])("不正な残り時間 %s は0を返す", (value) => {
    expect(
      getInquiryUnreadTimerDelayMs(value),
    ).toBe(0);
  });

  it("タイマー上限の1ミリ秒手前を維持する", () => {
    expect(
      getInquiryUnreadTimerDelayMs(
        INQUIRY_UNREAD_MAX_TIMER_DELAY_MS - 1,
      ),
    ).toBe(INQUIRY_UNREAD_MAX_TIMER_DELAY_MS - 1);
  });

  it("タイマー上限と同じ値を維持する", () => {
    expect(
      getInquiryUnreadTimerDelayMs(
        INQUIRY_UNREAD_MAX_TIMER_DELAY_MS,
      ),
    ).toBe(INQUIRY_UNREAD_MAX_TIMER_DELAY_MS);
  });

  it("タイマー上限を1ミリ秒超えた場合は制限する", () => {
    expect(
      getInquiryUnreadTimerDelayMs(
        INQUIRY_UNREAD_MAX_TIMER_DELAY_MS + 1,
      ),
    ).toBe(INQUIRY_UNREAD_MAX_TIMER_DELAY_MS);
  });

  it("巨大な待機時間をタイマー上限に制限する", () => {
    expect(
      getInquiryUnreadTimerDelayMs(
        Number.MAX_SAFE_INTEGER,
      ),
    ).toBe(INQUIRY_UNREAD_MAX_TIMER_DELAY_MS);
  });
});


describe("getInquiryUnreadDeadlineMs", () => {
  const now = 1_800_000_000_000;

  it.each([
    [0, now],
    [1, now + 1],
    [30_000, now + 30_000],
    [60_000, now + 60_000],
    [300_000, now + 300_000],
    [3_600_000, now + 3_600_000],
  ])(
    "待機時間 %s から正しい期限 %s を計算する",
    (delayMs, expected) => {
      expect(
        getInquiryUnreadDeadlineMs(delayMs, now),
      ).toBe(expected);
    },
  );

  it.each([
    -1,
    -30_000,
    NaN,
    Infinity,
    -Infinity,
  ])(
    "不正な待機時間 %s は現在時刻を返す",
    (delayMs) => {
      expect(
        getInquiryUnreadDeadlineMs(delayMs, now),
      ).toBe(now);
    },
  );

  it.each([
    [0.1, now + 1],
    [1.1, now + 2],
    [1000.5, now + 1001],
  ])(
    "小数の待機時間 %s は切り上げる",
    (delayMs, expected) => {
      expect(
        getInquiryUnreadDeadlineMs(delayMs, now),
      ).toBe(expected);
    },
  );

  it("安全な整数上限の1ミリ秒手前を維持する", () => {
    const delayMs =
      Number.MAX_SAFE_INTEGER - now - 1;

    expect(
      getInquiryUnreadDeadlineMs(delayMs, now),
    ).toBe(Number.MAX_SAFE_INTEGER - 1);
  });

  it("安全な整数上限と一致する期限を維持する", () => {
    const delayMs =
      Number.MAX_SAFE_INTEGER - now;

    expect(
      getInquiryUnreadDeadlineMs(delayMs, now),
    ).toBe(Number.MAX_SAFE_INTEGER);
  });

  it("安全な整数上限を1ミリ秒超える場合は制限する", () => {
    const delayMs =
      Number.MAX_SAFE_INTEGER - now + 1;

    expect(
      getInquiryUnreadDeadlineMs(delayMs, now),
    ).toBe(Number.MAX_SAFE_INTEGER);
  });

  it("巨大な待機時間でも安全な整数上限に制限する", () => {
    expect(
      getInquiryUnreadDeadlineMs(
        Number.MAX_SAFE_INTEGER,
        now,
      ),
    ).toBe(Number.MAX_SAFE_INTEGER);
  });

  it("現在時刻が安全な整数上限でも期限を超過しない", () => {
    expect(
      getInquiryUnreadDeadlineMs(
        30_000,
        Number.MAX_SAFE_INTEGER,
      ),
    ).toBe(Number.MAX_SAFE_INTEGER);
  });

  it.each([
    -1,
    -30_000,
    NaN,
    Infinity,
    -Infinity,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
  ])(
    "不正な現在時刻 %s はRangeErrorを発生させる",
    (invalidNow) => {
      expect(() =>
        getInquiryUnreadDeadlineMs(30_000, invalidNow),
      ).toThrow(RangeError);
    },
  );

  it("現在時刻を省略した場合はDate.nowを使用する", () => {
    const before = Date.now();

    const deadline =
      getInquiryUnreadDeadlineMs(30_000);

    const after = Date.now();

    expect(deadline).toBeGreaterThanOrEqual(
      before + 30_000,
    );

    expect(deadline).toBeLessThanOrEqual(
      after + 30_000,
    );
  });
});
