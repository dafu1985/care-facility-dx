import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

import { getMe } from "../api/get-me";
import type { AuthMeResponse } from "../types/auth";

interface RequireCareManagerProps {
  children: ReactNode;
}

/**
 * CARE_MANAGER権限を持つユーザーのみ表示する。
 *
 * ログインユーザー情報をAPIから取得し、
 * roleがCARE_MANAGERであることを確認する。
 */
export function RequireCareManager({ children }: RequireCareManagerProps) {
  const [user, setUser] = useState<AuthMeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getMe()
      .then((response) => {
        if (cancelled) return;
        setUser(response);
      })
      .catch(() => {
        if (cancelled) return;
        setHasError(true);
      })
      .finally(() => {
        if (cancelled) return;
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return <p>権限を確認しています...</p>;
  }

  if (hasError) {
    return <p>ユーザー権限を確認できませんでした。</p>;
  }

  if (user?.role !== "CARE_MANAGER") {
    return <Navigate to="/" replace />;
  }

  return children;
}
