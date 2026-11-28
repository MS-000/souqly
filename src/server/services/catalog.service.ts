import "server-only";
import { randomBytes } from "crypto";
import { Cart, Category, Follow, Post, Product, Review, Shop, User } from "@/models";
import { ApiError } from "@/lib/api-error";
import { escapeRegex, slugify, toPlain } from "@/lib/utils";
import type { ProductInput, ProductQuery, ShopInput } from "@/lib/validation";
import type {
  Category as CategoryDTO,
  Paginated,
  Product as ProductDTO,
  ProductCard,
  SellerShopRef,
  Shop as ShopDTO,
  ShopPublic,
  ShopSummary,
  UserSummary,
} from "@/types";
import { PRODUCT_CARD, SHOP_SUMMARY, USER_SUMMARY, pageArgs, paginate, productCardPopulate } from "./projections";

/* ---------------- Categories ---------------- */

export async function listCategories() {
  const rows = await Category.find().sort({ order: 1, name: 1 }).lean();
  return toPlain<CategoryDTO[]>(rows);
}

/* ---------------- Shops ---------------- */

async function uniqueShopSlug(name: string) {
  const base = slugify(name) || "boutique";
  let slug = base;
  for (let i = 0; await Shop.exists({ slug }); i++) slug = `${base}-${i + 2}`;
  return slug;
}

export async function createShop(userId: string, input: ShopInput) {
  if (await Shop.exists({ owner: userId })) throw new ApiError(409, "errors.shopExists");
  const shop = await Shop.create({
    ...input,
    category: input.category || undefined,
    owner: userId,
    slug: await uniqueShopSlug(input.name),
  });
  await User.updateOne({ _id: userId, role: "customer" }, { $set: { role: "seller" } });
  return toPlain<ShopDTO>(shop.toObject());
}

export async function updateShop(shopId: string, input: ShopInput) {
  const shop = await Shop.findByIdAndUpdate(
    shopId,
    { $set: { ...input, category: input.category || undefined } },
    { new: true, runValidators: true },
  ).lean();
  if (!shop) throw new ApiError(404, "errors.shopNotFound");
  return toPlain<ShopDTO>(shop);
}

export async function getShopById(shopId: string) {
  const shop = await Shop.findById(shopId).lean();
  return shop ? toPlain<ShopDTO>(shop) : null;
}

export async function getShopBySlug(slug: string, viewerId?: string): Promise<ShopPublic | null> {
  const shop = await Shop.findOne({ slug, isActive: true }).lean();
  if (!shop) return null;
  const [owner, isFollowing] = await Promise.all([
    User.findById(shop.owner).select(`${USER_SUMMARY} followersCount`).lean(),
    viewerId ? Follow.exists({ follower: viewerId, following: shop.owner }) : null,
  ]);
  if (!owner) return null;
  return {
    ...toPlain<ShopDTO>(shop),
    ownerUser: toPlain<UserSummary>(owner),
    followersCount: owner.followersCount ?? 0,
    isFollowing: Boolean(isFollowing),
    isOwner: viewerId === String(shop.owner),
  };
}

