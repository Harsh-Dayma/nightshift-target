import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { available, addStock, resetInventory, reserve } from "../src/services/inventory.ts";
import {
  cancelOrder,
  describeOrder,
  getOrder,
  markPaid,
  markShipped,
  orderExportSlug,
  orderLabel,
  placeOrder,
  resetOrders,
} from "../src/services/orders.ts";
import { BASE_SHIPPING_CENTS, type CartLine, type PricingRules } from "../src/services/pricing.ts";
import { createUser, resetUsers } from "../src/services/users.ts";

const rules: PricingRules = { member: false, freeShippingThresholdCents: 5000 };

function line(sku: string, quantity: number, unitPriceCents = 1000): CartLine {
  return { sku, unitPriceCents, quantity, category: "standard" };
}

describe("orders service", () => {
  let userId: string;

  beforeEach(() => {
    resetUsers();
    resetInventory();
    resetOrders();
    addStock("MUG", 10);
    addStock("TEE", 1);
    userId = createUser({ name: "Ada", email: "ada@example.com" }).id;
  });

  it("places an order, reserves stock and computes the total", () => {
    const order = placeOrder(userId, [line("MUG", 2)], rules);
    assert.equal(order.status, "pending");
    assert.equal(order.reference, "ORD-1");
    assert.equal(order.totalCents, 2000 + BASE_SHIPPING_CENTS);
    assert.equal(available("MUG"), 8);
    assert.equal(getOrder(order.id), order);
  });

  it("rejects orders for unknown users and empty carts", () => {
    assert.throws(() => placeOrder("missing", [line("MUG", 1)], rules), /order not found/);
    assert.throws(() => placeOrder(userId, [], rules), /order not found/);
  });

  it("releases earlier reservations when a later line cannot be reserved", () => {
    assert.throws(() => placeOrder(userId, [line("MUG", 2), line("TEE", 2)], rules), /order not found/);
    assert.equal(available("MUG"), 10);
    assert.equal(getOrder("missing"), undefined);
  });

  it("marks pending orders as paid and then shipped", () => {
    const order = placeOrder(userId, [line("MUG", 1)], rules);
    assert.equal(markPaid(order.id).status, "paid");
    assert.throws(() => markPaid(order.id), /order is not pending/);
    assert.equal(markShipped(order.id).status, "shipped");
  });

  it("validates state transitions for unknown or unpaid orders", () => {
    assert.throws(() => markPaid("missing"), /order not found/);
    assert.throws(() => markShipped("missing"), /order not found/);
    const order = placeOrder(userId, [line("MUG", 1)], rules);
    assert.throws(() => markShipped(order.id), /order is not paid/);
  });

  it("cancels pending orders and is idempotent", () => {
    const order = placeOrder(userId, [line("MUG", 3)], rules);
    assert.equal(available("MUG"), 7);
    assert.equal(cancelOrder(order.id).status, "cancelled");
    assert.equal(available("MUG"), 10);
    assert.equal(cancelOrder(order.id).status, "cancelled");
    assert.throws(() => cancelOrder("missing"), /order not found/);
  });

  it("refuses to cancel paid orders", () => {
    const order = placeOrder(userId, [line("MUG", 1)], rules);
    markPaid(order.id);
    assert.throws(() => cancelOrder(order.id), /order is not pending/);
  });

  it("labels and describes orders", () => {
    const order = placeOrder(userId, [line("MUG", 1)], rules);
    assert.equal(orderLabel("paid"), "Paid");
    assert.equal(orderLabel("pending"), "Pending");
    assert.equal(describeOrder(order, "USD"), `ORD-1 (Pending) - USD ${((1000 + BASE_SHIPPING_CENTS) / 100).toFixed(2)}`);
    assert.match(orderExportSlug(order), /^ord-1-/);
  });

  it("does not double reserve across orders", () => {
    placeOrder(userId, [line("MUG", 6)], rules);
    assert.equal(reserve("MUG", 5), false);
    assert.equal(available("MUG"), 4);
  });
});
