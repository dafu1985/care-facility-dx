import { isValidElement } from "react";
import type { ReactNode } from "react";
import { matchRoutes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { router } from "./index";

import { AuthenticatedLayout } from "../components/layout/AuthenticatedLayout";

import { RequireAuth } from "../features/auth/components/RequireAuth";
import { RequireCareManager } from "../features/auth/components/RequireCareManager";
import { HomePage } from "../features/auth/pages/HomePage";
import { LoginPage } from "../features/auth/pages/LoginPage";

import { FacilityDetailPage } from "../features/facilities/pages/FacilityDetailPage";
import { FacilitySearchPage } from "../features/facilities/pages/FacilitySearchPage";

import { InquiryCreatePage } from "../features/inquiries/pages/InquiryCreatePage";
import { InquiryDetailRoute } from "../features/inquiries/components/InquiryDetailRoute";
import { InquiryListPage } from "../features/inquiries/pages/InquiryListPage";

import { ClientConditionEditPage } from "../features/placement-cases/pages/ClientConditionEditPage";
import { MedicalRequirementsEditPage } from "../features/placement-cases/pages/MedicalRequirementsEditPage";
import { PlacementCaseCreatePage } from "../features/placement-cases/pages/PlacementCaseCreatePage";
import { PlacementCaseDetailPage } from "../features/placement-cases/pages/PlacementCaseDetailPage";
import { PlacementCaseListPage } from "../features/placement-cases/pages/PlacementCaseListPage";

import { RequireAdmin } from "../features/admin/components/RequireAdmin";
import { AdminFacilitiesPage } from "../features/admin/pages/AdminFacilitiesPage";
import { AdminFacilityDetailPage } from "../features/admin/pages/AdminFacilityDetailPage";

/**
 * テスト用のURLパラメータ。
 */
const FACILITY_ID = "test-facility-id";
const INQUIRY_ID = "test-inquiry-id";
const PLACEMENT_CASE_ID = "test-placement-case-id";

/**
 * 実際のルーティング定義に対する期待値。
 */
const routeCases = [
  {
    url: "/login",
    path: "/login",
    component: LoginPage,
    requiresAuth: false,
    requiresAdmin: false,
    requiresCareManager: false,
  },
  {
    url: "/",
    path: "/",
    component: HomePage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: false,
  },
  {
    url: "/inquiries",
    path: "/inquiries",
    component: InquiryListPage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: false,
  },
  {
    url: `/inquiries/${INQUIRY_ID}`,
    path: "/inquiries/:inquiryId",
    component: InquiryDetailRoute,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: false,
  },
  {
    url: "/facilities",
    path: "/facilities",
    component: FacilitySearchPage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: false,
  },
  {
    url: `/facilities/${FACILITY_ID}`,
    path: "/facilities/:facilityId",
    component: FacilityDetailPage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: false,
  },
  {
    url: `/facilities/${FACILITY_ID}/inquiry`,
    path: "/facilities/:facilityId/inquiry",
    component: InquiryCreatePage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: false,
  },
  {
    url: "/placement-cases",
    path: "/placement-cases",
    component: PlacementCaseListPage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: true,
  },
  {
    url: "/placement-cases/new",
    path: "/placement-cases/new",
    component: PlacementCaseCreatePage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: true,
  },
  {
    url: `/placement-cases/${PLACEMENT_CASE_ID}/conditions`,
    path: "/placement-cases/:placementCaseId/conditions",
    component: ClientConditionEditPage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: true,
  },
  {
    url: `/placement-cases/${PLACEMENT_CASE_ID}/medical-requirements`,
    path: "/placement-cases/:placementCaseId/medical-requirements",
    component: MedicalRequirementsEditPage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: true,
  },
  {
    url: `/placement-cases/${PLACEMENT_CASE_ID}`,
    path: "/placement-cases/:placementCaseId",
    component: PlacementCaseDetailPage,
    requiresAuth: true,
    requiresAdmin: false,
    requiresCareManager: true,
  },
  {
    url: "/admin/facilities",
    path: "/admin/facilities",
    component: AdminFacilitiesPage,
    requiresAuth: true,
    requiresAdmin: true,
    requiresCareManager: false,
  },
  {
    url: `/admin/facilities/${FACILITY_ID}`,
    path: "/admin/facilities/:facilityId",
    component: AdminFacilityDetailPage,
    requiresAuth: true,
    requiresAdmin: true,
    requiresCareManager: false,
  },
];

/**
 * 実際のルーティング定義からマッチ結果を取得する。
 */
function getRouteMatches(url: string) {
  const matches = matchRoutes(router.routes, url);

  if (!matches || matches.length === 0) {
    throw new Error(`ルートが見つかりません: ${url}`);
  }

  return matches;
}

/**
 * 最終的にマッチしたルートを取得する。
 */
function getLeafMatch(url: string) {
  const matches = getRouteMatches(url);

  return matches[matches.length - 1]!;
}

/**
 * React要素の子要素を取得する。
 */
function getChildren(element: ReactNode): ReactNode {
  if (!isValidElement<{ children?: ReactNode }>(element)) {
    throw new Error("有効なReact要素ではありません。");
  }

  return element.props.children;
}

/**
 * React要素のコンポーネント型を取得する。
 */
function getElementType(element: ReactNode) {
  if (!isValidElement(element)) {
    throw new Error("有効なReact要素ではありません。");
  }

  return element.type;
}

/**
 * アプリケーションのルーティング回帰テスト。
 */
describe("Application Router", () => {
  describe("ルート登録と遷移先", () => {
    it.each(routeCases)(
      "$url が正しい画面にマッチする",
      ({ url, path, component, requiresAdmin, requiresCareManager }) => {
        const match = getLeafMatch(url);

        expect(match.route.path).toBe(path);

        const element = match.route.element;

        const pageElement =
          requiresAdmin || requiresCareManager ? getChildren(element) : element;

        expect(getElementType(pageElement)).toBe(component);
      },
    );
  });

  describe("公開ルート", () => {
    it("ログイン画面は認証ガードを必要としない", () => {
      const matches = getRouteMatches("/login");

      expect(matches).toHaveLength(1);

      expect(getElementType(matches[0]!.route.element)).toBe(LoginPage);
    });
  });

  describe("認証ガード", () => {
    it.each(routeCases.filter((route) => route.requiresAuth))(
      "$url はRequireAuthとAuthenticatedLayoutの配下にある",
      ({ url }) => {
        const matches = getRouteMatches(url);

        expect(matches).toHaveLength(2);

        const parentElement = matches[0]!.route.element;

        expect(getElementType(parentElement)).toBe(RequireAuth);

        expect(getElementType(getChildren(parentElement))).toBe(
          AuthenticatedLayout,
        );
      },
    );
  });

  describe("管理者権限ガード", () => {
    it.each(routeCases.filter((route) => route.requiresAdmin))(
      "$url はRequireAdminで保護されている",
      ({ url, component }) => {
        const match = getLeafMatch(url);
        const element = match.route.element;

        expect(getElementType(element)).toBe(RequireAdmin);

        expect(getElementType(getChildren(element))).toBe(component);
      },
    );
  });

  describe("ケアマネジャー権限ガード", () => {
    it.each(routeCases.filter((route) => route.requiresCareManager))(
      "$url はRequireCareManagerで保護されている",
      ({ url, component }) => {
        const element = getLeafMatch(url).route.element;

        expect(getElementType(element)).toBe(RequireCareManager);
        expect(getElementType(getChildren(element))).toBe(component);
      },
    );
  });

  describe("URLパラメータ", () => {
    it("問い合わせ詳細のinquiryIdを取得する", () => {
      const match = getLeafMatch(`/inquiries/${INQUIRY_ID}`);

      expect(match.params.inquiryId).toBe(INQUIRY_ID);
    });

    it("施設詳細のfacilityIdを取得する", () => {
      const match = getLeafMatch(`/facilities/${FACILITY_ID}`);

      expect(match.params.facilityId).toBe(FACILITY_ID);
    });

    it("問い合わせ作成のfacilityIdを取得する", () => {
      const match = getLeafMatch(`/facilities/${FACILITY_ID}/inquiry`);

      expect(match.params.facilityId).toBe(FACILITY_ID);
    });

    it("施設探し案件のplacementCaseIdを取得する", () => {
      const match = getLeafMatch(`/placement-cases/${PLACEMENT_CASE_ID}`);

      expect(match.params.placementCaseId).toBe(PLACEMENT_CASE_ID);
    });

    it("管理者向け施設詳細のfacilityIdを取得する", () => {
      const match = getLeafMatch(`/admin/facilities/${FACILITY_ID}`);

      expect(match.params.facilityId).toBe(FACILITY_ID);
    });
  });

  describe("ルート競合", () => {
    it("案件新規作成のnewをplacementCaseIdとして扱わない", () => {
      const match = getLeafMatch("/placement-cases/new");

      expect(match.route.path).toBe("/placement-cases/new");

      expect(match.params.placementCaseId).toBeUndefined();

      expect(getElementType(match.route.element)).toBe(RequireCareManager);
      expect(getElementType(getChildren(match.route.element))).toBe(
        PlacementCaseCreatePage,
      );
    });
  });

  describe("未登録ルート", () => {
    it("存在しないURLにはマッチしない", () => {
      expect(matchRoutes(router.routes, "/unknown-page")).toBeNull();
    });

    it("存在しない管理者向けURLにはマッチしない", () => {
      expect(matchRoutes(router.routes, "/admin/unknown-page")).toBeNull();
    });
  });
});
