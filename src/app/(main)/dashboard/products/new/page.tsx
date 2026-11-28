import { ProductForm } from "@/components/seller/product-form";
import { requirePageSeller } from "@/lib/auth/session";
import { listCategories } from "@/server/services/catalog.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.newProduct");

export default async function NewProductPage() {
  await requirePageSeller("/dashboard/products/new");
  const [categories, { t }] = await Promise.all([listCategories(), getI18n()]);
  return (
    <>
      <h2 className="mb-5 text-lg font-bold">{t("dashboard.newProduct")}</h2>
      <ProductForm categories={categories} />
    </>
  );
}
