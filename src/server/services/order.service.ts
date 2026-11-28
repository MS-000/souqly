import "server-only";
import { randomBytes } from "crypto";
import { Cart, Order, Product, Shop, Transaction } from "@/models";
import { ApiError } from "@/lib/api-error";
import { env } from "@/lib/env";
import { RESTOCK_STATUSES, canTransition, type OrderStatus } from "@/lib/order-status";
import { toPlain } from "@/lib/utils";
import type { CheckoutInput } from "@/lib/validation";
import type { Order as OrderDTO, Paginated, SessionUser } from "@/types";
import { notify } from "./notification.service";
import { SHOP_SUMMARY, USER_SUMMARY, pageArgs, paginate } from "./projections";
import { creditWallet, debitWallet, reference } from "./wallet.service";

const POPULATE = [
  { path: "customer", select: USER_SUMMARY },
  { path: "shop", select: `${SHOP_SUMMARY} phone` },
];

function orderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `SQ-${ymd}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export function deliveryFeeFor(
  shop: { deliveryFeeHome: number; deliveryFeeDesk: number; freeDeliveryThreshold: number },
  subtotal: number,
  type: "home" | "desk",
) {
  if (shop.freeDeliveryThreshold > 0 && subtotal >= shop.freeDeliveryThreshold) return 0;
  return type === "home" ? shop.deliveryFeeHome : shop.deliveryFeeDesk;
}

/**
 * Turns the cart into one order per shop.
 * Stock is reserved with conditional atomic updates and rolled back on failure
 * (MongoDB multi-document transactions need a replica set, which local dev may not have).
 */
export async function checkout(user: SessionUser, input: CheckoutInput) {
  const cart = await Cart.findOne({ user: user.id }).populate({ path: "items.product" });
  type Line = { itemId: string; product: InstanceType<typeof Product>; variant: string; quantity: number };
  const lines: Line[] = (cart?.items ?? [])
    .filter((i) => i.product)
    .map((i) => ({
      itemId: String(i._id),
      product: i.product as unknown as InstanceType<typeof Product>,
      variant: i.variant ?? "",
      quantity: i.quantity,
    }));
  if (lines.length === 0) throw new ApiError(400, "errors.cartEmpty");

  for (const line of lines) {
    if (line.product.status !== "active") throw new ApiError(409, "errors.noLongerAvailable", { title: line.product.title });
    if (line.product.stock < line.quantity) throw new ApiError(409, "errors.insufficientStock", { title: line.product.title });
  }

  const byShop = new Map<string, Line[]>();
  for (const line of lines) {
    const key = String(line.product.shop);
    byShop.set(key, [...(byShop.get(key) ?? []), line]);
  }
  const shops = await Shop.find({ _id: { $in: [...byShop.keys()] }, isActive: true }).lean();
  if (shops.length !== byShop.size) throw new ApiError(409, "errors.shopUnavailable");

  const drafts = shops.map((shop) => {
    const shopLines = byShop.get(String(shop._id))!;
    const subtotal = shopLines.reduce((n, l) => n + l.product.price * l.quantity, 0);
    const deliveryFee = deliveryFeeFor(shop, subtotal, input.shipping.deliveryType);
    return { shop, lines: shopLines, subtotal, deliveryFee, total: subtotal + deliveryFee };
  });
  const grandTotal = drafts.reduce((n, d) => n + d.total, 0);

  if (input.paymentMethod === "wallet") await debitWallet(user.id, grandTotal);

  const reserved: Line[] = [];
  try {
    for (const line of lines) {
      const res = await Product.updateOne(
        { _id: line.product._id, status: "active", stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity } },
      );
      if (res.modifiedCount !== 1) throw new ApiError(409, "errors.insufficientStock", { title: line.product.title });
      reserved.push(line);
    }
  } catch (error) {
    await Promise.all(reserved.map((l) => Product.updateOne({ _id: l.product._id }, { $inc: { stock: l.quantity } })));
    if (input.paymentMethod === "wallet") {
      await creditWallet(user.id, grandTotal, { type: "refund", note: "", reference: reference("RFD") });
    }
    throw error;
  }

  const orders = await Order.insertMany(
    drafts.map((d) => ({
      number: orderNumber(),
      customer: user.id,
      shop: d.shop._id,
      items: d.lines.map((l) => ({
        product: l.product._id,
        title: l.product.title,
        image: l.product.images[0] ?? "",
        price: l.product.price,
        variant: l.variant,
        quantity: l.quantity,
      })),
      subtotal: d.subtotal,
      deliveryFee: d.deliveryFee,
      total: d.total,
      commission: Math.round(d.subtotal * env.commissionRate),
      paymentMethod: input.paymentMethod,
      shipping: input.shipping,
      status: "pending",
      history: [{ status: "pending", by: user.id, note: "" }],
    })),
  );

  await Promise.all([
    Cart.updateOne({ user: user.id }, { $pull: { items: { _id: { $in: lines.map((l) => l.itemId) } } } }),
    ...orders.map(async (order, i) => {
      if (input.paymentMethod === "wallet") {
        await Transaction.create({
          user: user.id,
          type: "payment",
          direction: "debit",
          amount: order.total,
          status: "completed",
          order: order._id,
          reference: reference("PAY"),
          note: order.number,
        });
      }
      await notify({
        recipient: drafts[i].shop.owner,
        actor: user.id,
        type: "order_new",
        key: "orderNew",
        params: { number: order.number, actor: user.displayName, amount: order.total },
        link: `/dashboard/orders/${order._id}`,
        order: order._id,
      });
    }),
  ]);

  return orders.map((o) => ({ _id: String(o._id), number: o.number, total: o.total }));
}

export async function listCustomerOrders(userId: string, page = 1, limit = 20): Promise<Paginated<OrderDTO>> {
  const rows = await Order.find({ customer: userId })
    .sort({ createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .populate(POPULATE)
    .lean();
  return paginate(toPlain<OrderDTO[]>(rows), page, limit);
}

export async function listShopOrders(shopId: string, status?: string, page = 1, limit = 30): Promise<Paginated<OrderDTO>> {
  const filter: Record<string, unknown> = { shop: shopId };
  if (status) filter.status = status;
  const rows = await Order.find(filter)
    .sort({ createdAt: -1 })
    .skip(pageArgs(page, limit).skip)
    .limit(limit + 1)
    .populate(POPULATE)
    .lean();
  return paginate(toPlain<OrderDTO[]>(rows), page, limit);
}

export async function getOrderForUser(orderId: string, user: SessionUser) {
  const row = await Order.findById(orderId).populate(POPULATE).lean();
  if (!row) return null;
  const order = toPlain<OrderDTO>(row);
  const isCustomer = order.customer._id === user.id;
  const isSeller = user.shop?.id === order.shop._id;
  if (!isCustomer && !isSeller && user.role !== "admin") return null;
  return { order, actor: isSeller ? ("seller" as const) : ("customer" as const) };
}

export async function transitionOrder(orderId: string, user: SessionUser, status: OrderStatus, note?: string) {
  const current = await Order.findById(orderId).lean();
  if (!current) throw new ApiError(404, "errors.orderNotFound");
  const actor =
    user.shop?.id === String(current.shop) ? "seller" : String(current.customer) === user.id ? "customer" : null;
  if (!actor) throw new ApiError(403, "errors.forbidden");
  if (!canTransition(current.status as OrderStatus, status, actor)) {
    throw new ApiError(409, "errors.invalidTransition", { from: `@order.status.${current.status}`, to: `@order.status.${status}` });
  }

  // Conditional on the status we read, so two concurrent updates cannot both apply.
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: current.status },
    { $set: { status }, $push: { history: { status, by: user.id, note: note ?? "" } } },
    { new: true },
  );
  if (!order) throw new ApiError(409, "errors.orderChanged");

  if (RESTOCK_STATUSES.includes(status)) {
    await Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));
    if (order.paymentMethod === "wallet") {
      await creditWallet(order.customer, order.total, {
        type: "refund",
        note: order.number,
        order: order._id,
        reference: reference("RFD"),
      });
    }
  }

  if (status === "completed") {
    const units = order.items.reduce((n, i) => n + i.quantity, 0);
    await Promise.all([
      ...order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { salesCount: i.quantity } })),
      Shop.updateOne({ _id: order.shop }, { $inc: { salesCount: units } }),
    ]);
    if (order.paymentMethod === "wallet") {
      const shop = await Shop.findById(order.shop).select("owner").lean();
      if (shop) {
        await creditWallet(shop.owner, order.total - order.commission, {
          type: "earning",
          note: order.number,
          order: order._id,
          reference: reference("ERN"),
        });
      }
    }
  }

  const shop = await Shop.findById(order.shop).select("owner").lean();
  const recipient = actor === "seller" ? order.customer : shop?.owner;
  if (recipient) {
    await notify({
      recipient,
      actor: user.id,
      type: "order_update",
      key: "orderUpdate",
      params: { number: order.number, status: `@order.status.${status}` },
      link: actor === "seller" ? `/orders/${order._id}` : `/dashboard/orders/${order._id}`,
      order: order._id,
    });
  }

  const populated = await Order.findById(order._id).populate(POPULATE).lean();
  return toPlain<OrderDTO>(populated);
}
