import { Page } from "@/components/layout/page";
import { CartView } from "@/components/commerce/cart-view";
import { requirePageUser } from "@/lib/auth/session";
import { getCart } from "@/server/services/cart.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.cart");

export default async function CartPage() {
  const user = await requirePageUser("/cart");
  const [cart, { t }] = await Promise.all([getCart(user.id), getI18n()]);
  return (
    <Page title={t("cart.title")} width="xl">
      <h1 className="mb-6 hidden text-2xl font-extrabold tracking-tight md:block">{t("cart.title")}</h1>
      <CartView initial={cart} />
    </Page>
  );
}
