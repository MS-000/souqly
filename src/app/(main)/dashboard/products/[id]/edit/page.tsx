import { notFound } from "next/navigation";
import { ProductForm } from "@/components/seller/product-form";
import { isObjectId } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { requirePageSeller } from "@/lib/auth/session";
import { getProductForSeller, listCategories } from "@/server/services/catalog.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.editProduct");

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const seller = await requirePageSeller(`/dashboard/products/${id}/edit`);
  if (!isObjectId(id)) notFound();
  const product = await getProductForSeller(id, seller.shop.id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  });
  if (!product) notFound();
  const [categories, { t }] = await Promise.all([listCategories(), getI18n()]);

  return (
    <>
      <h2 className="mb-5 text-lg font-bold">{t("dashboard.editTitle", { title: product.title })}</h2>
      <ProductForm
        categories={categories}
        product={{
          _id: product._id,
          title: product.title,
          description: product.description,
          price: product.price,
          compareAtPrice: product.compareAtPrice ?? null,
          stock: product.stock,
          category: String(product.category ?? ""),
          images: product.images,
          video: product.video ?? "",
          variants: product.variants,
          status: product.status,
          tags: product.tags,
        }}
      />
    </>
  );
}
