import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeStatus, formatAmount, formatMoney, receiptLine, slugify } from "../src/lib/format.ts";

describe("format helpers", () => {
  it("formats cents without thousands separators", () => {
    assert.equal(formatAmount(0), "0.00");
    assert.equal(formatAmount(1234), "12.34");
    assert.equal(formatAmount(5), "0.05");
  });

  it("formats money with a currency code", () => {
    assert.equal(formatMoney(250, "USD"), "USD 2.50");
    assert.equal(formatMoney(100000, "EUR"), "EUR 1000.00");
  });

  it("builds URL-safe slugs", () => {
    assert.equal(slugify("  Hello World!  "), "hello-world");
    assert.equal(slugify("Order #42 - Night Shift"), "order-42-night-shift");
    assert.equal(slugify("already-slugged"), "already-slugged");
  });

  it("describes every order status and falls back to Pending", () => {
    assert.equal(describeStatus("paid"), "Paid");
    assert.equal(describeStatus("shipped"), "On its way");
    assert.equal(describeStatus("cancelled"), "Cancelled");
    assert.equal(describeStatus("pending"), "Pending");
    assert.equal(describeStatus("something-else"), "Pending");
  });

  it("renders a receipt line", () => {
    assert.equal(receiptLine("Widget", 250, "USD"), "Widget: USD 2.50");
  });
});
