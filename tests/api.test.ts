import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { handleRequest, type ApiResponse } from "../src/api.ts";
import { loadConfig } from "../src/config.ts";
import { resetInventory } from "../src/services/inventory.ts";
import { resetOrders } from "../src/services/orders.ts";
import { resetUsers } from "../src/services/users.ts";

function createUser(): { id: string } {
  const response = handleRequest({ method: "POST", path: "/api/users", body: { name: "Ada", email: "ada@example.com" } });
  assert.equal(response.status, 201);
  return response.body as { id: string };
}

function expectStatus(response: ApiResponse, status: number): unknown {
  assert.equal(response.status, status, JSON.stringify(response.body));
  return response.body;
}

describe("api handler", () => {
  beforeEach(() => {
    resetUsers();
    resetInventory();
    resetOrders();
  });

  it("answers health checks", () => {
    const body = expectStatus(handleRequest({ method: "GET", path: "/health" }), 200) as { ok: boolean; status: string };
    assert.equal(body.ok, true);
    assert.equal(body.status, "Pending");
  });

  it("returns 404 for unknown routes", () => {
    expectStatus(handleRequest({ method: "GET", path: "/nope" }), 404);
    expectStatus(handleRequest({ method: "GET", path: "/api" }), 404);
    expectStatus(handleRequest({ method: "DELETE", path: "/api/users" }), 404);
    expectStatus(handleRequest({ method: "GET", path: "/api/users/only-id/extra" }), 404);
    expectStatus(handleRequest({ method: "POST", path: "/api/stock" }), 400);
    expectStatus(handleRequest({ method: "DELETE", path: "/api/stock" }), 404);
    expectStatus(handleRequest({ method: "DELETE", path: "/api/orders" }), 404);
    expectStatus(handleRequest({ method: "GET", path: "/api/orders/abc/other" }), 404);
  });

  it("creates, reads, patches and credits users", () => {
    const created = createUser();
    expectStatus(handleRequest({ method: "GET", path: `/api/users/${created.id}` }), 200);
    expectStatus(handleRequest({ method: "GET", path: "/api/users/missing" }), 404);
    const patched = expectStatus(handleRequest({ method: "PATCH", path: `/api/users/${created.id}`, body: { name: "Ada B" } }), 200) as { name: string };
    assert.equal(patched.name, "Ada B");
    const credited = expectStatus(handleRequest({ method: "POST", path: `/api/users/${created.id}/credit`, body: { cents: 500 } }), 200) as { creditCents: number };
    assert.equal(credited.creditCents, 500);
    expectStatus(handleRequest({ method: "POST", path: "/api/users", body: { name: "", email: "ada@example.com" } }), 422);
    expectStatus(handleRequest({ method: "POST", path: "/api/users", body: null }), 422);
    expectStatus(handleRequest({ method: "PATCH", path: "/api/users/missing", body: { name: "X" } }), 422);
  });

  it("grabs stock and reads availability", () => {
    expectStatus(handleRequest({ method: "POST", path: "/api/stock", body: { sku: "MUG", quantity: 4 } }), 201);
    const list = expectStatus(handleRequest({ method: "GET", path: "/api/stock" }), 200) as unknown[];
    assert.equal(list.length, 1);
    const one = expectStatus(handleRequest({ method: "GET", path: "/api/stock/MUG" }), 200) as { available: number };
    assert.equal(one.available, 4);
  });

  it("maps validation errors from the inventory service to 400", () => {
    expectStatus(handleRequest({ method: "POST", path: "/api/stock", body: { sku: "MUG", quantity: -2 } }), 400);
  });

  it("books, pays, ships and cancels orders", () => {
    const user = createUser();
    expectStatus(handleRequest({ method: "POST", path: "/api/stock", body: { sku: "MUG", quantity: 10 } }), 201);

    const created = expectStatus(
      handleRequest({
        method: "POST",
        path: "/api/orders",
        body: { userId: user.id, lines: [{ sku: "MUG", unitPriceCents: 1000, quantity: 2, category: "standard" }], rules: { member: true, freeShippingThresholdCents: 5000 } },
      }),
      201,
    ) as { id: string; totalCents: number; label: string; statusLabel: string };
    assert.equal(created.statusLabel, "Pending");
    assert.match(created.label, /ORD-1/);

    expectStatus(handleRequest({ method: "GET", path: `/api/orders/${created.id}` }), 200);
    expectStatus(handleRequest({ method: "GET", path: "/api/orders/missing" }), 404);
    expectStatus(handleRequest({ method: "POST", path: `/api/orders/${created.id}/pay`, body: {} }), 200);
    expectStatus(handleRequest({ method: "POST", path: `/api/orders/${created.id}/ship`, body: {} }), 200);
    expectStatus(handleRequest({ method: "POST", path: `/api/orders/${created.id}/cancel`, body: {} }), 422);

    const second = expectStatus(
      handleRequest({
        method: "POST",
        path: "/api/orders",
        body: { userId: user.id, lines: [{ sku: "MUG", unitPriceCents: 1000, quantity: 1, category: "standard" }] },
      }),
      201,
    ) as { id: string };
    expectStatus(handleRequest({ method: "POST", path: `/api/orders/${second.id}/cancel`, body: {} }), 200);
  });

  it("accepts orders without explicit rules and rejects unknown users", () => {
    const user = createUser();
    expectStatus(handleRequest({ method: "POST", path: "/api/stock", body: { sku: "MUG", quantity: 2 } }), 201);
    expectStatus(
      handleRequest({
        method: "POST",
        path: "/api/orders",
        body: { userId: user.id, lines: [{ sku: "MUG", unitPriceCents: 100, quantity: 1, category: "standard" }] },
      }),
      201,
    );
    expectStatus(
      handleRequest({
        method: "POST",
        path: "/api/orders",
        body: { userId: "missing", lines: [{ sku: "MUG", unitPriceCents: 100, quantity: 1, category: "standard" }] },
      }),
      422,
    );
  });

  it("loads configuration from the environment", () => {
    assert.deepEqual(loadConfig({}), {
      port: 3000,
      env: "development",
      currency: "USD",
      adminPassword: "not-a-real-password-just-a-seed",
    });
    const config = loadConfig({ PORT: "8080", NODE_ENV: "test", CURRENCY: "EUR" });
    assert.equal(config.port, 8080);
    assert.equal(config.env, "test");
    assert.equal(config.currency, "EUR");
  });
});
