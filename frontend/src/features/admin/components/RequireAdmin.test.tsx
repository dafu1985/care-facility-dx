import { act, fireEvent, render, screen } from "@testing-library/react";

import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { RequireAdmin } from "./RequireAdmin";
import { getMe } from "../../auth/api/get-me";

import type { AuthMeResponse, UserRole } from "../../auth/types/auth";

vi.mock("../../auth/api/get-me", () => ({
  getMe: vi.fn(),
}));

const mockGetMe = vi.mocked(getMe);

/**
 * テスト用ユーザー情報を生成する。
 */
function createUser(role: UserRole): AuthMeResponse {
  return {
    userId: "test-user-id",
    email: "test@example.com",
    role,
    facilityId: role === "FACILITY" ? "test-facility-id" : null,
  };
}

/**
 * APIレスポンスの完了タイミングを制御する。
 */
function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return {
    promise,
    resolve,
    reject,
  };
}

/**
 * ホーム画面と戻る操作を再現する。
 */
function HomeTestPage() {
  const navigate = useNavigate();

  return (
    <>
      <h1>ホーム画面</h1>

      <button onClick={() => navigate(-1)}>戻る</button>
    </>
  );
}

/**
 * 管理者権限ガードのコンポーネントテスト。
 */
describe("RequireAdmin", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  /**
   * テスト用の共通レンダリング処理。
   */
  function renderRequireAdmin() {
    return render(
      <MemoryRouter initialEntries={["/previous", "/admin"]} initialIndex={1}>
        <Routes>
          <Route path="/previous" element={<h1>前の画面</h1>} />

          <Route path="/" element={<HomeTestPage />} />

          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <h1>管理者専用画面</h1>
              </RequireAdmin>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("権限確認中は確認中メッセージを表示する", async () => {
    const deferred = createDeferred<AuthMeResponse>();

    mockGetMe.mockReturnValue(deferred.promise);

    renderRequireAdmin();

    expect(screen.getByText("権限を確認しています...")).toBeInTheDocument();

    await act(async () => {
      deferred.resolve(createUser("ADMIN"));
    });
  });

  it("ADMINの場合は管理者専用画面を表示する", async () => {
    mockGetMe.mockResolvedValue(createUser("ADMIN"));

    renderRequireAdmin();

    expect(
      await screen.findByRole("heading", {
        name: "管理者専用画面",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByText("権限を確認しています..."),
    ).not.toBeInTheDocument();
  });

  it("CARE_MANAGERの場合はホーム画面へ遷移する", async () => {
    mockGetMe.mockResolvedValue(createUser("CARE_MANAGER"));

    renderRequireAdmin();

    expect(
      await screen.findByRole("heading", {
        name: "ホーム画面",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: "管理者専用画面",
      }),
    ).not.toBeInTheDocument();
  });

  it("FACILITYの場合はホーム画面へ遷移する", async () => {
    mockGetMe.mockResolvedValue(createUser("FACILITY"));

    renderRequireAdmin();

    expect(
      await screen.findByRole("heading", {
        name: "ホーム画面",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: "管理者専用画面",
      }),
    ).not.toBeInTheDocument();
  });

  it("ユーザー情報の取得に失敗した場合はエラーを表示する", async () => {
    mockGetMe.mockRejectedValue(new Error("API request failed"));

    renderRequireAdmin();

    expect(
      await screen.findByText("ユーザー権限を確認できませんでした。"),
    ).toBeInTheDocument();

    expect(
      screen.queryByText("権限を確認しています..."),
    ).not.toBeInTheDocument();
  });

  it("権限確認中は管理者専用画面を表示しない", async () => {
    const deferred = createDeferred<AuthMeResponse>();

    mockGetMe.mockReturnValue(deferred.promise);

    renderRequireAdmin();

    expect(
      screen.queryByRole("heading", {
        name: "管理者専用画面",
      }),
    ).not.toBeInTheDocument();

    await act(async () => {
      deferred.resolve(createUser("ADMIN"));
    });

    expect(
      screen.getByRole("heading", {
        name: "管理者専用画面",
      }),
    ).toBeInTheDocument();
  });

  it("ユーザー情報の取得に失敗した場合は管理者専用画面を表示しない", async () => {
    mockGetMe.mockRejectedValue(new Error("API request failed"));

    renderRequireAdmin();

    await screen.findByText("ユーザー権限を確認できませんでした。");

    expect(
      screen.queryByRole("heading", {
        name: "管理者専用画面",
      }),
    ).not.toBeInTheDocument();
  });

  it("ユーザー情報取得処理を1回呼び出す", async () => {
    mockGetMe.mockResolvedValue(createUser("ADMIN"));

    renderRequireAdmin();

    await screen.findByRole("heading", {
      name: "管理者専用画面",
    });

    expect(mockGetMe).toHaveBeenCalledTimes(1);
  });

  it("ホーム画面への遷移時に履歴を置換する", async () => {
    mockGetMe.mockResolvedValue(createUser("CARE_MANAGER"));

    renderRequireAdmin();

    const backButton = await screen.findByRole("button", {
      name: "戻る",
    });

    fireEvent.click(backButton);

    expect(
      await screen.findByRole("heading", {
        name: "前の画面",
      }),
    ).toBeInTheDocument();
  });

  it("アンマウント後にAPI取得が成功しても管理者専用画面を表示しない", async () => {
    const deferred = createDeferred<AuthMeResponse>();

    mockGetMe.mockReturnValue(deferred.promise);

    const { unmount } = renderRequireAdmin();

    expect(screen.getByText("権限を確認しています...")).toBeInTheDocument();

    unmount();

    await act(async () => {
      deferred.resolve(createUser("ADMIN"));
    });

    expect(
      screen.queryByRole("heading", {
        name: "管理者専用画面",
      }),
    ).not.toBeInTheDocument();
  });

  it("アンマウント後にAPI取得が失敗してもエラー画面を表示しない", async () => {
    const deferred = createDeferred<AuthMeResponse>();

    mockGetMe.mockReturnValue(deferred.promise);

    const { unmount } = renderRequireAdmin();

    expect(screen.getByText("権限を確認しています...")).toBeInTheDocument();

    unmount();

    await act(async () => {
      deferred.reject(new Error("API request failed"));
    });

    expect(
      screen.queryByText("ユーザー権限を確認できませんでした。"),
    ).not.toBeInTheDocument();
  });
});
