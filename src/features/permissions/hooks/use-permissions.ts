import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getPermissions,
  assignPermission,
  bulkAssignPermissions,
  updateUserRole,
  removePermission,
  clearPermissions,
} from "../services/permission-service";
import {
  AssignPermissionDto,
  BulkAssignPermissionsDto,
} from "@/api/generated.schemas";
import { getUserControllerFindAllQueryKey } from "@/api/generated";

// ─── Query Keys ───────────────────────────────────────────────────────
export const permissionKeys = {
  all: ["permissions"] as const,
  byUser: (userId: string) => ["permissions", userId] as const,
};

// ─── Queries ──────────────────────────────────────────────────────────

export function useGetPermissions(userId: string | null) {
  return useQuery({
    queryKey: permissionKeys.byUser(userId ?? ""),
    queryFn: () => getPermissions(userId!),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}

// ─── Mutations ────────────────────────────────────────────────────────

export function useAssignPermission(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: AssignPermissionDto) => assignPermission(userId, dto),
    onSuccess: (data) => {
      queryClient.setQueryData(permissionKeys.byUser(userId), data);
      toast.success("Yetki güncellendi");
    },
    onError: () => {
      toast.error("Yetki güncellenirken hata oluştu");
    },
  });
}

export function useRemovePermission(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ subject, action }: { subject: string; action: string }) =>
      removePermission(userId, subject, action),
    onSuccess: (data) => {
      queryClient.setQueryData(permissionKeys.byUser(userId), data);
      toast.success("Yetki kaldırıldı");
    },
    onError: () => {
      toast.error("Yetki kaldırılırken hata oluştu");
    },
  });
}

export function useClearPermissions(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => clearPermissions(userId),
    onSuccess: () => {
      queryClient.setQueryData(permissionKeys.byUser(userId), []);
      toast.success("Tüm yetkiler temizlendi");
    },
    onError: () => {
      toast.error("Yetkiler temizlenirken hata oluştu");
    },
  });
}

export function useBulkSavePermissions(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: BulkAssignPermissionsDto) =>
      bulkAssignPermissions(userId, dto),
    onSuccess: (data) => {
      queryClient.setQueryData(permissionKeys.byUser(userId), data);
      toast.success("Yetkiler başarıyla kaydedildi");
    },
    onError: () => {
      toast.error("Yetkiler kaydedilirken hata oluştu");
    },
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      updateUserRole(userId, role),
    onSuccess: (_, { userId }) => {
      // Invalidate user list to show new role
      queryClient.invalidateQueries({
        queryKey: getUserControllerFindAllQueryKey(),
      });
      // Invalidate permissions to show new defaults
      queryClient.invalidateQueries({
        queryKey: permissionKeys.byUser(userId),
      });
      toast.success("Kullanıcı rolü güncellendi");
    },
    onError: () => {
      toast.error("Rol güncellenirken hata oluştu");
    },
  });
}
