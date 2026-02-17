"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  useCompany,
  useUpdateCompany,
} from "@/features/companies/hooks/use-companies";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RiBuildingLine, RiSaveLine, RiLoader4Line } from "@remixicon/react";
import Cookies from "js-cookie";

const companySchema = z.object({
  name: z.string().min(2, "Şirket adı en az 2 karakter olmalıdır"),
  taxId: z.string().optional(),
  website: z
    .string()
    .url("Geçerli bir URL giriniz")
    .optional()
    .or(z.literal("")),
  phone: z.string().optional(),
  email: z
    .string()
    .email("Geçerli bir email adresi giriniz")
    .optional()
    .or(z.literal("")),
  address: z.string().optional(),
});

type CompanyFormValues = z.infer<typeof companySchema>;

export default function CompanySettingsPage() {
  const { user } = useAuth();
  // We prioritize the cookie companyId if set (for Super Admin switching),
  // otherwise fallback to user.companyId
  const companyId =
    Cookies.get("companyId") ||
    (typeof user?.companyId === "string"
      ? user?.companyId
      : (user?.companyId as unknown as { id: string })?.id);

  const { data: company, isLoading } = useCompany(companyId);
  const updateMutation = useUpdateCompany();

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: "",
      taxId: "",
      website: "",
      phone: "",
      email: "",
      address: "",
    },
  });

  useEffect(() => {
    if (company) {
      form.reset({
        name: company.name || "",
        taxId: company.taxId || "",
        website: company.website || "",
        // The following fields might not exist on the type depending on backend,
        // but we'll include them in the form for future-proofing or if the manual type is updated.
        // If type error occurs, we can cast or update the type.
        phone: company.phone || "",
        email: company.email || "",
        address: company.address || "",
      });
    }
  }, [company, form]);

  function onSubmit(data: CompanyFormValues) {
    if (!companyId) return;

    updateMutation.mutate(
      { id: companyId, data },
      {
        onSuccess: () => {
          toast.success("Şirket bilgileri güncellendi");
        },
        onError: () => {
          toast.error("Güncelleme sırasında bir hata oluştu");
        },
      },
    );
  }

  if (isLoading) {
    return (
      <div className="p-8 space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32 mb-2" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="flex h-full flex-1 flex-col items-center justify-center p-8">
        <div className="text-center">
          <RiBuildingLine className="mx-auto size-12 text-muted-foreground opacity-50" />
          <h2 className="mt-4 text-lg font-semibold">Şirket Bulunamadı</h2>
          <p className="max-w-sm mt-2 text-sm text-muted-foreground">
            Yönettiğiniz bir şirket bulunamadı veya yetkiniz yok.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-8 p-8 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Şirket Ayarları</h2>
        <p className="text-muted-foreground">
          Şirketinizin genel bilgilerini ve iletişim detaylarını buradan
          yönetebilirsiniz.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Genel Bilgiler</CardTitle>
          <CardDescription>Şirket adı ve vergi bilgileri.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Şirket Adı</FormLabel>
                      <FormControl>
                        <Input placeholder="Acme Inc." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="taxId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vergi Kimlik No (VKN)</FormLabel>
                      <FormControl>
                        <Input placeholder="1234567890" {...field} />
                      </FormControl>
                      <FormDescription>
                        Fatura işlemleri için gereklidir.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Web Sitesi</FormLabel>
                      <FormControl>
                        <Input placeholder="https://..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kurumsal Email</FormLabel>
                      <FormControl>
                        <Input placeholder="info@acme.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefon</FormLabel>
                      <FormControl>
                        <Input placeholder="+90 555 ..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Adres</FormLabel>
                    <FormControl>
                      <Input placeholder="Tam adres..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end">
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending && (
                    <RiLoader4Line className="mr-2 size-4 animate-spin" />
                  )}
                  <RiSaveLine className="mr-2 size-4" />
                  Değişiklikleri Kaydet
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
