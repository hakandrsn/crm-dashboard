"use client";

import { useState, useMemo, useCallback } from "react";
import { useUserControllerFindAll } from "@/api/generated";
import { UserResponseDto, AssignPermissionDto } from "@/api/generated.schemas";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RiShieldLine, RiSearchLine, RiDeleteBinLine } from "@remixicon/react";
import { PermissionMatrix } from "./permission-matrix";
import {
  useGetPermissions,
  useClearPermissions,
  useBulkSavePermissions,
  useUpdateUserRole,
} from "../hooks/use-permissions";
import { AbilityRule, Role } from "@/features/auth/lib/ability";

// ─── Role Default Map (mirrored from ability.ts) ──────────────────────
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

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Süper Admin",
  admin: "Admin",
  manager: "Yönetici",
  user: "Kullanıcı",
  personal: "Personel",
};

const ROLE_COLORS: Record<string, string> = {
  super_admin: "bg-red-100 text-red-700 border-red-200",
  admin: "bg-orange-100 text-orange-700 border-orange-200",
  manager: "bg-blue-100 text-blue-700 border-blue-200",
  user: "bg-green-100 text-green-700 border-green-200",
  personal: "bg-gray-100 text-gray-700 border-gray-200",
};

export function PermissionManagementView() {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch all users
  const { data: usersResponse, isLoading: usersLoading } =
    useUserControllerFindAll({ limit: 100 });

  // Unwrap backend response
  const users = useMemo(() => {
    if (!usersResponse) return [];
    const wrapped = usersResponse as unknown as {
      data: UserResponseDto[];
      meta?: { total: number };
    };
    const list =
      wrapped.data ?? (usersResponse as unknown as UserResponseDto[]);
    return Array.isArray(list) ? list : [];
  }, [usersResponse]);

  // Filter users by search
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const q = searchQuery.toLowerCase();
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.firstName.toLowerCase().includes(q) ||
        u.lastName.toLowerCase().includes(q),
    );
  }, [users, searchQuery]);

  const selectedUser = users.find((u) => u.id === selectedUserId) ?? null;

  // Fetch permissions for selected user
  const { data: permissionsData, isLoading: permissionsLoading } =
    useGetPermissions(selectedUserId);

  const overrides = permissionsData ?? [];
  const roleDefaults = selectedUser
    ? (ROLE_DEFAULTS[selectedUser.role as Role] ?? [])
    : [];

  const clearMutation = useClearPermissions(selectedUserId ?? "");
  const updateRoleMutation = useUpdateUserRole();
  const bulkSaveMutation = useBulkSavePermissions(selectedUserId ?? "");

  const handleRoleChange = async (newRole: string) => {
    if (!selectedUserId || !selectedUser) return;

    try {
      // 1. Update Role
      await updateRoleMutation.mutateAsync({
        userId: selectedUserId,
        role: newRole,
      });

      // 2. Auto-Reset Permissions (Force defaults)
      await clearMutation.mutateAsync();

      // Toast handled in hooks but we can add a specific one for the flow if needed
    } catch (error) {
      console.error("Role update failed", error);
    }
  };

  const handleSave = useCallback(
    (changes: AssignPermissionDto[]) => {
      if (!selectedUserId || changes.length === 0) return;
      bulkSaveMutation.mutate({ permissions: changes });
    },
    [selectedUserId, bulkSaveMutation],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <RiShieldLine className="size-6" />
          Yetkilendirme
        </h2>
        <p className="text-muted-foreground mt-1">
          Kullanıcı bazlı modül yetkilerini yönetin. Rol varsayılanlarını
          geçersiz kılabilirsiniz.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        {/* User List Panel */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Kullanıcılar</CardTitle>
            <CardDescription>Yetki düzenlemek için seçin</CardDescription>
            <div className="relative mt-2">
              <RiSearchLine className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input
                placeholder="İsim veya email ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[500px] overflow-y-auto">
              {usersLoading ? (
                <div className="space-y-2 p-4">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full" />
                  ))}
                </div>
              ) : filteredUsers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Kullanıcı bulunamadı
                </p>
              ) : (
                <div className="divide-y">
                  {filteredUsers.map((user) => (
                    <button
                      key={user.id}
                      onClick={() => setSelectedUserId(user.id)}
                      className={`w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors flex items-center justify-between gap-2 ${
                        selectedUserId === user.id
                          ? "bg-muted border-l-2 border-l-primary"
                          : ""
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {user.email}
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`shrink-0 text-[10px] ${ROLE_COLORS[user.role] ?? ""}`}
                      >
                        {ROLE_LABELS[user.role] ?? user.role}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Permission Matrix Panel */}
        <Card>
          <CardHeader className="pb-3">
            {selectedUser ? (
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">
                    {selectedUser.firstName} {selectedUser.lastName}
                  </CardTitle>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-muted-foreground">
                      {selectedUser.email}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">•</span>
                      <Select
                        value={selectedUser.role}
                        onValueChange={handleRoleChange}
                        disabled={updateRoleMutation.isPending}
                      >
                        <SelectTrigger className="h-7 w-[130px] text-xs">
                          <div className="flex items-center gap-1.5">
                            <div
                              className={`size-2 rounded-full ${ROLE_COLORS[selectedUser.role]?.split(" ")[0] || "bg-gray-200"}`}
                            />
                            <SelectValue />
                          </div>
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(ROLE_LABELS)
                            .filter(([roleKey]) => roleKey !== "super_admin")
                            .map(([roleKey, label]) => (
                              <SelectItem
                                key={roleKey}
                                value={roleKey}
                                className="text-xs"
                              >
                                <div className="flex items-center gap-2">
                                  <div
                                    className={`size-2 rounded-full ${ROLE_COLORS[roleKey]?.split(" ")[0] || "bg-gray-200"}`}
                                  />
                                  {label}
                                </div>
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      disabled={overrides.length === 0}
                    >
                      <RiDeleteBinLine className="size-4 mr-1.5" />
                      Tüm Override Temizle
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Tüm yetki override&apos;ları temizlensin mi?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Bu işlem{" "}
                        <strong>
                          {selectedUser.firstName} {selectedUser.lastName}
                        </strong>{" "}
                        kullanıcısının tüm özel yetkilerini kaldıracak.
                        Kullanıcı yalnızca rol varsayılan yetkilerine sahip
                        olacak.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>İptal</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => clearMutation.mutate()}
                        className="bg-red-500 hover:bg-red-600"
                      >
                        Temizle
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ) : (
              <div>
                <CardTitle className="text-base">Yetki Matrisi</CardTitle>
                <CardDescription>
                  Sol panelden bir kullanıcı seçin
                </CardDescription>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {selectedUser ? (
              <PermissionMatrix
                key={`${selectedUser.id}-${overrides.length}`}
                userId={selectedUser.id}
                roleDefaults={roleDefaults}
                overrides={overrides}
                isLoading={permissionsLoading}
                isSaving={bulkSaveMutation.isPending}
                onSave={handleSave}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                <RiShieldLine className="size-12 mb-3 opacity-30" />
                <p className="text-sm">
                  Yetki düzenlemek için sol panelden bir kullanıcı seçin
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
