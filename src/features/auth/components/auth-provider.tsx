"use client";

import { createContext, useMemo } from "react";
import Cookies from "js-cookie";
import { useAuthControllerGetMe } from "@/api/generated";
import { UserResponseDto } from "@/api/generated.schemas";
import {
  Abilities,
  buildAbilities,
  EMPTY_ABILITIES,
  PermissionOverride,
  Role,
} from "../lib/ability";

// ─── Context ──────────────────────────────────────────────────────────
export interface AuthContextValue {
  /** Current authenticated user (null if loading or unauthenticated) */
  user: UserResponseDto | null;
  /** Resolved ability set for the current user */
  abilities: Abilities;
  /** Whether the user data is still loading */
  isLoading: boolean;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  abilities: EMPTY_ABILITIES,
  isLoading: true,
});

// ─── Provider ─────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const hasToken =
    typeof window !== "undefined" && !!Cookies.get("accessToken");

  const { data: response, isLoading } = useAuthControllerGetMe({
    query: {
      enabled: hasToken,
      staleTime: 10 * 60 * 1000, // User data fresh for 10 minutes
      retry: false,
    },
  });

  // Unwrap backend response wrapper: { success, data: UserResponseDto, timestamp }
  const user = useMemo(() => {
    if (!response) return null;
    const wrapped = response as unknown as {
      success: boolean;
      data: UserResponseDto;
    };
    return wrapped.data ?? (response as unknown as UserResponseDto);
  }, [response]);

  // Build abilities from user role + permission overrides
  const abilities = useMemo(() => {
    if (!user) return EMPTY_ABILITIES;
    return buildAbilities(
      user.role as Role,
      user.permissions as PermissionOverride[] | null,
    );
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      abilities,
      isLoading: hasToken && isLoading,
    }),
    [user, abilities, hasToken, isLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
