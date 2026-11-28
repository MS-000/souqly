import { route, parseBody, assertObjectId } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { cartAddSchema, cartUpdateSchema } from "@/lib/validation";
import { addToCart, getCart, removeCartItem, updateCartItem } from "@/server/services/cart.service";

export const GET = route(async () => {
  const me = await requireUser();
  return { cart: await getCart(me.id) };
});

export const POST = route(async (req) => {
  const me = await requireUser();
  const input = await parseBody(req, cartAddSchema);
  return { count: await addToCart(me.id, input) };
});

export const PATCH = route(async (req) => {
  const me = await requireUser();
  const { itemId, quantity } = await parseBody(req, cartUpdateSchema);
  await updateCartItem(me.id, itemId, quantity);
  return { cart: await getCart(me.id) };
});

export const DELETE = route(async (req) => {
  const me = await requireUser();
  const itemId = req.nextUrl.searchParams.get("itemId") ?? "";
  assertObjectId(itemId);
  await removeCartItem(me.id, itemId);
  return { cart: await getCart(me.id) };
});
