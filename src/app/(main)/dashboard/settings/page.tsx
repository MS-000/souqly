import { notFound } from "next/navigation";
import { ShopForm } from "@/components/seller/shop-form";
import { requirePageSeller } from "@/lib/auth/session";
import { getShopById, listCategories } from "@/server/services/catalog.service";
import { titled } from "@/i18n/metadata";

export const generateMetadata = titled("meta.shopSettings");

export default async function ShopSettingsPage() {
  const seller = await requirePageSeller("/dashboard/settings");
  const [shop, categories] = await Promise.all([getShopById(seller.shop.id), listCategories()]);
  if (!shop) notFound();
  return (
    <div className="max-w-3xl">
      <ShopForm
        mode="edit"
        categories={categories}
        initial={{
          name: shop.name,
          description: shop.description,
          category: shop.category ? String(shop.category) : "",
          phone: shop.phone,
          email: shop.email,
          wilaya: shop.wilaya,
          address: shop.address,
          logo: shop.logo,
          cover: shop.cover,
          deliveryFeeHome: shop.deliveryFeeHome,
          deliveryFeeDesk: shop.deliveryFeeDesk,
          freeDeliveryThreshold: shop.freeDeliveryThreshold,
        }}
      />
    </div>
  );
}
