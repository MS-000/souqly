import { notFound, redirect } from "next/navigation";
import { isObjectId } from "@/lib/api";
import { getProductSlug } from "@/server/services/catalog.service";

/** Short link from an order line (product id) to the product page's reviews. */
export default async function ProductByIdPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const slug = isObjectId(id) ? await getProductSlug(id) : null;
  if (!slug) notFound();
  redirect(`/products/${slug}#avis`);
}
