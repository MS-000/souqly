import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { env } from "@/lib/env";
import { ApiError } from "@/lib/api-error";
import { Shop, User } from "@/models";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "./jwt";
import type { SessionUser } from "@/types";

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const payload = await verifySession(store.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  await connectDB();
  const user = await User.findById(payload.uid).select("username displayName avatar role email tokenVersion").lean();
  if (!user || (user.tokenVersion ?? 0) !== payload.tv) return null;
  const shop = user.role === "seller" ? await Shop.findOne({ owner: user._id }).select("slug name").lean() : null;
  return {
    id: String(user._id),
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar ?? "",
    email: user.email,
    role: user.role as SessionUser["role"],
    shop: shop ? { id: String(shop._id), slug: shop.slug, name: shop.name } : null,
  };
});

export async function createSession(user: { _id: unknown; role: string; tokenVersion?: number | null }) {
  const token = await signSession({ uid: String(user._id), role: user.role, tv: user.tokenVersion ?? 0 });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** For route handlers: throws 401/403 ApiErrors. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "errors.loginRequired");
  return user;
}

export type SellerUser = SessionUser & { shop: NonNullable<SessionUser["shop"]> };

export async function requireSeller(): Promise<SellerUser> {
  const user = await requireUser();
  if (user.role !== "seller" || !user.shop) throw new ApiError(403, "errors.sellerOnly");
  return user as SellerUser;
}

/** For server components: redirects instead of throwing. */
export async function requirePageUser(next: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requirePageSeller(next: string): Promise<SellerUser> {
  const user = await requirePageUser(next);
  if (user.role !== "seller" || !user.shop) redirect("/seller/onboarding");
  return user as SellerUser;
}
