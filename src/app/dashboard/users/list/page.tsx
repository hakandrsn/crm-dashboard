"use client";

import { useUserControllerFindAll } from "@/api/generated";
import { UserResponseDto } from "@/api/generated.schemas";
import { columns } from "./columns";
import { DataTable } from "./data-table";
import { useState } from "react";
import { Can } from "@/features/auth/components/can";
import { CreateUserDialog } from "./create-user-dialog";

export default function UsersPage() {
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  const { data, isLoading, isError } = useUserControllerFindAll({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
  });

  // Handle different response structures (wrapped vs unwrapped)
  const responseData = data as unknown as
    | UserResponseDto[]
    | { data: UserResponseDto[]; meta?: { total: number } };

  const users: UserResponseDto[] = Array.isArray(responseData)
    ? responseData
    : responseData?.data && Array.isArray(responseData.data)
      ? responseData.data
      : [];

  // Extract total count if available
  const total =
    !Array.isArray(responseData) && responseData?.meta?.total
      ? responseData.meta.total
      : 100; // Fallback

  const pageCount = Math.ceil(total / pagination.pageSize);

  return (
    <div className="hidden h-full flex-1 flex-col space-y-8 p-8 md:flex">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Kullanıcılar</h2>
          <p className="text-muted-foreground">
            Ekip üyelerinizi ve hesap yetkilerini buradan yönetin.
          </p>
        </div>
        <Can action="create" subject="User">
          <CreateUserDialog />
        </Can>
      </div>

      {isError ? (
        <div className="p-4 rounded-md bg-red-50 text-red-500">
          Kullanıcılar yüklenirken hata oluştu. Lütfen tekrar deneyin.
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={users}
          isLoading={isLoading}
          pagination={pagination}
          pageCount={pageCount}
          onPaginationChange={setPagination}
        />
      )}
    </div>
  );
}
