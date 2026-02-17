"use client";

import { useContext } from "react";
import { AuthContext } from "../components/auth-provider";
import { can as canCheck, Action, Subject } from "../lib/ability";

/**
 * Declarative permission gate component.
 *
 * Usage:
 * ```tsx
 * <Can action="create" subject="User">
 *   <Button>Add User</Button>
 * </Can>
 *
 * <Can action="delete" subject="Invoice" fallback={<span>No permission</span>}>
 *   <Button variant="destructive">Delete Invoice</Button>
 * </Can>
 * ```
 */
export function Can({
  action,
  subject,
  children,
  fallback = null,
}: {
  action: Action;
  subject: Subject;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { abilities } = useContext(AuthContext);

  if (canCheck(abilities, action, subject)) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}
