import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createPlacementCase } from "../api/create-placement-case";
import type { PlacementCase } from "../types/placement-case";
import { PlacementCaseCreatePage } from "./PlacementCaseCreatePage";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock("react-router-dom", () => ({ useNavigate: () => navigate }));
vi.mock("../api/create-placement-case", () => ({ createPlacementCase: vi.fn() }));

const createMock = vi.mocked(createPlacementCase);
const createdCase: PlacementCase = {
  placementCaseId: "case-1",
  careManagerId: "manager-1",
  caseCode: "NIG-000001",
  status: "SEARCHING",
  desiredMoveInDate: "2026-12-31",
  urgency: null,
  note: null,
  createdAt: "2026-12-09T00:00:00.000Z",
  updatedAt: "2026-12-09T00:00:00.000Z",
};

function dateInput() {
  return screen.getByLabelText(/入居希望日/);
}

function setDate(value: string) {
  fireEvent.change(dateInput(), { target: { value } });
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "案件を作成" }));
}

describe("PlacementCaseCreatePage", () => {
  beforeEach(() => {
    createMock.mockReset();
    createMock.mockResolvedValue(createdCase);
    navigate.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("入居希望日の入力欄が必須である", () => {
    render(<PlacementCaseCreatePage />);
    expect(dateInput()).toBeRequired();
    expect(dateInput()).toHaveAttribute("type", "date");
  });

  it("未入力のまま作成すると必須エラーを表示しAPIを呼ばない", () => {
    render(<PlacementCaseCreatePage />);
    submit();
    expect(screen.getByText("入居希望日は必須です。")).toBeInTheDocument();
    expect(dateInput()).toHaveAttribute("aria-invalid", "true");
    expect(createMock).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("必須エラー後に正常な日付を入力するとエラーが消え登録できる", async () => {
    render(<PlacementCaseCreatePage />);
    submit();
    setDate("2026-12-31");
    expect(screen.queryByText("入居希望日は必須です。")).not.toBeInTheDocument();
    expect(dateInput()).not.toHaveAttribute("aria-invalid", "true");
    submit();
    await waitFor(() => {
      expect(navigate).toHaveBeenCalledWith("/placement-cases/case-1", { replace: true });
    });
    expect(createMock).toHaveBeenCalledTimes(1);
    expect(createMock).toHaveBeenCalledWith({
      desiredMoveInDate: "2026-12-31",
      urgency: undefined,
      note: undefined,
    });
  });

  it.each(["2020-01-01", "2024-02-29"])("正常な過去日・閏日 %s を許容する", async (value) => {
    render(<PlacementCaseCreatePage />);
    setDate(value);
    submit();
    await waitFor(() => expect(navigate).toHaveBeenCalled());
    expect(createMock).toHaveBeenCalledWith({
      desiredMoveInDate: value,
      urgency: undefined,
      note: undefined,
    });
  });

  it("5桁の年を拒否しAPIを呼ばない", () => {
    render(<PlacementCaseCreatePage />);
    setDate("10000-01-01");
    expect(dateInput()).toHaveValue("10000-01-01");
    submit();
    expect(screen.getByText("入居希望日はYYYY-MM-DD形式で入力してください。")).toBeInTheDocument();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("メモの前後空白を除去し既存の送信仕様を維持する", async () => {
    render(<PlacementCaseCreatePage />);
    setDate("2026-12-31");
    fireEvent.change(screen.getByRole("textbox", { name: "メモ" }), {
      target: { value: "  テスト案件  " },
    });
    submit();
    await waitFor(() => expect(navigate).toHaveBeenCalled());
    expect(createMock).toHaveBeenCalledWith({
      desiredMoveInDate: "2026-12-31",
      urgency: undefined,
      note: "テスト案件",
    });
  });

  it("API失敗時は従来のエラーを表示し詳細へ遷移しない", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    createMock.mockRejectedValueOnce(new Error("test failure"));
    render(<PlacementCaseCreatePage />);
    setDate("2026-12-31");
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "施設探し案件の作成に失敗しました。入力内容を確認して再度お試しください。",
    );
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "案件を作成" })).toBeEnabled();
  });
});
