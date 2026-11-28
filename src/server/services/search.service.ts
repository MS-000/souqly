import "server-only";
import { Category as CategoryModel, Post, Product, Shop, User } from "@/models";
import { escapeRegex, toPlain } from "@/lib/utils";
import { wilayaName } from "@/lib/wilayas";
import type { I18n } from "@/i18n/translator";
import type { Category as CategoryDTO, UserSummary } from "@/types";

type Category = CategoryDTO;
import { USER_SUMMARY, pageArgs, paginate } from "./projections";

export async function searchUsers(q: string, page = 1, limit = 20) {
  const rx = new RegExp(escapeRegex(q.trim()), "i");
  const rows = await User.find({ $or: [{ username: rx }, { displayName: rx }] })
    .sort({ followersCount: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .select(`${USER_SUMMARY} followersCount bio`)
    .lean();
  return paginate(toPlain<(UserSummary & { followersCount: number; bio: string })[]>(rows), page, limit);
}

export async function searchCategories(q: string) {
  const rx = new RegExp(escapeRegex(q.trim()), "i");
  const rows = await CategoryModel.find({ $or: [{ name: rx }, { nameAr: rx }] }).limit(8).lean();
  return toPlain<Category[]>(rows);
}

export type Suggestion = { type: "product" | "shop" | "user" | "tag" | "category"; label: string; sublabel?: string; href: string; image?: string };

export async function suggest(q: string, { t, f, locale }: I18n): Promise<Suggestion[]> {
  const term = q.trim();
  if (term.length < 2) return [];
  const prefix = new RegExp(`(^|\\s)${escapeRegex(term.replace(/^#/, ""))}`, "i");
  const [products, shops, users, categories, tags] = await Promise.all([
    Product.find({ status: "active", title: prefix }).sort({ salesCount: -1 }).limit(5).select("title slug images price").lean(),
    Shop.find({ isActive: true, name: prefix }).limit(3).select("name slug logo wilaya").lean(),
    User.find({ $or: [{ username: prefix }, { displayName: prefix }] }).sort({ followersCount: -1 }).limit(3).select("username displayName avatar").lean(),
    CategoryModel.find({ $or: [{ name: prefix }, { nameAr: prefix }] }).limit(2).select("name nameAr slug").lean(),
    Post.aggregate<{ _id: string }>([
      { $unwind: "$hashtags" },
      { $match: { hashtags: { $regex: `^${escapeRegex(term.replace(/^#/, "").toLowerCase())}` } } },
      { $group: { _id: "$hashtags", n: { $sum: 1 } } },
      { $sort: { n: -1 } },
      { $limit: 3 },
    ]),
  ]);
  return [
    ...categories.map((c) => ({
      type: "category" as const,
      label: (locale === "ar" && c.nameAr) || c.name,
      sublabel: t("search.category"),
      href: `/market?category=${c.slug}`,
    })),
    ...products.map((p) => ({ type: "product" as const, label: p.title, sublabel: f.dzd(p.price), href: `/products/${p.slug}`, image: p.images[0] })),
    ...shops.map((s) => ({
      type: "shop" as const,
      label: s.name,
      sublabel: s.wilaya ? `${t("search.shop")} · ${wilayaName(s.wilaya, locale)}` : t("search.shop"),
      href: `/shops/${s.slug}`,
      image: s.logo || undefined,
    })),
    ...users.map((u) => ({ type: "user" as const, label: u.displayName, sublabel: `@${u.username}`, href: `/u/${u.username}`, image: u.avatar || undefined })),
    ...tags.map((tag) => ({ type: "tag" as const, label: `#${tag._id}`, sublabel: t("search.hashtag"), href: `/search?q=${encodeURIComponent(`#${tag._id}`)}&type=posts` })),
  ];
}
