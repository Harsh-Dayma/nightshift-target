import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { ValidationError } from "../src/lib/validate.ts";
import {
  BASE_SHIPPING_CENTS,
  computeTotal,
  couponRate,
  lineTotal,
  type CartLine,
  type PricingRules,
} from "../src/services/pricing.ts";

const standard = (unitPriceCents: number, quantity = 1, sku = "SKU-1"): CartLine => ({
  sku,
  unitPriceCents,
  quantity,
  category: "standard",
});
const sale = (unitPriceCents: number, quantity = 1, sku = "SKU-SALE"): CartLine => ({
  sku,
  unitPriceCents,
  quantity,
  category: "sale",
});
const digital = (unitPriceCents: number, quantity = 1, sku = "SKU-DIGITAL"): CartLine => ({
  sku,
  unitPriceCents,
  quantity,
  category: "digital",
});
const rules = (overrides: Partial<PricingRules> = {}): PricingRules => ({
  member: false,
  freeShippingThresholdCents: 5000,
  ...overrides,
});

describe("pricing", () => {
  let line: CartLine;

  beforeEach(() => {
    line = standard(1000, 2);
  });

  it("computes a line total", () => {
    assert.equal(lineTotal(line), 2000);
  });

  it("looks up coupon codes case-insensitively", () => {
    assert.equal(couponRate("night10"), 0.1);
    assert.equal(couponRate("SHIFT20"), 0.2);
    assert.equal(couponRate("NOPE"), undefined);
  });

  it("charges shipping below the threshold", () => {
    const totals = computeTotal([standard(1000, 2)], rules());
    assert.deepEqual(totals, {
      subtotalCents: 2000,
      discountCents: 0,
      shippingCents: BASE_SHIPPING_CENTS,
      totalCents: 2000 + BASE_SHIPPING_CENTS,
    });
  });

  it("applies the sale markdown", () => {
    const totals = computeTotal([sale(1000, 1), standard(500, 1)], rules());
    assert.equal(totals.subtotalCents, 1400);
  });

  it("ships all-digital carts for free", () => {
    const totals = computeTotal([digital(2500, 1), digital(1000, 1)], rules());
    assert.equal(totals.subtotalCents, 3500);
    assert.equal(totals.shippingCents, 0);
    assert.equal(totals.totalCents, 3500);
  });

  it("charges shipping for mixed carts", () => {
    const totals = computeTotal([digital(1000, 1), standard(1000, 1)], rules());
    assert.equal(totals.shippingCents, BASE_SHIPPING_CENTS);
  });

  it("ignores lines with a non-positive quantity", () => {
    const totals = computeTotal([standard(1000, 0), digital(500, -2)], rules());
    assert.equal(totals.subtotalCents, 0);
    assert.equal(totals.shippingCents, BASE_SHIPPING_CENTS);
    assert.equal(totals.totalCents, BASE_SHIPPING_CENTS);
  });

  it("gives members a 5% discount and half-price shipping", () => {
    const totals = computeTotal([standard(1000, 2)], rules({ member: true }));
    assert.equal(totals.discountCents, 100);
    assert.equal(totals.shippingCents, Math.round(BASE_SHIPPING_CENTS / 2));
    assert.equal(totals.totalCents, 1900 + Math.round(BASE_SHIPPING_CENTS / 2));
  });

  it("applies coupon codes on top of the member discount", () => {
    const totals = computeTotal([standard(10000, 1)], rules({ member: true, couponCode: "shift20" }));
    assert.equal(totals.discountCents, 500 + 2000);
    assert.equal(totals.totalCents, 7500);
  });

  it("ignores empty coupon codes", () => {
    const totals = computeTotal([standard(1000, 1)], rules({ couponCode: "" }));
    assert.equal(totals.discountCents, 0);
  });

  it("rejects unknown coupon codes", () => {
    assert.throws(() => computeTotal([standard(1000, 1)], rules({ couponCode: "BOGUS" })), ValidationError);
  });

  it("ships for free at or above the threshold after discounts", () => {
    const totals = computeTotal([standard(6000, 1)], rules());
    assert.equal(totals.shippingCents, 0);
    assert.equal(totals.totalCents, 6000);
  });

  it("handles an empty cart", () => {
    const totals = computeTotal([], rules());
    assert.equal(totals.subtotalCents, 0);
    assert.equal(totals.totalCents, BASE_SHIPPING_CENTS);
  });
});
