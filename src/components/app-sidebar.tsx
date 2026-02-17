"use client";

import * as React from "react";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "./ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from "./ui/sidebar";
import { RiGalleryLine, RiAddLine, RiSubtractLine } from "@remixicon/react";
import { SearchForm } from "./search-form";
import { useAuth } from "@/features/auth/hooks/use-auth";

interface NavItem {
  title: string;
  url: string;
  isActive?: boolean;
}

interface NavGroup {
  title: string;
  url: string;
  items: NavItem[];
  /** If set, only visible when can(action, subject) is true */
  requiredAbility?: { action: string; subject: string };
}

import { useCompany } from "@/features/companies/hooks/use-companies";
import Cookies from "js-cookie";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { can } = useAuth();
  const [companyId, setCompanyId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const id = Cookies.get("companyId");
    if (id) setCompanyId(id);
  }, []);

  const { data: company } = useCompany(companyId || "");

  const navMain: NavGroup[] = React.useMemo(
    () => [
      {
        title: "Dashboard",
        url: "/dashboard",
        items: [
          {
            title: "Dashboard",
            url: "/dashboard",
          },
        ],
      },
      {
        title: "Personeller",
        url: "/dashboard/users",
        items: [
          {
            title: "Kullanıcılar",
            url: "/dashboard/users/list",
          },
        ],
      },
      {
        title: "Yetkilendirme",
        url: "/dashboard/permissions",
        requiredAbility: { action: "manage", subject: "User" },
        items: [
          {
            title: "Yetki Yönetimi",
            url: "/dashboard/permissions",
          },
        ],
      },
      {
        title: "Ayarlar",
        url: "/dashboard/settings",
        items: [
          {
            title: "Dashboard Ayarları",
            url: "/dashboard/settings",
          },
          {
            title: "Şirket Ayarları",
            url: "/dashboard/settings/company",
            // Only show if user can manage company (assuming 'manage' 'Company' ability)
            requiredAbility: { action: "manage", subject: "Company" },
          },
        ],
      },
    ],
    [],
  );

  // Filter nav items based on abilities
  const visibleNav = navMain.filter((item) => {
    if (!item.requiredAbility) return true;
    return can(
      item.requiredAbility.action as Parameters<typeof can>[0],
      item.requiredAbility.subject as Parameters<typeof can>[1],
    );
  });

  return (
    <Sidebar {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href={can("manage", "all") ? "/select-company" : "#"}>
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <RiGalleryLine className="size-4" />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold">
                    {company?.name || "CRM Dashboard"}
                  </span>
                  <span className="">
                    {can("manage", "all") ? "Şirket Değiştir ⇄" : "v1.0.0"}
                  </span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SearchForm />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {visibleNav.map((item, index) => (
              <Collapsible
                key={item.title}
                defaultOpen={index === 1}
                className="group/collapsible"
              >
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton>
                      {item.title}{" "}
                      <RiAddLine className="ml-auto group-data-[state=open]/collapsible:hidden" />
                      <RiSubtractLine className="ml-auto group-data-[state=closed]/collapsible:hidden" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  {item.items?.length ? (
                    <CollapsibleContent>
                      <SidebarMenuSub>
                        {item.items.map((subItem) => (
                          <SidebarMenuSubItem key={subItem.title}>
                            <SidebarMenuSubButton
                              asChild
                              isActive={subItem.isActive}
                            >
                              <a href={subItem.url}>{subItem.title}</a>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        ))}
                      </SidebarMenuSub>
                    </CollapsibleContent>
                  ) : null}
                </SidebarMenuItem>
              </Collapsible>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
