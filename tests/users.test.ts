import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { addCredit, createUser, getUser, resetUsers, updateUser } from "../src/services/users.ts";

describe("users service", () => {
  beforeEach(() => {
    resetUsers();
  });

  it("creates a user with normalised fields", () => {
    const user = createUser({ name: "  Ada Lovelace  ", email: "Ada@Example.COM" });
    assert.equal(user.name, "Ada Lovelace");
    assert.equal(user.email, "ada@example.com");
    assert.equal(user.creditCents, 0);
    assert.equal(typeof user.id, "string");
    assert.deepEqual(getUser(user.id), user);
  });

  it("creates a user with an opening credit", () => {
    const user = createUser({ name: "Grace", email: "grace@example.com", creditCents: 500 });
    assert.equal(user.creditCents, 500);
  });

  it("rejects missing names and bad emails", () => {
    assert.throws(() => createUser({ name: "   ", email: "ada@example.com" }), /name is required/);
    assert.throws(() => createUser({ name: "Ada", email: "not-an-email" }), /email is invalid/);
  });

  it("returns undefined for unknown users", () => {
    assert.equal(getUser("missing"), undefined);
  });

  it("updates name and email", () => {
    const user = createUser({ name: "Ada", email: "ada@example.com" });
    const updated = updateUser(user.id, { name: " Ada Byron ", email: "BYRON@example.com" });
    assert.equal(updated.name, "Ada Byron");
    assert.equal(updated.email, "byron@example.com");
    assert.equal(updateUser(user.id, {}).name, "Ada Byron");
  });

  it("validates update patches", () => {
    const user = createUser({ name: "Ada", email: "ada@example.com" });
    assert.throws(() => updateUser(user.id, { name: " " }), /name is required/);
    assert.throws(() => updateUser(user.id, { email: "nope" }), /email is invalid/);
    assert.throws(() => updateUser("missing", { name: "X" }), /user not found/);
  });

  it("adds store credit", () => {
    const user = createUser({ name: "Ada", email: "ada@example.com", creditCents: 100 });
    assert.equal(addCredit(user.id, 250).creditCents, 350);
    assert.throws(() => addCredit("missing", 10), /user not found/);
  });
});
