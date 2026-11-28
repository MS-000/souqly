"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, MoreHorizontal, Settings, User } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/ui/avatar";
import { buttonClass } from "@/components/ui/button";
import { Menu, MenuItem } from "@/components/ui/menu";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client-api";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";
import { BECOME_SELLER_NAV, PRIMARY_NAV, SELLER_NAV, isActive, type NavItem } from "./nav-config";

export function useLogout() {
  const router = useRouter();
  return async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push("/");
    router.refresh();
  };
}

function CountBadge({ n, compact }: { n: number; compact?: boolean }) {
  if (n <= 0) return null;
  return (
    <span
      className={cn(
        "tabular flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white",
        compact ? "absolute -end-1 -top-1" : "ms-auto",
      )}
    >
      {n > 99 ? "99+" : n}
    </span>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { user, counts } = useApp();
  const { t } = useI18n();
  const logout = useLogout();

  const items: NavItem[] = [...PRIMARY_NAV, user?.role === "seller" ? SELLER_NAV : BECOME_SELLER_NAV];

  return (
    <aside className="fixed inset-y-0 start-0 z-40 hidden w-[72px] flex-col border-e border-line bg-bg px-3 py-5 md:flex lg:w-[248px] lg:px-4">
      <div className="mb-6 flex justify-center px-1 lg:justify-start lg:px-2">
        <Logo className="lg:hidden" compact />
        <Logo className="hidden lg:flex" />
      </div>

      <nav className="no-scrollbar flex flex-1 flex-col gap-0.5 overflow-y-auto">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const n = item.badge ? counts[item.badge] : 0;
          const href = item.auth && !user ? `/login?next=${encodeURIComponent(item.href)}` : item.href;
          const label = t(item.label);
          return (
            <Link
              key={item.href}
              href={href}
              title={label}
              className={cn(
                "group flex items-center justify-center gap-3.5 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition-colors lg:justify-start",
                active ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface hover:text-fg",
              )}
            >
              <span className="relative">
                <item.icon className={cn("size-[22px]", active && "text-accent")} strokeWidth={active ? 2.4 : 2} />
                <span className="lg:hidden">
                  <CountBadge n={n} compact />
                </span>
              </span>
              <span className="hidden lg:inline">{label}</span>
              <span className="hidden lg:contents">
                <CountBadge n={n} />
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 space-y-3 border-t border-line pt-4">
        <LanguageSwitcher compact className="hidden w-full lg:inline-flex" />
        {user ? (
          <Menu
            side="top"
            align="start"
            trigger={({ toggle }) => (
              <button
                onClick={toggle}
                className="flex w-full items-center justify-center gap-3 rounded-xl p-2 text-start hover:bg-surface lg:justify-start"
              >
                <Avatar src={user.avatar} name={user.displayName} size={36} />
                <span className="hidden min-w-0 flex-1 lg:block">
                  <span className="block truncate text-sm font-bold">{user.displayName}</span>
                  <span className="block truncate text-xs text-muted" dir="ltr">
                    @{user.username}
                  </span>
                </span>
                <MoreHorizontal className="hidden size-4 text-muted lg:block" />
              </button>
            )}
          >
            {(close) => (
              <>
                <Link href={`/u/${user.username}`} onClick={close}>
                  <MenuItem icon={<User />}>{t("nav.myProfile")}</MenuItem>
                </Link>
                <Link href="/settings" onClick={close}>
                  <MenuItem icon={<Settings />}>{t("nav.settings")}</MenuItem>
                </Link>
                <MenuItem
                  danger
                  icon={<LogOut />}
                  onClick={() => {
                    close();
                    logout();
                  }}
                >
                  {t("nav.logout")}
                </MenuItem>
              </>
            )}
          </Menu>
        ) : (
          <div className="hidden flex-col gap-2 lg:flex">
            <Link href="/login" className={buttonClass({ variant: "primary" })}>
              {t("nav.login")}
            </Link>
            <Link href="/register" className={buttonClass({ variant: "outline" })}>
              {t("nav.register")}
            </Link>
          </div>
        )}
        {!user ? (
          <Link href="/login" className="flex justify-center rounded-xl p-2 text-muted hover:bg-surface lg:hidden" title={t("nav.login")}>
            <User className="size-[22px]" />
          </Link>
        ) : null}
      </div>
    </aside>
  );
}
