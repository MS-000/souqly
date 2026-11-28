"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Compass, House, MessageCircle, Plus, Search, ShoppingBag, Store, User } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Avatar } from "@/components/ui/avatar";
import { useI18n } from "@/i18n/client";
import type { TKey } from "@/i18n/translator";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { isActive } from "./nav-config";

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useApp();
  const { t } = useI18n();
  const profileHref = user ? `/u/${user.username}` : "/login";
  const items: { href: string; label: TKey; icon: typeof House; primary?: boolean }[] = [
    { href: "/", label: "nav.home", icon: House },
    { href: "/discover", label: "nav.discover", icon: Compass },
    { href: "/create", label: "nav.create", icon: Plus, primary: true },
    { href: "/market", label: "nav.shop", icon: Store },
  ];
  const onFeed = pathname === "/";

  return (
    <nav
      className={cn(
        "fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-5 border-t pb-[env(safe-area-inset-bottom)] md:hidden",
        onFeed ? "border-white/10 bg-black" : "border-line bg-bg/95 backdrop-blur",
      )}
    >
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const href = item.primary && !user ? "/login?next=/create" : item.href;
        return (
          <Link key={item.href} href={href} className="flex flex-col items-center justify-center gap-0.5" aria-label={t(item.label)}>
            {item.primary ? (
              <span className="flex h-8 w-11 items-center justify-center rounded-lg bg-accent text-accent-ink">
                <item.icon className="size-5" strokeWidth={2.6} />
              </span>
            ) : (
              <>
                <item.icon className={cn("size-[22px]", active ? "text-fg" : "text-muted")} strokeWidth={active ? 2.4 : 2} />
                <span className={cn("text-[10.5px] font-semibold", active ? "text-fg" : "text-muted")}>{t(item.label)}</span>
              </>
            )}
          </Link>
        );
      })}
      <Link href={profileHref} className="flex flex-col items-center justify-center gap-0.5" aria-label={t("nav.profile")}>
        {user ? (
          <Avatar src={user.avatar} name={user.displayName} size={24} className={cn(pathname.startsWith("/u/") && "ring-2 ring-fg")} />
        ) : (
          <User className="size-[22px] text-muted" />
        )}
        <span className={cn("text-[10.5px] font-semibold", pathname.startsWith("/u/") ? "text-fg" : "text-muted")}>{t("nav.profile")}</span>
      </Link>
    </nav>
  );
}

export function MobileHeader({ title }: { title?: string }) {
  const { user, counts } = useApp();
  const { t } = useI18n();
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-line bg-bg/95 px-4 backdrop-blur md:hidden">
      {title ? <h1 className="truncate text-base font-bold">{title}</h1> : <Logo />}
      <div className="flex items-center gap-1">
        <Link href="/search" className="rounded-lg p-2 text-muted hover:text-fg" aria-label={t("common.search")}>
          <Search className="size-[22px]" />
        </Link>
        <Link href={user ? "/messages" : "/login"} className="relative rounded-lg p-2 text-muted hover:text-fg" aria-label={t("nav.messages")}>
          <MessageCircle className="size-[22px]" />
          {counts.messages > 0 ? <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-accent" /> : null}
        </Link>
        <Link href={user ? "/notifications" : "/login"} className="relative rounded-lg p-2 text-muted hover:text-fg" aria-label={t("nav.notifications")}>
          <Bell className="size-[22px]" />
          {counts.notifications > 0 ? <span className="absolute end-1.5 top-1.5 size-2 rounded-full bg-danger" /> : null}
        </Link>
        <Link href={user ? "/cart" : "/login"} className="relative rounded-lg p-2 text-muted hover:text-fg" aria-label={t("nav.cart")}>
          <ShoppingBag className="size-[22px]" />
          {counts.cart > 0 ? (
            <span className="tabular absolute end-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-ink">
              {counts.cart}
            </span>
          ) : null}
        </Link>
      </div>
    </header>
  );
}
