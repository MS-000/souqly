import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { clampInt } from "@/lib/utils";
import { getWallet, listTransactions } from "@/server/services/wallet.service";

export const GET = route(async (req) => {
  const me = await requireUser();
  const page = clampInt(req.nextUrl.searchParams.get("page"), 1, 1, 200);
  const [wallet, transactions] = await Promise.all([getWallet(me.id), listTransactions(me.id, page)]);
  return { wallet, transactions, mode: "mock" };
});
