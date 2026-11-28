"use client";

import { usePathname } from "next/navigation";
import { Tabs } from "@/components/ui/tabs";
import { useI18n } from "@/i18n/client";
import type { TKey } from "@/i18n/translator";

const ITEMS: { value: string; label: TKey }[] = [
  { value: "/dashboard", label: "dashboard.navOverview" },
  { value: "/dashboard/products", label: "dashboard.navProducts" },
  { value: "/dashboard/orders", label: "dashboard.navOrders" },
  { value: "/dashboard/content", label: "dashboard.navContent" },
  { value: "/dashboard/settings", label: "dashboard.navShop" },
];

export function DashboardNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const active =
    [...ITEMS].reverse().find((i) => (i.value === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(i.value)))?.value ?? "/dashboard";
  return <Tabs value={active} tabs={ITEMS.map((i) => ({ value: i.value, label: t(i.label), href: i.value }))} />;
}
