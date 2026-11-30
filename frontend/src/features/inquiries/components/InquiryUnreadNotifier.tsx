import { Alert, Snackbar } from "@mui/material";
import { useEffect, useRef, useState } from "react";

import { getInquiryUnreadSummary } from "../api/get-inquiry-unread-summary";
import type { InquiryUnreadSummary } from "../types/inquiry";

import {
  hasNewInquiryUnreadMessages,
} from "../utils/inquiry-unread-detection";

import {
  classifyInquiryUnreadError,
  getInquiryUnreadRetryAfterMs,
} from "../utils/inquiry-unread-error";

import {
  INQUIRY_UNREAD_POLL_INTERVAL_MS,
  getInquiryUnreadDeadlineMs,
  getInquiryUnreadRetryDelayMs,
  getInquiryUnreadTimerDelayMs,
} from "../utils/inquiry-unread-polling";

interface InquiryUnreadNotifierProps {
  children: (unreadCount: number) => React.ReactNode;
}

/**
 * ログイン中に問い合わせの未読状態を監視する。
 *
 * 通常時は30秒間隔で未読サマリーを取得する。
 * 通信失敗時は指数バックオフを適用する。
 * オフライン時および画面非表示時は通信を停止する。
 *
 * 未読件数はchildrenへ渡し、
 * 新着メッセージを検知した場合はSnackbarで通知する。
 */
