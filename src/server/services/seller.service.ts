import "server-only";
import { Types } from "mongoose";
import { Order, Post, Product, Shop, User } from "@/models";
import { toPlain } from "@/lib/utils";
import type { Order as OrderDTO, ProductCard } from "@/types";
import { SHOP_SUMMARY, USER_SUMMARY } from "./projections";

const OPEN_STATUSES = ["pending", "confirmed", "shipped", "delivered", "return_requested"];

export type SellerStats = {
  revenue: number;
  netRevenue: number;
  commission: number;
  pipelineRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  unitsSold: number;
  productsCount: number;
  activeProducts: number;
  lowStock: number;
  followers: number;
  ratingAvg: number;
  ratingCount: number;
  contentViews: number;
  contentLikes: number;
  postsCount: number;
  daily: { date: string; revenue: number; orders: number }[];
  byStatus: Record<string, number>;
  topProducts: ProductCard[];
  recentOrders: OrderDTO[];
};

export async function getSellerStats(shopId: string, ownerId: string): Promise<SellerStats> {
  const shopObjectId = new Types.ObjectId(shopId);
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 13);

  const [statusRows, dailyRows, productAgg, owner, shop, contentAgg, topProducts, recentOrders] = await Promise.all([
    Order.aggregate<{ _id: string; count: number; subtotal: number; commission: number; units: number }>([
      { $match: { shop: shopObjectId } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          subtotal: { $sum: "$subtotal" },
          commission: { $sum: "$commission" },
          units: { $sum: { $sum: "$items.quantity" } },
        },
      },
    ]),
    Order.aggregate<{ _id: string; revenue: number; orders: number }>([
      { $match: { shop: shopObjectId, createdAt: { $gte: since }, status: { $nin: ["rejected", "cancelled"] } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Africa/Algiers" } },
          revenue: { $sum: "$subtotal" },
          orders: { $sum: 1 },
        },
      },
    ]),
    Product.aggregate<{ _id: null; total: number; active: number; lowStock: number }>([
      { $match: { shop: shopObjectId } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] } },
          lowStock: { $sum: { $cond: [{ $and: [{ $eq: ["$status", "active"] }, { $lte: ["$stock", 5] }] }, 1, 0] } },
        },
      },
    ]),
    User.findById(ownerId).select("followersCount postsCount").lean(),
    Shop.findById(shopId).select("ratingAvg ratingCount").lean(),
    Post.aggregate<{ _id: null; views: number; likes: number }>([
      { $match: { author: new Types.ObjectId(ownerId) } },
      { $group: { _id: null, views: { $sum: "$viewsCount" }, likes: { $sum: "$likesCount" } } },
    ]),
    Product.find({ shop: shopId }).sort({ salesCount: -1 }).limit(5).populate("shop", SHOP_SUMMARY).lean(),
    Order.find({ shop: shopId }).sort({ createdAt: -1 }).limit(6).populate("customer", USER_SUMMARY).lean(),
  ]);

  const byStatus: Record<string, number> = {};
  let totalOrders = 0;
  for (const row of statusRows) {
    byStatus[row._id] = row.count;
    totalOrders += row.count;
  }
  const completed = statusRows.find((r) => r._id === "completed");
  const pipeline = statusRows.filter((r) => OPEN_STATUSES.includes(r._id)).reduce((n, r) => n + r.subtotal, 0);

  const dailyMap = new Map(dailyRows.map((r) => [r._id, r]));
  const daily = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toLocaleDateString("en-CA", { timeZone: "Africa/Algiers" });
    const row = dailyMap.get(key);
    return { date: key, revenue: row?.revenue ?? 0, orders: row?.orders ?? 0 };
  });

  return {
    revenue: completed?.subtotal ?? 0,
    commission: completed?.commission ?? 0,
    netRevenue: (completed?.subtotal ?? 0) - (completed?.commission ?? 0),
    pipelineRevenue: pipeline,
    totalOrders,
    pendingOrders: byStatus.pending ?? 0,
    completedOrders: completed?.count ?? 0,
    unitsSold: completed?.units ?? 0,
    productsCount: productAgg[0]?.total ?? 0,
    activeProducts: productAgg[0]?.active ?? 0,
    lowStock: productAgg[0]?.lowStock ?? 0,
    followers: owner?.followersCount ?? 0,
    postsCount: owner?.postsCount ?? 0,
    ratingAvg: shop?.ratingAvg ?? 0,
    ratingCount: shop?.ratingCount ?? 0,
    contentViews: contentAgg[0]?.views ?? 0,
    contentLikes: contentAgg[0]?.likes ?? 0,
    daily,
    byStatus,
    topProducts: toPlain<ProductCard[]>(topProducts),
    recentOrders: toPlain<OrderDTO[]>(recentOrders),
  };
}
