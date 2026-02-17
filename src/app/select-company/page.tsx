"use client";

import Cookies from "js-cookie";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useCompanies } from "@/features/companies/hooks/use-companies";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { RiBuildingLine, RiArrowRightLine } from "@remixicon/react";

export default function SelectCompanyPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { data: companies, isLoading: isCompaniesLoading } = useCompanies(
    user?.role === "super_admin",
  );

  function handleSelect(companyId: string, companyName: string) {
    Cookies.set("companyId", companyId, {
      expires: 7,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });
    toast.success(`${companyName} seçildi`);
    router.push("/dashboard");
    router.refresh();
  }

  if (isCompaniesLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-muted/40 p-4">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Şirket Seçimi</CardTitle>
          <CardDescription>
            Devam etmek için yönetmek istediğiniz şirketi seçin.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2">
          {companies?.map((company) => (
            <Button
              key={company.id}
              variant="outline"
              className="h-auto justify-between px-4 py-3"
              onClick={() => handleSelect(company.id, company.name)}
            >
              <div className="flex items-center gap-3">
                <div className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <RiBuildingLine className="size-4" />
                </div>
                <div className="flex flex-col items-start gap-0.5">
                  <span className="font-medium leading-none">
                    {company.name}
                  </span>
                  {company.taxId && (
                    <span className="text-xs text-muted-foreground">
                      VKN: {company.taxId}
                    </span>
                  )}
                </div>
              </div>
              <RiArrowRightLine className="size-4 text-muted-foreground" />
            </Button>
          ))}
          {companies?.length === 0 && (
            <div className="py-8 text-center text-muted-foreground">
              Yönetilebilecek şirket bulunamadı.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
