import { AXIOS_INSTANCE } from "@/api/axios-instance";
import {
  PermissionRuleResponseDto,
  AssignPermissionDto,
  BulkAssignPermissionsDto,
} from "@/api/generated.schemas";

// ─── Backend Response Wrapper ─────────────────────────────────────────
interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

// ─── Permission API Service ───────────────────────────────────────────

/** GET /api/permissions/:userId */
export async function getPermissions(
  userId: string,
): Promise<PermissionRuleResponseDto[]> {
  const { data } = await AXIOS_INSTANCE.get<
    ApiResponse<PermissionRuleResponseDto[]>
  >(`/api/permissions/${userId}`);
  return data.data ?? (data as unknown as PermissionRuleResponseDto[]);
}

/** POST /api/permissions/:userId — assign single permission */
export async function assignPermission(
  userId: string,
  dto: AssignPermissionDto,
): Promise<PermissionRuleResponseDto[]> {
  const { data } = await AXIOS_INSTANCE.post<
    ApiResponse<PermissionRuleResponseDto[]>
  >(`/api/permissions/${userId}`, dto);
  return data.data ?? (data as unknown as PermissionRuleResponseDto[]);
}

/** POST /api/permissions/:userId/bulk — assign multiple permissions */
export async function bulkAssignPermissions(
  userId: string,
  dto: BulkAssignPermissionsDto,
): Promise<PermissionRuleResponseDto[]> {
  const { data } = await AXIOS_INSTANCE.post<
    ApiResponse<PermissionRuleResponseDto[]>
  >(`/api/permissions/${userId}/bulk`, dto);
  return data.data ?? (data as unknown as PermissionRuleResponseDto[]);
}

/** PATCH /api/users/:userId/role */
export async function updateUserRole(userId: string, role: string) {
  await AXIOS_INSTANCE.patch(`/api/users/${userId}/role`, { role });
}

/** DELETE /api/permissions/:userId/:subject/:action — remove specific */
export async function removePermission(
  userId: string,
  subject: string,
  action: string,
): Promise<PermissionRuleResponseDto[]> {
  const { data } = await AXIOS_INSTANCE.delete<
    ApiResponse<PermissionRuleResponseDto[]>
  >(`/api/permissions/${userId}/${subject}/${action}`);
  return data.data ?? (data as unknown as PermissionRuleResponseDto[]);
}

/** DELETE /api/permissions/:userId — clear all */
export async function clearPermissions(userId: string): Promise<void> {
  await AXIOS_INSTANCE.delete(`/api/permissions/${userId}`);
}
