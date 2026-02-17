import { AXIOS_INSTANCE } from "@/api/axios-instance";

// ─── Types (Manual since not in generated schema) ─────────────────────
export interface Company {
  id: string;
  name: string;
  taxId?: string;
  website?: string;
  phone?: string;
  email?: string;
  address?: string;
  status: "active" | "inactive";
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

// ─── Company API Service ──────────────────────────────────────────────

/** GET /api/companies — list all companies (for super_admin) */
export async function getCompanies(): Promise<Company[]> {
  const { data } =
    await AXIOS_INSTANCE.get<ApiResponse<Company[]>>("/api/companies");
  return data.data;
}

/** GET /api/companies/:id */
export async function getCompany(id: string): Promise<Company> {
  const { data } = await AXIOS_INSTANCE.get<ApiResponse<Company>>(
    `/api/companies/${id}`,
  );
  return data.data;
}

/** PATCH /api/companies/:id */
export async function updateCompany(
  id: string,
  data: Partial<Company>,
): Promise<Company> {
  const { data: response } = await AXIOS_INSTANCE.patch<ApiResponse<Company>>(
    `/api/companies/${id}`,
    data,
  );
  return response.data;
}
