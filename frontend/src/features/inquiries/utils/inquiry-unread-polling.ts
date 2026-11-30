/**
 * 未読サマリーの通常ポーリング間隔。
 */
export const INQUIRY_UNREAD_POLL_INTERVAL_MS = 30_000;

/**
 * 指数バックオフの最大待機時間。
 */
export const INQUIRY_UNREAD_MAX_BACKOFF_MS = 300_000;

/**
 * 指数バックオフの倍率。
 */
const INQUIRY_UNREAD_BACKOFF_MULTIPLIER = 2;

/**
 * ブラウザのsetTimeoutで指定可能な最大待機時間。
 */
export const INQUIRY_UNREAD_MAX_TIMER_DELAY_MS = 2_147_483_647;

/**
 * 連続失敗回数に応じたバックオフ時間を取得する。
 *
 * 0回: 30秒
 * 1回: 60秒
 * 2回: 120秒
 * 3回: 240秒
 * 4回以降: 300秒
 */
export function getInquiryUnreadBackoffMs(
  consecutiveFailures: number,
): number {
  if (
    !Number.isFinite(consecutiveFailures) ||
    consecutiveFailures <= 0
  ) {
    return INQUIRY_UNREAD_POLL_INTERVAL_MS;
  }

  const failures = Math.min(
    Math.floor(consecutiveFailures),
    4,
  );

  return Math.min(
    INQUIRY_UNREAD_POLL_INTERVAL_MS *
      INQUIRY_UNREAD_BACKOFF_MULTIPLIER ** failures,
    INQUIRY_UNREAD_MAX_BACKOFF_MS,
  );
}

/**
 * バックオフとRetry-Afterを考慮した待機時間を取得する。
 *
 * Retry-Afterがバックオフより長い場合は、
 * サーバーが指定した待機時間を優先する。
 */
export function getInquiryUnreadRetryDelayMs(
  consecutiveFailures: number,
  retryAfterMs: number | null = null,
): number {
  const backoffMs = getInquiryUnreadBackoffMs(
    consecutiveFailures,
  );

  if (
    retryAfterMs === null ||
    !Number.isSafeInteger(retryAfterMs) ||
    retryAfterMs < 0
  ) {
    return backoffMs;
  }

  return Math.max(backoffMs, retryAfterMs);
}

/**
 * setTimeoutに安全に渡せる待機時間を取得する。
 *
 * 最大値を超える待機時間は分割して管理する。
 */
export function getInquiryUnreadTimerDelayMs(
  remainingMs: number,
): number {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) {
    return 0;
  }

  return Math.min(
    Math.ceil(remainingMs),
    INQUIRY_UNREAD_MAX_TIMER_DELAY_MS,
  );
}

/**
 * 指定した待機時間から安全な待機期限を計算する。
 *
 * JavaScriptの安全な整数範囲を超える場合は、
 * Number.MAX_SAFE_INTEGERを上限とする。
 *
 * @param delayMs 待機時間（ミリ秒）
 * @param now 現在時刻（Unixタイムスタンプ、ミリ秒）
 * @returns 待機期限
 */
export function getInquiryUnreadDeadlineMs(
  delayMs: number,
  now: number = Date.now(),
): number {
  if (!Number.isSafeInteger(now) || now < 0) {
    throw new RangeError("Invalid current timestamp");
  }

  if (!Number.isFinite(delayMs) || delayMs <= 0) {
    return now;
  }

  const normalizedDelayMs = Math.ceil(delayMs);

  const maxRemainingMs =
    Number.MAX_SAFE_INTEGER - now;

  if (normalizedDelayMs >= maxRemainingMs) {
    return Number.MAX_SAFE_INTEGER;
  }

  return now + normalizedDelayMs;
}
