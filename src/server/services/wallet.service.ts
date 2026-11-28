import "server-only";
import { randomBytes } from "crypto";
import type { Types } from "mongoose";
import { Transaction, Wallet } from "@/models";
import { ApiError } from "@/lib/api-error";
import { toPlain } from "@/lib/utils";
import type { Paginated, Transaction as TransactionDTO, Wallet as WalletDTO } from "@/types";
import { notify } from "./notification.service";
import { pageArgs, paginate } from "./projections";

/**
 * DEVELOPMENT-MODE WALLET.
 * No payment provider is connected: top-ups and withdrawals are mock records only.
 * No real money moves. Replace createTopup/confirmTopup and requestWithdrawal with a
 * provider integration (e.g. SATIM / CIB / Edahabia gateway) before going live.
 */

type Id = string | Types.ObjectId;

export const reference = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase()}${randomBytes(3).toString("hex").toUpperCase()}`;

export async function getWallet(userId: Id): Promise<WalletDTO> {
  const wallet = await Wallet.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId } },
    { upsert: true, new: true },
  ).lean();
  return { balance: wallet!.balance, held: wallet!.held, currency: wallet!.currency };
}

export async function listTransactions(userId: string, page = 1, limit = 20): Promise<Paginated<TransactionDTO>> {
  const rows = await Transaction.find({ user: userId })
    .sort({ createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .lean();
  return paginate(toPlain<TransactionDTO[]>(rows), page, limit);
}

export async function createTopup(userId: string, amount: number, method: string) {
  const tx = await Transaction.create({
    user: userId,
    type: "topup",
    direction: "credit",
    amount,
    method,
    status: "pending",
    reference: reference("TOP"),
    note: "",
  });
  return toPlain<TransactionDTO>(tx.toObject());
}

/** Development only: stands in for the payment provider's success callback. */
export async function confirmMockTopup(userId: string, txId: string) {
  const tx = await Transaction.findOneAndUpdate(
    { _id: txId, user: userId, type: "topup", status: "pending" },
    { $set: { status: "completed" } },
    { new: true },
  );
  if (!tx) throw new ApiError(409, "errors.topupNotConfirmable");
  await getWallet(userId);
  await Wallet.updateOne({ user: userId }, { $inc: { balance: tx.amount } });
  await notify({ recipient: userId, type: "wallet", key: "walletTopup", params: { amount: tx.amount }, link: "/wallet" });
  return toPlain<TransactionDTO>(tx.toObject());
}

export async function requestWithdrawal(
  userId: string,
  input: { amount: number; method: string; accountHolder: string; accountNumber: string },
) {
  await getWallet(userId);
  const wallet = await Wallet.findOneAndUpdate(
    { user: userId, balance: { $gte: input.amount } },
    { $inc: { balance: -input.amount, held: input.amount } },
    { new: true },
  );
  if (!wallet) throw new ApiError(400, "errors.insufficientBalance");
  const tx = await Transaction.create({
    user: userId,
    type: "withdrawal",
    direction: "debit",
    amount: input.amount,
    method: input.method,
    // Only a masked account number is kept.
    account: `${input.accountHolder} · •••• ${input.accountNumber.slice(-4)}`,
    status: "pending",
    reference: reference("WDR"),
    note: "",
  });
  return toPlain<TransactionDTO>(tx.toObject());
}

export async function cancelTransaction(userId: string, txId: string) {
  const tx = await Transaction.findOneAndUpdate(
    { _id: txId, user: userId, status: "pending", type: { $in: ["topup", "withdrawal"] } },
    { $set: { status: "cancelled" } },
    { new: true },
  );
  if (!tx) throw new ApiError(409, "errors.notCancellable");
  if (tx.type === "withdrawal") {
    await Wallet.updateOne({ user: userId }, { $inc: { balance: tx.amount, held: -tx.amount } });
  }
  return toPlain<TransactionDTO>(tx.toObject());
}

/** Debits a wallet atomically; throws when the balance is too low. */
export async function debitWallet(userId: Id, amount: number) {
  await getWallet(userId);
  const wallet = await Wallet.findOneAndUpdate(
    { user: userId, balance: { $gte: amount } },
    { $inc: { balance: -amount } },
    { new: true },
  );
  if (!wallet) throw new ApiError(400, "errors.insufficientBalanceAmount", { amount });
}

export async function creditWallet(
  userId: Id,
  amount: number,
  tx: { type: "refund" | "earning" | "payment"; note: string; order?: Id; reference: string },
) {
  await getWallet(userId);
  await Wallet.updateOne({ user: userId }, { $inc: { balance: amount } });
  await Transaction.create({ user: userId, direction: "credit", amount, status: "completed", ...tx });
}
