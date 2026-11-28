import { route, assertObjectId, parseBody } from "@/lib/api";
import { requireSeller } from "@/lib/auth/session";
import { productSchema } from "@/lib/validation";
import { deleteProduct, getProductForSeller, updateProduct } from "@/server/services/catalog.service";

type P = { id: string };

export const GET = route<P>(async (_req, { id }) => {
  const seller = await requireSeller();
  assertObjectId(id);
  return { product: await getProductForSeller(id, seller.shop.id) };
});

export const PATCH = route<P>(async (req, { id }) => {
  const seller = await requireSeller();
  assertObjectId(id);
  const input = await parseBody(req, productSchema);
  return { product: await updateProduct(id, seller.shop.id, input) };
});

export const DELETE = route<P>(async (_req, { id }) => {
  const seller = await requireSeller();
  assertObjectId(id);
  await deleteProduct(id, seller.shop.id);
  return { ok: true };
});
