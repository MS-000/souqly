import { redirect } from "next/navigation";
import { Page } from "@/components/layout/page";
import { CheckoutForm } from "@/components/commerce/checkout-form";
import { requirePageUser } from "@/lib/auth/session";
import { getCart } from "@/server/services/cart.service";
import { getAccount } from "@/server/services/user.service";
import { getWallet } from "@/server/services/wallet.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.checkout");

export default async function CheckoutPage() {
  const user = await requirePageUser("/checkout");
  const [cart, wallet, account, { t }] = await Promise.all([getCart(user.id), getWallet(user.id), getAccount(user.id), getI18n()]);
  if (cart.groups.length === 0) redirect("/cart");
  return (
    <Page title={t("checkout.title")} width="xl">
      <h1 className="mb-6 hidden text-2xl font-extrabold tracking-tight md:block">{t("checkout.title")}</h1>
      <CheckoutForm
        cart={cart}
        walletBalance={wallet.balance}
        defaults={{ fullName: user.displayName, phone: account?.phone ?? "", wilaya: account?.wilaya ?? "" }}
      />
    </Page>
  );
}
