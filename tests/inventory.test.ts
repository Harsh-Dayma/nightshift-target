import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { ValidationError } from "../src/lib/validate.ts";
import { addStock, available, release, reserve, resetInventory, snapshot } from "../src/services/inventory.ts";

describe("inventory service", () => {
  beforeEach(() => {
    resetInventory();
  });

  it("adds new stock and tops up existing stock", () => {
    assert.equal(addStock("MUG", 5).onHand, 5);
    assert.equal(addStock("MUG", 3).onHand, 8);
    assert.equal(available("MUG"), 8);
    assert.equal(available("UNKNOWN"), 0);
  });

  it("validates stock quantities", () => {
    assert.throws(() => addStock("MUG", -1), ValidationError);
    assert.throws(() => addStock("MUG", 1.5), ValidationError);
  });

  it("reserves stock when it is available", () => {
    addStock("MUG", 5);
    assert.equal(reserve("MUG", 2), true);
    assert.equal(available("MUG"), 3);
    assert.equal(reserve("MUG", 4), false);
    assert.equal(reserve("UNKNOWN", 1), false);
    assert.throws(() => reserve("MUG", 0), ValidationError);
  });

  it("releases reservations and never goes below zero", () => {
    addStock("MUG", 5);
    reserve("MUG", 3);
    release("MUG", 2);
    assert.equal(available("MUG"), 4);
    release("MUG", 99);
    assert.equal(available("MUG"), 5);
    release("UNKNOWN", 1);
  });

  it("snapshots the stock", () => {
    addStock("MUG", 4);
    addStock("TEE", 3);
    reserve("MUG", 1);
    assert.deepEqual(snapshot(), [
      { sku: "MUG", available: 3 },
      { sku: "TEE", available: 3 },
    ]);
  });
});
