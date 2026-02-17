import {
  UserResponseDtoRole,
  PermissionRuleResponseDtoSubject,
  PermissionRuleResponseDtoAction,
} from "@/api/generated.schemas";

// ─── Types ────────────────────────────────────────────────────────────
export type Subject =
  (typeof PermissionRuleResponseDtoSubject)[keyof typeof PermissionRuleResponseDtoSubject];
export type Action =
  (typeof PermissionRuleResponseDtoAction)[keyof typeof PermissionRuleResponseDtoAction];
export type Role =
  (typeof UserResponseDtoRole)[keyof typeof UserResponseDtoRole];

export interface AbilityRule {
  action: Action;
  subject: Subject;
}

/** Permission override from backend (user.permissions) */
export interface PermissionOverride {
  subject: Subject;
  action: Action;
  granted: boolean;
}

/** The resolved ability set for the current user */
export interface Abilities {
  rules: AbilityRule[];
}

// ─── Role Default Abilities (synced with backend docs) ───────────────
const ROLE_DEFAULTS: Record<Role, AbilityRule[]> = {
  super_admin: [{ action: "manage", subject: "all" }],
  admin: [{ action: "manage", subject: "all" }],
  manager: [
    { action: "read", subject: "all" },
    { action: "create", subject: "User" },
    { action: "update", subject: "User" },
  ],
  user: [
    { action: "read", subject: "User" },
    { action: "update", subject: "User" },
  ],
  personal: [{ action: "read", subject: "User" }],
};

// ─── Build Abilities ─────────────────────────────────────────────────
/**
 * Merges role defaults with user-specific permission overrides.
 * - `granted: true` → adds ability not in role defaults
 * - `granted: false` → removes ability from role defaults
 */
export function buildAbilities(
  role: Role,
  permissions?: PermissionOverride[] | null,
): Abilities {
  // Start with role defaults
  const rules = [...(ROLE_DEFAULTS[role] ?? [])];

  if (!permissions || permissions.length === 0) {
    return { rules };
  }

  for (const override of permissions) {
    if (override.granted) {
      // Add ability if not already present
      const exists = rules.some(
        (r) => r.action === override.action && r.subject === override.subject,
      );
      if (!exists) {
        rules.push({ action: override.action, subject: override.subject });
      }
    } else {
      // Remove ability (explicit deny)
      const index = rules.findIndex(
        (r) => r.action === override.action && r.subject === override.subject,
      );
      if (index !== -1) {
        rules.splice(index, 1);
      }
    }
  }

  return { rules };
}

// ─── Can (Pure Function) ─────────────────────────────────────────────
/**
 * Checks if the given abilities allow the specified action on the subject.
 *
 * Wildcard logic:
 * - `manage` action covers all actions (create, read, update, delete)
 * - `all` subject covers all subjects
 */
export function can(
  abilities: Abilities,
  action: Action,
  subject: Subject,
): boolean {
  return abilities.rules.some((rule) => {
    const actionMatch = rule.action === "manage" || rule.action === action;
    const subjectMatch = rule.subject === "all" || rule.subject === subject;
    return actionMatch && subjectMatch;
  });
}

/** Empty abilities (no permissions) */
export const EMPTY_ABILITIES: Abilities = { rules: [] };