export function InquiryUnreadNotifier({
  children,
}: InquiryUnreadNotifierProps) {
  const [unreadSummary, setUnreadSummary] =
    useState<InquiryUnreadSummary | null>(null);

  /**
   * 最後に正常取得した未読サマリー。
   * nullは初回取得前を表す。
   */
  const previousUnreadSummaryRef =
    useRef<InquiryUnreadSummary | null>(null);

  const [isSnackbarOpen, setIsSnackbarOpen] = useState(false);

  useEffect(() => {
    let disposed = false;
    let pollingStopped = false;
    let consecutiveFailures = 0;
    let resumeRequested = false;

    let timerId: number | null = null;
    let activeController: AbortController | null = null;

    /**
     * HTTP 429による再試行禁止期限。
     */
    let retryNotBefore = 0;

    /**
     * ネットワークと画面表示状態から通信可否を判定する。
     */
    const isEnvironmentAvailable = (): boolean => {
      return (
        navigator.onLine &&
        document.visibilityState === "visible"
      );
    };

    /**
     * 前回の環境状態。
     * 同一状態のイベントによる不要な再取得を防止する。
     */
    let wasEnvironmentAvailable =
      isEnvironmentAvailable();

    const canPoll = (): boolean => {
      return (
        !disposed &&
        !pollingStopped &&
        isEnvironmentAvailable()
      );
    };

    const clearPollingTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    /**
     * 指定した待機時間の経過後に次回通信を開始する。
     *
     * 長時間の待機はブラウザのタイマー上限に合わせて
     * 分割し、期限到達まで再確認する。
     */
    const scheduleNextPoll = (delayMs: number) => {
      clearPollingTimer();

      if (!canPoll()) {
        return;
      }

      const deadline = Math.max(
        getInquiryUnreadDeadlineMs(delayMs),
        retryNotBefore,
      );

      const scheduleRemainingTime = () => {
        if (!canPoll()) {
          return;
        }

        const remainingMs = deadline - Date.now();

        if (remainingMs <= 0) {
          void fetchUnreadSummary();
          return;
        }

        timerId = window.setTimeout(() => {
          timerId = null;
          scheduleRemainingTime();
        }, getInquiryUnreadTimerDelayMs(remainingMs));
      };

      scheduleRemainingTime();
    };

    /**
     * 未読サマリーを取得する。
     */
    const fetchUnreadSummary = async () => {
      if (!canPoll() || activeController !== null) {
        return;
      }

      if (Date.now() < retryNotBefore) {
        scheduleNextPoll(0);
        return;
      }

      clearPollingTimer();

      const controller = new AbortController();
      activeController = controller;

      let nextDelayMs = INQUIRY_UNREAD_POLL_INTERVAL_MS;

      try {
        const response = await getInquiryUnreadSummary(
          controller.signal,
        );

        if (disposed || controller.signal.aborted) {
          return;
        }

        if (
          hasNewInquiryUnreadMessages(
            previousUnreadSummaryRef.current,
            response,
          )
        ) {
          setIsSnackbarOpen(true);
        }

        previousUnreadSummaryRef.current = response;

        setUnreadSummary(response);

        consecutiveFailures = 0;
        retryNotBefore = 0;
      } catch (error) {
        if (disposed || controller.signal.aborted) {
          return;
        }

        const errorKind = classifyInquiryUnreadError(error);

        if (errorKind === "cancelled") {
          return;
        }

        console.error(
          "問い合わせ未読サマリーの取得に失敗しました。",
          error,
        );

        if (
          errorKind === "unauthorized" ||
          errorKind === "forbidden"
        ) {
          pollingStopped = true;

          previousUnreadSummaryRef.current = null;
          setUnreadSummary(null);
          setIsSnackbarOpen(false);

          return;
        }

        if (errorKind === "fatal") {
          pollingStopped = true;
          return;
        }

        consecutiveFailures = Math.min(
          consecutiveFailures + 1,
          4,
        );

        const retryAfterMs =
          errorKind === "rate-limited"
            ? getInquiryUnreadRetryAfterMs(error)
            : null;

        nextDelayMs = getInquiryUnreadRetryDelayMs(
          consecutiveFailures,
          retryAfterMs,
        );

        if (errorKind === "rate-limited") {
          retryNotBefore =
            getInquiryUnreadDeadlineMs(nextDelayMs);
        }
      } finally {
        activeController = null;

        if (canPoll()) {
          const delayMs = resumeRequested
            ? 0
            : nextDelayMs;

          resumeRequested = false;

          scheduleNextPoll(delayMs);
        }
      }
    };

    /**
     * ネットワーク状態と画面表示状態の変化を監視する。
     *
     * 通信可能状態への遷移時のみ再取得を行い、
     * 同一状態のイベントによる重複取得を防止する。
     */
    const handleEnvironmentChange = () => {
      const isAvailable = isEnvironmentAvailable();

      if (isAvailable === wasEnvironmentAvailable) {
        return;
      }

      wasEnvironmentAvailable = isAvailable;

      if (!isAvailable) {
        resumeRequested = false;
        clearPollingTimer();
        activeController?.abort();
        return;
      }

      if (!canPoll()) {
        return;
      }

      clearPollingTimer();

      if (activeController !== null) {
        if (activeController.signal.aborted) {
          resumeRequested = true;
        }

        return;
      }

      resumeRequested = false;
      scheduleNextPoll(0);
    };

    window.addEventListener(
      "offline",
      handleEnvironmentChange,
    );

    window.addEventListener(
      "online",
      handleEnvironmentChange,
    );

    document.addEventListener(
      "visibilitychange",
      handleEnvironmentChange,
    );

    /**
     * 初回表示時はオンラインかつ画面表示中の場合のみ取得する。
     */
    if (canPoll()) {
      void fetchUnreadSummary();
    }

    return () => {
      disposed = true;

      clearPollingTimer();
      activeController?.abort();

      window.removeEventListener(
        "offline",
        handleEnvironmentChange,
      );

      window.removeEventListener(
        "online",
        handleEnvironmentChange,
      );

      document.removeEventListener(
        "visibilitychange",
        handleEnvironmentChange,
      );
    };
  }, []);

  const unreadCount = unreadSummary?.totalUnreadCount ?? 0;

  return (
    <>
      {children(unreadCount)}

      <Snackbar
        open={isSnackbarOpen}
        autoHideDuration={6000}
        onClose={() => {
          setIsSnackbarOpen(false);
        }}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
      >
        <Alert
          severity="info"
          variant="filled"
          onClose={() => {
            setIsSnackbarOpen(false);
          }}
        >
          新しいメッセージが届きました。
        </Alert>
      </Snackbar>
    </>
  );
}
