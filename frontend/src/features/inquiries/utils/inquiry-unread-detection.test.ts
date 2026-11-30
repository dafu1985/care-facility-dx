import { describe, expect, it } from "vitest";

import type {
  InquiryUnreadItem,
  InquiryUnreadSummary,
} from "../types/inquiry";

import {
  hasNewInquiryUnreadMessages,
} from "./inquiry-unread-detection";

const OLD_TIMESTAMP = "2026-11-27T01:00:00.000Z";
const NEW_TIMESTAMP = "2026-11-27T02:00:00.000Z";

function createItem(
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

function createSummary(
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

describe("hasNewInquiryUnreadMessages", () => {
  describe("初回取得", () => {
    it("初回取得時に未読が存在しても通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          null,
          createSummary(createItem("A", 5)),
        ),
      ).toBe(false);
    });

    it("初回取得時に未読が0件でも通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          null,
          createSummary(),
        ),
      ).toBe(false);
    });
  });

  describe("未読総件数の変化", () => {
    it("未読総件数が増加した場合は通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 2)),
          createSummary(createItem("A", 3)),
        ),
      ).toBe(true);
    });

    it("未読総件数が減少しただけでは通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3)),
          createSummary(createItem("A", 2)),
        ),
      ).toBe(false);
    });

    it("未読総件数が変化しない場合は通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3)),
          createSummary(createItem("A", 3)),
        ),
      ).toBe(false);
    });

    it("全件既読になった場合は通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3)),
          createSummary(),
        ),
      ).toBe(false);
    });
  });

  describe("最新未読日時の変化", () => {
    it("未読総件数が同じでも最新日時が更新されれば通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3)),
          createSummary(
            createItem("A", 3, NEW_TIMESTAMP),
          ),
        ),
      ).toBe(true);
    });

    it("未読総件数が減少しても最新日時が更新されれば通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 5)),
          createSummary(
            createItem("A", 3, NEW_TIMESTAMP),
          ),
        ),
      ).toBe(true);
    });

    it("最新日時が古くなった場合は通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(
            createItem("A", 3, NEW_TIMESTAMP),
          ),
          createSummary(createItem("A", 3)),
        ),
      ).toBe(false);
    });

    it("タイムゾーン表記が異なっても同一時刻なら通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3)),
          createSummary(
            createItem(
              "A",
              3,
              "2026-11-27T10:00:00.000+09:00",
            ),
          ),
        ),
      ).toBe(false);
    });

    it("最新日時が1ミリ秒更新された場合も通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3)),
          createSummary(
            createItem(
              "A",
              3,
              "2026-11-27T01:00:00.001Z",
            ),
          ),
        ),
      ).toBe(true);
    });
  });

  describe("問い合わせ単位の変化", () => {
    it("未読0件から新しい未読が発生した場合は通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(),
          createSummary(createItem("A", 1)),
        ),
      ).toBe(true);
    });

    it("総件数が同じでも新しい未読問い合わせがあれば通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3)),
          createSummary(
            createItem("A", 2),
            createItem("B", 1),
          ),
        ),
      ).toBe(true);
    });

    it("総件数が減少しても新しい未読問い合わせがあれば通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 5)),
          createSummary(
            createItem("A", 1),
            createItem("B", 1),
          ),
        ),
      ).toBe(true);
    });

    it("既読化による問い合わせの消失だけでは通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(
            createItem("A", 2),
            createItem("B", 1),
          ),
          createSummary(createItem("A", 2)),
        ),
      ).toBe(false);
    });

    it("前回未読0件の問い合わせに未読が発生した場合は通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(
            createItem("A", 0),
            createItem("B", 2),
          ),
          createSummary(
            createItem("A", 1),
            createItem("B", 1),
          ),
        ),
      ).toBe(true);
    });

    it("今回追加された問い合わせが未読0件なら通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 2)),
          createSummary(
            createItem("A", 2),
            createItem("B", 0),
          ),
        ),
      ).toBe(false);
    });
  });

  describe("不正な日時", () => {
    it("前回の日時が不正な場合は日時による通知を行わない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(
            createItem("A", 3, "invalid-date"),
          ),
          createSummary(
            createItem("A", 3, NEW_TIMESTAMP),
          ),
        ),
      ).toBe(false);
    });

    it("今回の日時が不正な場合は日時による通知を行わない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3)),
          createSummary(
            createItem("A", 3, "invalid-date"),
          ),
        ),
      ).toBe(false);
    });

    it("前回と今回の日時が空文字の場合は通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3, "")),
          createSummary(createItem("A", 3, "")),
        ),
      ).toBe(false);
    });

    it("日時が不正でも未読総件数が増加すれば通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(
            createItem("A", 2, "invalid-date"),
          ),
          createSummary(
            createItem("A", 3, "invalid-date"),
          ),
        ),
      ).toBe(true);
    });

    it("日時が不正でも新しい未読問い合わせは通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(createItem("A", 3)),
          createSummary(
            createItem("A", 2),
            createItem("B", 1, "invalid-date"),
          ),
        ),
      ).toBe(true);
    });
  });

  describe("データの整合性・副作用", () => {
    it("問い合わせの配列順序が変わっただけでは通知しない", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(
            createItem("A", 2),
            createItem("B", 1),
          ),
          createSummary(
            createItem("B", 1),
            createItem("A", 2),
          ),
        ),
      ).toBe(false);
    });

    it("複数の問い合わせのうち1件の日時が更新されれば通知する", () => {
      expect(
        hasNewInquiryUnreadMessages(
          createSummary(
            createItem("A", 2),
            createItem("B", 2),
            createItem("C", 2),
          ),
          createSummary(
            createItem("A", 2),
            createItem("B", 2, NEW_TIMESTAMP),
            createItem("C", 2),
          ),
        ),
      ).toBe(true);
    });

    it("判定処理によって引数の内容を変更しない", () => {
      const previous = createSummary(
        createItem("A", 2),
        createItem("B", 1),
      );

      const current = createSummary(
        createItem("A", 2, NEW_TIMESTAMP),
        createItem("B", 1),
      );

      const previousSnapshot = structuredClone(previous);
      const currentSnapshot = structuredClone(current);

      expect(
        hasNewInquiryUnreadMessages(previous, current),
      ).toBe(true);

      expect(previous).toEqual(previousSnapshot);
      expect(current).toEqual(currentSnapshot);
    });
  });
});
