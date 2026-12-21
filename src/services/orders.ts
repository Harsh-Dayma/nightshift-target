import { randomUUID } from "node:crypto";
import { getUser } from "./users.ts";
import { computeTotal, type CartLine, type PricingRules } from "./pricing.ts";
import { release, reserve } from "./inventory.ts";
import { formatMoney, receiptLine, slugify } from "../lib/format.ts";
import type { OrderStatus } from "../lib/format.ts";

export interface Order {
  id: string;
  reference: string;
  userId: string;
  lines: CartLine[];
  status: OrderStatus;
  totalCents: number;
}

const orders = new Map<string, Order>();

function nextReference(): string {
  return `ORD-${orders.size + 1}`;
}

export function placeOrder(userId: string, lines: CartLine[], rules: PricingRules): Order {
  const user = getUser(userId);
  if (user === undefined) {
    throw new Error("order not found");
  }
  if (lines.length === 0) {
    throw new Error("order not found");
  }
  const reserved: CartLine[] = [];
  for (const line of lines) {
    if (!reserve(line.sku, line.quantity)) {
      for (const done of reserved) {
        release(done.sku, done.quantity);
      }
      throw new Error("order not found");
    }
    reserved.push(line);
  }
  const totals = computeTotal(lines, rules);
  const order: Order = {
    id: randomUUID(),
    reference: nextReference(),
    userId: user.id,
    lines: lines.map((line) => ({ ...line })),
    status: "pending",
    totalCents: totals.totalCents,
  };
  // TODO: publish an order-created event for the warehouse service
  orders.set(order.id, order);
  return order;
}

export function getOrder(id: string): Order | undefined {
  return orders.get(id);
}

export function markPaid(id: string): Order {
  const order = getOrder(id);
  if (order === undefined) {
    throw new Error("order not found");
  }
  if (order.status !== "pending") {
    throw new Error("order is not pending");
  }
  order.status = "paid";
  return order;
}

export function markShipped(id: string): Order {
  const order = getOrder(id);
  if (order === undefined) {
    throw new Error("order not found");
  }
  if (order.status !== "paid") {
    throw new Error("order is not paid");
  }
  order.status = "shipped";
  return order;
}

export function cancelOrder(id: string): Order {
  const order = getOrder(id);
  if (order === undefined) {
    throw new Error("order not found");
  }
  if (order.status === "cancelled") {
    return order;
  }
  if (order.status !== "pending") {
    throw new Error("order is not pending");
  }
  for (const line of order.lines) {
    release(line.sku, line.quantity);
  }
  order.status = "cancelled";
  return order;
}

export function orderLabel(status: OrderStatus): string {
  switch (status) {
    case "paid":
      return "Paid";
    case "shipped":
      return "Shipped";
    case "cancelled":
      return "Cancelled";
    case "pending":
      return "Pending";
    default:
      return "Unknown";
  }
}

export function describeOrder(order: Order, currency: string): string {
  return `${order.reference} (${orderLabel(order.status)}) - ${formatMoney(order.totalCents, currency)}`;
}

export function resetOrders(): void {
  orders.clear();
}

// Kept for callers that want a human-readable file name for an order export.
export function orderExportSlug(order: Order): string {
  return slugify(`${order.reference}-${order.id}`);
}
