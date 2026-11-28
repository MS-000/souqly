import { route, parseBody } from "@/lib/api";
import { requireSeller } from "@/lib/auth/session";
import { productQuerySchema, productSchema } from "@/lib/validation";
import { createProduct, listProducts } from "@/server/services/catalog.service";

export const GET = route(async (req) => {
  const query = productQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return listProducts(query);
});

export const POST = route(async (req) => {
  const seller = await requireSeller();
  const input = await parseBody(req, productSchema);
  return { product: await createProduct(seller, input) };
});
