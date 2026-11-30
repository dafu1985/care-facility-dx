import axios, { AxiosHeaders } from "axios";

/**
 * 未読サマリーAPIのエラー分類。
 */
export type InquiryUnreadErrorKind =
  | "cancelled"
  | "unauthorized"
  | "forbidden"
  | "rate-limited"
  | "retryable"
  | "fatal";

/**
 * 未読サマリーAPIのエラーを分類する。
 *
 * リトライの実行やタイマーの管理は、
 * 呼び出し元のポーリング処理で行う。
 */
export function classifyInquiryUnreadError(
  error: unknown,
): InquiryUnreadErrorKind {
  if (axios.isCancel(error)) {
    return "cancelled";
  }

  if (!axios.isAxiosError(error)) {
    return "fatal";
  }

  if (error.code === "ERR_CANCELED") {
    return "cancelled";
  }

  const statusCode = error.response?.status;

  if (statusCode === 401) {
    return "unauthorized";
  }

  if (statusCode === 403) {
    return "forbidden";
  }

  if (statusCode === 429) {
    return "rate-limited";
  }

  if (statusCode === 408) {
    return "retryable";
  }

  if (
    statusCode !== undefined &&
    statusCode >= 500 &&
    statusCode < 600
  ) {
    return "retryable";
  }

  if (
    !error.response &&
    (
      error.code === "ERR_NETWORK" ||
      error.code === "ECONNABORTED" ||
      error.code === "ETIMEDOUT"
    )
  ) {
    return "retryable";
  }

  return "fatal";
}

/**
 * Retry-Afterヘッダーを待機時間（ミリ秒）に変換する。
 *
 * 秒数形式とHTTP日時形式に対応する。
 * 不正な値や未指定の場合はnullを返す。
 */
export function parseInquiryUnreadRetryAfter(
  value: unknown,
  now: number = Date.now(),
): number | null {
  if (typeof value !== "string" && typeof value !== "number") {
    return null;
  }

  const normalizedValue = String(value).trim();

  if (normalizedValue === "") {
    return null;
  }

  if (/^\d+$/.test(normalizedValue)) {
    const milliseconds = Number(normalizedValue) * 1000;

    return Number.isSafeInteger(milliseconds)
      ? milliseconds
      : null;
  }

  if (
    !/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(
      normalizedValue,
    )
  ) {
    return null;
  }

  const retryAt = Date.parse(normalizedValue);

  if (!Number.isFinite(retryAt)) {
    return null;
  }

  if (new Date(retryAt).toUTCString() !== normalizedValue) {
    return null;
  }

  return Math.max(0, retryAt - now);
}

/**
 * AxiosエラーからRetry-Afterの待機時間を取得する。
 */
export function getInquiryUnreadRetryAfterMs(
  error: unknown,
  now: number = Date.now(),
): number | null {
  if (!axios.isAxiosError(error)) {
    return null;
  }

  if (error.response?.status !== 429) {
    return null;
  }

  const headers = error.response.headers;

  const retryAfter =
    headers instanceof AxiosHeaders
      ? headers.get("Retry-After")
      : Object.entries(headers).find(
          ([key]) => key.toLowerCase() === "retry-after",
        )?.[1];

  return parseInquiryUnreadRetryAfter(retryAfter, now);
}
