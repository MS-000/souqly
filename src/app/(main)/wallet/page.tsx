import { Page } from "@/components/layout/page";
import { WalletView } from "@/components/wallet/wallet-view";
import { requirePageUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { getSellerStats } from "@/server/services/seller.service";
import { getWallet, listTransactions } from "@/server/services/wallet.service";
import { titled } from "@/i18n/metadata";
import { getI18n } from "@/i18n/server";

export const generateMetadata = titled("meta.wallet");

export default async function WalletPage() {
  const user = await requirePageUser("/wallet");
  const [wallet, transactions, stats, { t }] = await Promise.all([
    getWallet(user.id),
    listTransactions(user.id),
    user.shop ? getSellerStats(user.shop.id, user.id) : Promise.resolve(null),
    getI18n(),
  ]);
  return (
    <Page title={t("meta.wallet")} width="lg">
      <WalletView
        wallet={wallet}
        initialTransactions={transactions}
        earnings={stats ? { revenue: stats.revenue, commission: stats.commission, net: stats.netRevenue, pipeline: stats.pipelineRevenue } : null}
        demoWallet={env.demoWallet}
      />
    </Page>
  );
}
