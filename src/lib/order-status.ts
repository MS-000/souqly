export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "rejected",
  "shipped",
  "delivered",
  "completed",
  "return_requested",
  "returned",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type OrderActor = "customer" | "seller";

const TRANSITIONS: Record<OrderStatus, Partial<Record<OrderStatus, OrderActor>>> = {
  pending: { confirmed: "seller", rejected: "seller", cancelled: "customer" },
  confirmed: { shipped: "seller", cancelled: "seller" },
  shipped: { delivered: "seller" },
  delivered: { completed: "customer", return_requested: "customer" },
  return_requested: { returned: "seller", completed: "seller" },
  rejected: {},
  completed: {},
  returned: {},
  cancelled: {},
};

export function canTransition(from: OrderStatus, to: OrderStatus, actor: OrderActor) {
  return TRANSITIONS[from]?.[to] === actor;
}

export function nextStatuses(from: OrderStatus, actor: OrderActor): OrderStatus[] {
  return (Object.entries(TRANSITIONS[from] ?? {}) as [OrderStatus, OrderActor][])
    .filter(([, who]) => who === actor)
    .map(([status]) => status);
}

/** Statuses after which reserved stock goes back to inventory. */
export const RESTOCK_STATUSES: OrderStatus[] = ["rejected", "cancelled", "returned"];

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

export const STATUS_TONE: Record<OrderStatus, StatusTone> = {
  pending: "warning",
  confirmed: "info",
  rejected: "danger",
  shipped: "info",
  delivered: "info",
  completed: "success",
  return_requested: "warning",
  returned: "neutral",
  cancelled: "neutral",
};

export const ORDER_FLOW: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "completed"];
