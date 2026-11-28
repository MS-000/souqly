import "server-only";
import { Cart, Product } from "@/models";
import { ApiError } from "@/lib/api-error";
import { toPlain } from "@/lib/utils";
import { isValidVariant } from "@/lib/variants";
import type { Cart as CartDTO, CartGroup, CartLine, CartShop, ProductCard, Variant } from "@/types";
import { PRODUCT_CARD, SHOP_CART } from "./projections";

type PopulatedLine = { _id: string; variant: string; quantity: number; product: (ProductCard & { shop: CartShop }) | null };

export async function getCart(userId: string): Promise<CartDTO> {
  const cart = await Cart.findOne({ user: userId })
    .populate({ path: "items.product", select: PRODUCT_CARD, populate: { path: "shop", select: SHOP_CART } })
    .lean();
  const lines = toPlain<PopulatedLine[]>(cart?.items ?? []).filter((l) => l.product && l.product.shop);
  const groups = new Map<string, CartGroup>();
  for (const line of lines) {
    const product = line.product!;
    const item: CartLine = {
      _id: line._id,
      variant: line.variant,
      quantity: line.quantity,
      product,
      available: product.status === "active" && product.stock >= line.quantity,
    };
    const key = product.shop._id;
    const group = groups.get(key) ?? { shop: product.shop, items: [], subtotal: 0 };
    group.items.push(item);
    if (item.available) group.subtotal += product.price * line.quantity;
    groups.set(key, group);
  }
  const all = [...groups.values()];
  return {
    groups: all,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    subtotal: all.reduce((n, g) => n + g.subtotal, 0),
  };
}

export async function cartCount(userId: string) {
  const cart = await Cart.findOne({ user: userId }).select("items.quantity").lean();
  return (cart?.items ?? []).reduce((n, i) => n + i.quantity, 0);
}

export async function addToCart(userId: string, input: { productId: string; variant: string; quantity: number }) {
  const product = await Product.findById(input.productId).select("status stock variants seller title").lean();
  if (!product || product.status !== "active") throw new ApiError(404, "errors.productUnavailable");
  if (String(product.seller) === userId) throw new ApiError(400, "errors.ownProduct");
  if (!isValidVariant(toPlain<Variant[]>(product.variants ?? []), input.variant)) {
    throw new ApiError(400, "errors.chooseOptions");
  }
  const cart = (await Cart.findOne({ user: userId })) ?? new Cart({ user: userId, items: [] });
  const existing = cart.items.find((i) => String(i.product) === input.productId && i.variant === input.variant);
  const nextQty = (existing?.quantity ?? 0) + input.quantity;
  if (nextQty > product.stock) {
    throw new ApiError(409, product.stock === 0 ? "errors.outOfStock" : "errors.onlyLeft", { count: product.stock });
  }
  if (nextQty > 99) throw new ApiError(400, "errors.maxQuantity");
  if (existing) existing.quantity = nextQty;
  else cart.items.push({ product: product._id, variant: input.variant, quantity: input.quantity });
  await cart.save();
  return cartCount(userId);
}

export async function updateCartItem(userId: string, itemId: string, quantity: number) {
  const cart = await Cart.findOne({ user: userId });
  const item = cart?.items.id(itemId);
  if (!cart || !item) throw new ApiError(404, "errors.itemNotFound");
  const product = await Product.findById(item.product).select("stock").lean();
  if (!product) throw new ApiError(404, "errors.productUnavailable");
  if (quantity > product.stock) throw new ApiError(409, "errors.onlyLeft", { count: product.stock });
  item.quantity = quantity;
  await cart.save();
}

export async function removeCartItem(userId: string, itemId: string) {
  await Cart.updateOne({ user: userId }, { $pull: { items: { _id: itemId } } });
}