export async function listShops(opts: { q?: string; limit?: number; page?: number } = {}) {
  const limit = opts.limit ?? 12;
  const page = opts.page ?? 1;
  const filter: Record<string, unknown> = { isActive: true };
  if (opts.q) {
    const rx = new RegExp(escapeRegex(opts.q), "i");
    filter.$or = [{ name: rx }, { description: rx }];
  }
  const rows = await Shop.find(filter)
    .sort({ salesCount: -1, ratingAvg: -1, createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .select(`${SHOP_SUMMARY} description productsCount salesCount cover`)
    .lean();
  return paginate(
    toPlain<(ShopSummary & { description: string; productsCount: number; salesCount: number; cover: string })[]>(rows),
    page,
    limit,
  );
}

/* ---------------- Products ---------------- */

const SORTS: Record<ProductQuery["sort"], Record<string, 1 | -1>> = {
  recent: { createdAt: -1 },
  popular: { salesCount: -1, ratingAvg: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { ratingAvg: -1, ratingCount: -1 },
};

export async function listProducts(query: ProductQuery): Promise<Paginated<ProductCard> & { total: number }> {
  const filter: Record<string, unknown> = { status: "active" };
  if (query.category) {
    const cat = await Category.findOne({ slug: query.category }).select("_id").lean();
    filter.category = cat?._id ?? null;
  }
  if (query.shop) filter.shop = query.shop;
  if (query.minPrice != null || query.maxPrice != null) {
    filter.price = {
      ...(query.minPrice != null ? { $gte: query.minPrice } : {}),
      ...(query.maxPrice != null ? { $lte: query.maxPrice } : {}),
    };
  }
  if (query.q?.trim()) {
    const rx = new RegExp(escapeRegex(query.q.trim()), "i");
    filter.$or = [{ title: rx }, { tags: rx }, { description: rx }];
  }
  const [rows, total] = await Promise.all([
    Product.find(filter)
      .sort({ ...SORTS[query.sort], _id: -1 })
      .skip(pageArgs(query.page, query.limit).skip)
      .limit(query.limit + 1)
      .select(PRODUCT_CARD)
      .populate(productCardPopulate)
      .lean(),
    Product.countDocuments(filter),
  ]);
  return { ...paginate(toPlain<ProductCard[]>(rows), query.page, query.limit), total };
}

export async function getProductBySlug(slug: string, viewerShopId?: string): Promise<ProductDTO | null> {
  const row = await Product.findOne({ slug })
    .populate({ path: "shop", select: SHOP_SUMMARY })
    .populate("category")
    .lean();
  if (!row) return null;
  const isOwner = viewerShopId && String((row.shop as unknown as { _id: string })._id) === viewerShopId;
  if (row.status !== "active" && !isOwner) return null;
  return toPlain<ProductDTO>(row);
}

export async function getProductCardById(id: string) {
  const row = await Product.findOne({ _id: id, status: "active" }).select("title slug price images").lean();
  return row ? toPlain<{ _id: string; title: string; slug: string; price: number; images: string[] }>(row) : null;
}

export async function getProductSlug(id: string) {
  const row = await Product.findById(id).select("slug").lean();
  return row?.slug ?? null;
}

export async function getProductForSeller(id: string, shopId: string) {
  const row = await Product.findOne({ _id: id, shop: shopId }).lean();
  if (!row) throw new ApiError(404, "errors.productNotFound");
  return toPlain<ProductDTO>(row);
}

export async function createProduct(seller: { id: string; shop: SellerShopRef }, input: ProductInput) {
  if (!(await Category.exists({ _id: input.category }))) throw new ApiError(400, "errors.unknownCategory");
  const product = await Product.create({
    ...input,
    compareAtPrice: input.compareAtPrice || undefined,
    video: input.video ?? "",
    shop: seller.shop.id,
    seller: seller.id,
    slug: `${slugify(input.title) || "produit"}-${randomBytes(3).toString("hex")}`,
  });
  await Shop.updateOne({ _id: seller.shop.id }, { $inc: { productsCount: 1 } });
  return toPlain<ProductDTO>(product.toObject());
}

export async function updateProduct(id: string, shopId: string, input: ProductInput) {
  if (!(await Category.exists({ _id: input.category }))) throw new ApiError(400, "errors.unknownCategory");
  const product = await Product.findOneAndUpdate(
    { _id: id, shop: shopId },
    {
      $set: { ...input, video: input.video ?? "" },
      ...(input.compareAtPrice ? {} : { $unset: { compareAtPrice: 1 } }),
    },
    { new: true, runValidators: true },
  ).lean();
  if (!product) throw new ApiError(404, "errors.productNotFound");
  return toPlain<ProductDTO>(product);
}

export async function deleteProduct(id: string, shopId: string) {
  const product = await Product.findOneAndDelete({ _id: id, shop: shopId });
  if (!product) throw new ApiError(404, "errors.productNotFound");
  // Orders keep a snapshot of their items, so only live references are cleaned up.
  await Promise.all([
    Cart.updateMany({ "items.product": id }, { $pull: { items: { product: id } } }),
    Post.updateMany({ products: id }, { $pull: { products: id } }),
    Review.deleteMany({ product: id }),
    Shop.updateOne({ _id: shopId, productsCount: { $gt: 0 } }, { $inc: { productsCount: -1 } }),
  ]);
}

export async function listSellerProducts(shopId: string, opts: { status?: string; q?: string } = {}) {
  const filter: Record<string, unknown> = { shop: shopId };
  if (opts.status && ["active", "draft", "archived"].includes(opts.status)) filter.status = opts.status;
  if (opts.q) filter.title = new RegExp(escapeRegex(opts.q), "i");
  const rows = await Product.find(filter).sort({ createdAt: -1 }).populate("category", "name").lean();
  return toPlain<(ProductDTO & { category: { name: string } | null })[]>(rows);
}

export async function relatedProducts(product: ProductDTO, limit = 8) {
  const rows = await Product.find({
    _id: { $ne: product._id },
    status: "active",
    $or: [{ category: product.category?._id }, { shop: product.shop._id }],
  })
    .sort({ salesCount: -1 })
    .limit(limit)
    .select(PRODUCT_CARD)
    .populate(productCardPopulate)
    .lean();
  return toPlain<ProductCard[]>(rows);
}

export async function trendingProducts(limit = 10) {
  const rows = await Product.find({ status: "active" })
    .sort({ salesCount: -1, ratingAvg: -1 })
    .limit(limit)
    .select(PRODUCT_CARD)
    .populate(productCardPopulate)
    .lean();
  return toPlain<ProductCard[]>(rows);
}

export async function dealProducts(limit = 10) {
  const rows = await Product.find({ status: "active", $expr: { $gt: ["$compareAtPrice", "$price"] } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select(PRODUCT_CARD)
    .populate(productCardPopulate)
    .lean();
  return toPlain<ProductCard[]>(rows);
}

export async function searchProductsForTagging(q: string, limit = 10) {
  const filter: Record<string, unknown> = { status: "active" };
  if (q.trim()) filter.title = new RegExp(escapeRegex(q.trim()), "i");
  const rows = await Product.find(filter)
    .sort({ salesCount: -1 })
    .limit(limit)
    .select(PRODUCT_CARD)
    .populate(productCardPopulate)
    .lean();
  return toPlain<ProductCard[]>(rows);
}
