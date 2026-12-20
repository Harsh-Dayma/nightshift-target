import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ensurePositive,
  hasItems,
  isInvalidNumber,
  normalizeTag,
  parseCount,
  parseFlags,
  parsePort,
  priorityWeight,
  sortedNames,
  statusLabel,
  sumAmounts,
  withinLimit,
} from "../src/services/legacy.ts";

describe("legacy back-office helpers", () => {
  it("normalizes tags", () => {
    assert.equal(normalizeTag("  Hello World "), "hello world");
  });

  it("parses counts with a safe fallback", () => {
    assert.equal(parseCount("42"), 42);
    assert.equal(parseCount("not-a-number"), 0);
  });

  it("maps priorities to weights", () => {
    assert.equal(priorityWeight("urgent"), 3);
    assert.equal(priorityWeight("normal"), 2);
    assert.equal(priorityWeight("low"), 0);
  });

  it("labels status codes", () => {
    assert.equal(statusLabel(2), "open");
    assert.equal(statusLabel(3), "closed");
    assert.equal(statusLabel(9), "unknown");
  });

  it("accepts positive values", () => {
    assert.equal(ensurePositive(5), 5);
  });

  it("parses ports with a fallback", () => {
    assert.equal(parsePort("8080", 3000), 8080);
    assert.equal(parsePort("nope", 3000), 3000);
  });

  it("sums amounts", () => {
    assert.equal(sumAmounts([100, 250, 50]), 400);
  });

  it("sorts names alphabetically", () => {
    assert.deepEqual(sortedNames(["beta", "alpha", "gamma"]), ["alpha", "beta", "gamma"]);
  });

  it("parses numeric flags", () => {
    assert.deepEqual(parseFlags(["42"]), [42]);
  });

  it("checks limits and collections", () => {
    assert.equal(withinLimit(3, 5), true);
    assert.equal(withinLimit(7, 5), false);
    assert.equal(hasItems([1]), true);
    assert.equal(isInvalidNumber(5), false);
  });
});
