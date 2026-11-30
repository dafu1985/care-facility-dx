import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { RequireAuth } from "./RequireAuth";
import { getAccessToken } from "../utils/token-storage";

vi.mock("../utils/token-storage", () => ({
  getAccessToken: vi.fn(),
}));

const mockGetAccessToken = vi.mocked(getAccessToken);

/**
 * ブラウザの戻る操作を再現するテスト用コンポーネント。
 */
function LoginTestPage() {
  const navigate = useNavigate();

  return (
    <>
      <h1>ログイン画面</h1>

      <button onClick={() => navigate(-1)}>戻る</button>
    </>
  );
}

/**
 * 認証ガードのコンポーネントテスト。
 */
describe("RequireAuth", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  /**
   * テスト用の共通レンダリング処理。
   */
  function renderRequireAuth() {
    return render(
      <MemoryRouter
        initialEntries={["/previous", "/protected"]}
        initialIndex={1}
      >
        <Routes>
          <Route path="/previous" element={<h1>前の画面</h1>} />

          <Route path="/login" element={<LoginTestPage />} />

          <Route
            path="/protected"
            element={
              <RequireAuth>
                <h1>認証済みユーザー専用画面</h1>
              </RequireAuth>
            }
          />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("トークンが存在する場合は子要素を表示する", () => {
    mockGetAccessToken.mockReturnValue("test-access-token");

    renderRequireAuth();

    expect(
      screen.getByRole("heading", {
        name: "認証済みユーザー専用画面",
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: "ログイン画面",
      }),
    ).not.toBeInTheDocument();
  });

  it("トークンがnullの場合はログイン画面へ遷移する", async () => {
    mockGetAccessToken.mockReturnValue(null);

    renderRequireAuth();

    expect(
      await screen.findByRole("heading", {
        name: "ログイン画面",
      }),
    ).toBeInTheDocument();
  });

  it("トークンが空文字の場合はログイン画面へ遷移する", async () => {
    mockGetAccessToken.mockReturnValue("");

    renderRequireAuth();

    expect(
      await screen.findByRole("heading", {
        name: "ログイン画面",
      }),
    ).toBeInTheDocument();
  });

  it("未認証の場合は保護対象の子要素を表示しない", async () => {
    mockGetAccessToken.mockReturnValue(null);

    renderRequireAuth();

    await screen.findByRole("heading", {
      name: "ログイン画面",
    });

    expect(
      screen.queryByRole("heading", {
        name: "認証済みユーザー専用画面",
      }),
    ).not.toBeInTheDocument();
  });

  it("トークン取得処理を呼び出す", () => {
    mockGetAccessToken.mockReturnValue("test-access-token");

    renderRequireAuth();

    expect(mockGetAccessToken).toHaveBeenCalled();
  });

  it("ログイン画面への遷移時に履歴を置換する", async () => {
    mockGetAccessToken.mockReturnValue(null);

    renderRequireAuth();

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
});
