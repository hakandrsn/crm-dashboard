"use client";

import { useState, useCallback, useMemo } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  PermissionRuleResponseDtoSubject,
  PermissionRuleResponseDtoAction,
  PermissionRuleResponseDto,
  AssignPermissionDto,
} from "@/api/generated.schemas";
import { AbilityRule } from "@/features/auth/lib/ability";
import { RiSaveLine, RiArrowGoBackLine } from "@remixicon/react";

// ─── Constants ────────────────────────────────────────────────────────
const SUBJECTS = Object.values(PermissionRuleResponseDtoSubject).filter(
  (s) => s !== "all",
) as string[];

const ACTIONS = Object.values(PermissionRuleResponseDtoAction).filter(
  (a) => a !== "manage",
) as string[];

const SUBJECT_LABELS: Record<string, string> = {
  User: "Kullanıcı",
  Company: "Şirket",
  Contact: "İletişim",
  Invoice: "Fatura",
  Task: "Görev",
  Report: "Rapor",
  Notification: "Bildirim",
  Dashboard: "Dashboard",
  File: "Dosya",
};

const ACTION_LABELS: Record<string, string> = {
  create: "Oluştur",
  read: "Oku",
  update: "Güncelle",
  delete: "Sil",
};

// ─── Helpers ──────────────────────────────────────────────────────────
function isRoleDefault(
  roleDefaults: AbilityRule[],
  action: string,
  subject: string,
): boolean {
  return roleDefaults.some((r) => {
    const actionMatch = r.action === "manage" || r.action === action;
    const subjectMatch = r.subject === "all" || r.subject === subject;
    return actionMatch && subjectMatch;
  });
}

/** Key for local override map */
function overrideKey(subject: string, action: string): string {
  return `${subject}:${action}`;
}

// ─── Component ────────────────────────────────────────────────────────
interface PermissionMatrixProps {
  userId: string;
  roleDefaults: AbilityRule[];
  overrides: PermissionRuleResponseDto[];
  isLoading: boolean;
  isSaving: boolean;
  onSave: (changes: AssignPermissionDto[]) => void;
}

