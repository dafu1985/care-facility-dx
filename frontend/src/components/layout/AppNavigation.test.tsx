import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppNavigation } from "./AppNavigation";
import { getMe } from "../../features/auth/api/get-me";
import type { AuthMeResponse, UserRole } from "../../features/auth/types/auth";

vi.mock("../../features/auth/api/get-me", () => ({
  getMe: vi.fn(),
}));

const mockGetMe = vi.mocked(getMe);

function createUser(role: UserRole): AuthMeResponse {
  return {
    userId: "test-user-id",
    email: "test@example.com",
    role,
    facilityId: role === "FACILITY" ? "test-facility-id" : null,
  };
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderNavigation() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <AppNavigation />
      <Routes>
        <Route path="/" element={<h1>ホーム画面</h1>} />
        <Route path="/placement-cases" element={<h1>案件一覧画面</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

function expectCommonMenus() {
  expect(screen.getByRole("button", { name: /ホーム/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /施設検索/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /問い合わせ/ })).toBeInTheDocument();
}

describe("AppNavigation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("権限確認中は案件メニューを表示しない", async () => {
    const deferred = createDeferred<AuthMeResponse>();
    mockGetMe.mockReturnValue(deferred.promise);
    renderNavigation();

    expectCommonMenus();
    expect(screen.queryByRole("button", { name: /施設探し案件/ })).not.toBeInTheDocument();

    await act(async () => {
      deferred.resolve(createUser("CARE_MANAGER"));
    });
    expect(screen.getByRole("button", { name: /施設探し案件/ })).toBeInTheDocument();
  });

  it("CARE_MANAGERは案件メニューから案件一覧へ遷移できる", async () => {
    mockGetMe.mockResolvedValue(createUser("CARE_MANAGER"));
    renderNavigation();

    const button = await screen.findByRole("button", { name: /施設探し案件/ });
    expectCommonMenus();
    fireEvent.click(button);
    expect(await screen.findByRole("heading", { name: "案件一覧画面" })).toBeInTheDocument();
    expect(mockGetMe).toHaveBeenCalledTimes(1);
  });

  it.each(["ADMIN", "FACILITY"] as const)(
    "%sには案件メニューを表示しない",
    async (role) => {
      const deferred = createDeferred<AuthMeResponse>();
      mockGetMe.mockReturnValue(deferred.promise);
      renderNavigation();
      await act(async () => {
        deferred.resolve(createUser(role));
      });
      expectCommonMenus();
      expect(screen.queryByRole("button", { name: /施設探し案件/ })).not.toBeInTheDocument();
    },
  );

  it("権限取得に失敗した場合も案件メニューを表示しない", async () => {
    const deferred = createDeferred<AuthMeResponse>();
    mockGetMe.mockReturnValue(deferred.promise);
    renderNavigation();
    await act(async () => {
      deferred.reject(new Error("API request failed"));
    });
    expectCommonMenus();
    expect(screen.queryByRole("button", { name: /施設探し案件/ })).not.toBeInTheDocument();
  });

  it("アンマウント後に権限取得が成功しても案件メニューを表示しない", async () => {
    const deferred = createDeferred<AuthMeResponse>();
    mockGetMe.mockReturnValue(deferred.promise);
    const { unmount } = renderNavigation();
    unmount();
    await act(async () => {
      deferred.resolve(createUser("CARE_MANAGER"));
    });
    expect(screen.queryByRole("button", { name: /施設探し案件/ })).not.toBeInTheDocument();
  });
});
