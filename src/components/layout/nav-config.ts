import {
  Bell,
  Compass,
  House,
  LayoutDashboard,
  MessageCircle,
  Package,
  PlusSquare,
  ShoppingBag,
  Store,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { TKey } from "@/i18n/translator";

export type NavItem = { href: string; label: TKey; icon: LucideIcon; badge?: "cart" | "notifications" | "messages"; auth?: boolean };

export const PRIMARY_NAV: NavItem[] = [
  { href: "/", label: "nav.forYou", icon: House },
  { href: "/discover", label: "nav.discover", icon: Compass },
  { href: "/market", label: "nav.shop", icon: Store },
  { href: "/create", label: "nav.create", icon: PlusSquare, auth: true },
  { href: "/messages", label: "nav.messages", icon: MessageCircle, badge: "messages", auth: true },
  { href: "/notifications", label: "nav.notifications", icon: Bell, badge: "notifications", auth: true },
  { href: "/cart", label: "nav.cart", icon: ShoppingBag, badge: "cart", auth: true },
  { href: "/orders", label: "nav.orders", icon: Package, auth: true },
  { href: "/wallet", label: "nav.wallet", icon: Wallet, auth: true },
];

export const SELLER_NAV: NavItem = { href: "/dashboard", label: "nav.sellerSpace", icon: LayoutDashboard, auth: true };
export const BECOME_SELLER_NAV: NavItem = { href: "/seller/onboarding", label: "nav.sell", icon: Store, auth: true };

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