export function PermissionMatrix({
  roleDefaults,
  overrides,
  isLoading,
  isSaving,
  onSave,
}: PermissionMatrixProps) {
  // Local draft state: maps "Subject:Action" → granted boolean
  // null = no local change (use server state)
  // Parent uses `key` prop to remount and reset this state on user change
  const [localChanges, setLocalChanges] = useState<Map<string, boolean | null>>(
    new Map(),
  );

  // Build the server override map for fast lookup
  const serverOverrides = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const o of overrides) {
      map.set(overrideKey(o.subject, o.action), o.granted);
    }
    return map;
  }, [overrides]);

  /** Get the effective state of a cell (considering local changes) */
  const getCellState = useCallback(
    (subject: string, action: string) => {
      const key = overrideKey(subject, action);
      const isDefault = isRoleDefault(roleDefaults, action, subject);
      const serverOverride = serverOverrides.get(key);
      const localChange = localChanges.get(key);

      // Determine the current checked state
      let checked: boolean;
      let source: "role" | "override-grant" | "override-deny" | "none";
      let isDirty = false;

      if (localChange !== undefined && localChange !== null) {
        // Local change exists
        checked = localChange;
        isDirty = true;
        if (checked) {
          source = isDefault ? "role" : "override-grant";
        } else {
          source = isDefault ? "override-deny" : "none";
        }
      } else if (localChange === null) {
        // Explicitly reverted to no-override (remove override)
        checked = isDefault;
        isDirty = serverOverride !== undefined; // dirty if server had an override
        source = isDefault ? "role" : "none";
      } else {
        // No local change — use server state
        if (serverOverride !== undefined) {
          checked = serverOverride;
          source = serverOverride ? "override-grant" : "override-deny";
        } else {
          checked = isDefault;
          source = isDefault ? "role" : "none";
        }
      }

      return { checked, source, isDirty };
    },
    [roleDefaults, serverOverrides, localChanges],
  );

  /** Toggle a cell locally (no API call) */
  function handleToggle(subject: string, action: string) {
    const key = overrideKey(subject, action);
    const { checked } = getCellState(subject, action);

    setLocalChanges((prev) => {
      const next = new Map(prev);
      const isDefault = isRoleDefault(roleDefaults, action, subject);
      const serverOverride = serverOverrides.get(key);
      const newValue = !checked;

      // Check if new value matches no-override state (can we remove it?)
      if (newValue === isDefault && serverOverride === undefined) {
        // Back to original — remove local change
        next.delete(key);
      } else if (newValue === isDefault && serverOverride !== undefined) {
        // Want to revert to default but server has override → mark as "remove"
        next.set(key, null);
      } else {
        next.set(key, newValue);
      }

      return next;
    });
  }

  /** Check if there are any unsaved changes */
  const hasChanges = localChanges.size > 0;

  /** Count of changes */
  const changeCount = localChanges.size;

  /** Discard all local changes */
  function handleDiscard() {
    setLocalChanges(new Map());
  }

  /** Collect changes and call onSave */
  function handleSave() {
    const changes: AssignPermissionDto[] = [];

    for (const [key, value] of localChanges.entries()) {
      const [subject, action] = key.split(":");
      if (value === null) {
        // Need to remove override — we handle this by setting granted to the role default
        // The parent will handle remove vs assign logic
        const isDefault = isRoleDefault(roleDefaults, action, subject);
        changes.push({
          subject: subject as PermissionRuleResponseDtoSubject,
          action: action as PermissionRuleResponseDtoAction,
          granted: isDefault,
        });
      } else {
        changes.push({
          subject: subject as PermissionRuleResponseDtoSubject,
          action: action as PermissionRuleResponseDtoAction,
          granted: value,
        });
      }
    }

    onSave(changes);
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-4">
        {/* Matrix Table */}
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-[180px] font-semibold">Modül</TableHead>
                {ACTIONS.map((action) => (
                  <TableHead
                    key={action}
                    className="text-center font-semibold w-[100px]"
                  >
                    {ACTION_LABELS[action] ?? action}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {SUBJECTS.map((subject) => (
                <TableRow
                  key={subject}
                  className="hover:bg-muted/30 transition-colors"
                >
                  <TableCell className="font-medium">
                    {SUBJECT_LABELS[subject] ?? subject}
                  </TableCell>
                  {ACTIONS.map((action) => {
                    const { checked, source, isDirty } = getCellState(
                      subject,
                      action,
                    );
                    return (
                      <TableCell key={action} className="text-center">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div
                              className={`flex items-center justify-center gap-1.5 ${isDirty ? "ring-2 ring-yellow-300 rounded-md px-1 py-0.5" : ""}`}
                            >
                              <Checkbox
                                checked={checked}
                                disabled={isSaving}
                                onCheckedChange={() =>
                                  handleToggle(subject, action)
                                }
                                className={
                                  source === "role"
                                    ? "border-blue-400 data-[state=checked]:bg-blue-500 data-[state=checked]:border-blue-500"
                                    : source === "override-grant"
                                      ? "border-green-400 data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
                                      : source === "override-deny"
                                        ? "border-red-400"
                                        : ""
                                }
                              />
                              {source === "role" && !isDirty && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] px-1 py-0 text-blue-500 border-blue-200"
                                >
                                  Rol
                                </Badge>
                              )}
                              {source === "override-grant" && !isDirty && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] px-1 py-0 text-green-500 border-green-200"
                                >
                                  +
                                </Badge>
                              )}
                              {source === "override-deny" && !isDirty && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] px-1 py-0 text-red-500 border-red-200"
                                >
                                  −
                                </Badge>
                              )}
                              {isDirty && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] px-1 py-0 text-yellow-600 border-yellow-300 bg-yellow-50"
                                >
                                  ●
                                </Badge>
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            {isDirty
                              ? "Kaydedilmemiş değişiklik"
                              : source === "role"
                                ? "Rol varsayılanı"
                                : source === "override-grant"
                                  ? "Override ile eklenmiş"
                                  : source === "override-deny"
                                    ? "Override ile engellenmiş"
                                    : "Yetki yok"}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Action Bar */}
        {hasChanges && (
          <div className="flex items-center justify-between rounded-lg border border-yellow-200 bg-yellow-50 p-3">
            <p className="text-sm text-yellow-700">
              <strong>{changeCount}</strong> değişiklik kaydedilmeyi bekliyor
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDiscard}
                disabled={isSaving}
              >
                <RiArrowGoBackLine className="size-4 mr-1.5" />
                Vazgeç
              </Button>
              <Button size="sm" onClick={handleSave} disabled={isSaving}>
                <RiSaveLine className="size-4 mr-1.5" />
                {isSaving ? "Kaydediliyor..." : "Kaydet"}
              </Button>
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <div className="size-3 rounded-sm bg-blue-500" />
            <span>Rol varsayılanı</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="size-3 rounded-sm bg-green-500" />
            <span>Override ile eklenmiş</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="size-3 rounded-sm border border-red-400" />
            <span>Override ile engellenmiş</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="size-3 rounded-sm bg-yellow-300" />
            <span>Kaydedilmemiş değişiklik</span>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
