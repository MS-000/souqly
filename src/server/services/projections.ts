import "@/lib/db";

export const USER_SUMMARY = "username displayName avatar role";
export const SHOP_SUMMARY = "name slug logo wilaya ratingAvg ratingCount owner";
export const SHOP_CART = `${SHOP_SUMMARY} deliveryFeeHome deliveryFeeDesk freeDeliveryThreshold`;
export const PRODUCT_CARD = "title slug price compareAtPrice images ratingAvg ratingCount salesCount stock status shop";

export const productCardPopulate = { path: "shop", select: SHOP_SUMMARY };

export function pageArgs(page: number, limit: number) {
  return { skip: (page - 1) * limit, limit: limit + 1 };
}

/** Takes limit+1 results and returns a page plus whether another page exists. */
export function paginate<T>(rows: T[], page: number, limit: number) {
  return { items: rows.slice(0, limit), page, hasMore: rows.length > limit };
}
