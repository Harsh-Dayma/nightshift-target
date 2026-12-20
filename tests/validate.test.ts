import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ValidationError, isEmail, isNonEmptyString, requireNonEmptyString, requirePositiveInteger } from "../src/lib/validate.ts";

describe("validation helpers", () => {
  it("recognises non-empty strings", () => {
    assert.equal(isNonEmptyString("hello"), true);
    assert.equal(isNonEmptyString("   "), false);
    assert.equal(isNonEmptyString(""), false);
    assert.equal(isNonEmptyString(42), false);
    assert.equal(isNonEmptyString(null), false);
  });

  it("accepts well-formed email addresses", () => {
    assert.equal(isEmail("ada@example.com"), true);
    assert.equal(isEmail("first.last@sub.example.org"), true);
  });

  it("rejects malformed email addresses", () => {
    assert.equal(isEmail(""), false);
    assert.equal(isEmail(" ada@example.com"), false);
    assert.equal(isEmail("ada@@example.com"), false);
    assert.equal(isEmail("ada"), false);
    assert.equal(isEmail("@example.com"), false);
    assert.equal(isEmail("ada@a.b"), false);
    assert.equal(isEmail("ada@.com"), false);
    assert.equal(isEmail("ada@example."), false);
  });

  it("requires positive integers", () => {
    assert.equal(requirePositiveInteger(5, "quantity"), 5);
    assert.throws(() => requirePositiveInteger(0, "quantity"), ValidationError);
    assert.throws(() => requirePositiveInteger(-1, "quantity"), ValidationError);
    assert.throws(() => requirePositiveInteger(1.5, "quantity"), ValidationError);
    assert.throws(() => requirePositiveInteger("5", "quantity"), ValidationError);
  });

  it("requires non-empty strings and returns them trimmed", () => {
    assert.equal(requireNonEmptyString("  hello  ", "name"), "hello");
    assert.throws(() => requireNonEmptyString("  ", "name"), ValidationError);
    assert.throws(() => requireNonEmptyString(7, "name"), ValidationError);
  });
});
