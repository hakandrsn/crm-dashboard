"use client";

import { useCallback, useContext } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import Cookies from "js-cookie";
import { AuthContext } from "../components/auth-provider";
import { can as canCheck, Action, Subject } from "../lib/ability";

/**
 * Central auth hook for user state, abilities, and logout.
 *
 * Usage:
 * ```tsx
 * const { user, can, logout, isLoading } = useAuth();
 * if (can('create', 'Invoice')) { ... }
 * ```
 */
export function useAuth() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, abilities, isLoading } = useContext(AuthContext);

  const logout = useCallback(() => {
    Cookies.remove("accessToken");
    Cookies.remove("refreshToken");
    queryClient.clear();
    router.push("/login");
    router.refresh();
  }, [router, queryClient]);

  const can = useCallback(
    (action: Action, subject: Subject) => canCheck(abilities, action, subject),
    [abilities],
  );

  return { user, can, logout, isLoading, abilities };
}
