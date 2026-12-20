import { ValidationError } from "./lib/validate.ts";
import { describeStatus, describeStatus as statusLabel } from "./lib/format.ts";
import { addStock, available, snapshot } from "./services/inventory.ts";
import { cancelOrder, describeOrder, getOrder, markPaid, markShipped, placeOrder } from "./services/orders.ts";
import type { CartLine, PricingRules } from "./services/pricing.ts";
import { addCredit, createUser, getUser, updateUser } from "./services/users.ts";

export interface ApiRequest {
  method: string;
  path: string;
  body?: unknown;
}

export interface ApiResponse {
  status: number;
  body: unknown;
}

function asRecord(body: unknown): Record<string, unknown> {
  if (typeof body !== "object" || body === null) {
    return {};
  }
  return body as Record<string, unknown>;
}

function errorResponse(status: number, message: string): ApiResponse {
  return { status, body: { error: message } };
}

function handleUsers(method: string, segments: string[], body: Record<string, unknown>): ApiResponse {
  if (method === "POST" && segments.length === 1) {
    const user = createUser({
      name: String(body.name ?? ""),
      email: String(body.email ?? ""),
      creditCents: typeof body.creditCents === "number" ? body.creditCents : undefined,
    });
    return { status: 201, body: user };
  }
  const id = segments[1];
  if (id === undefined) {
    return errorResponse(404, "route not found");
  }
  if (method === "GET" && segments.length === 2) {
    const user = getUser(id);
    return user ? { status: 200, body: user } : errorResponse(404, "user not found");
  }
  if (method === "PATCH" && segments.length === 2) {
    const patch: { name?: string; email?: string } = {};
    if (typeof body.name === "string") patch.name = body.name;
    if (typeof body.email === "string") patch.email = body.email;
    return { status: 200, body: updateUser(id, patch) };
  }
  if (method === "POST" && segments.length === 3 && segments[2] === "credit") {
    return { status: 200, body: addCredit(id, Number(body.cents)) };
  }
  return errorResponse(404, "route not found");
}

function handleStock(method: string, segments: string[], body: Record<string, unknown>): ApiResponse {
  if (method === "GET" && segments.length === 1) {
    return { status: 200, body: snapshot() };
  }
  if (method === "POST" && segments.length === 1) {
    return { status: 201, body: addStock(String(body.sku ?? ""), Number(body.quantity)) };
  }
  if (method === "GET" && segments.length === 2) {
    return { status: 200, body: { sku: segments[1], available: available(segments[1]) } };
  }
  return errorResponse(404, "route not found");
}

function handleOrders(method: string, segments: string[], body: Record<string, unknown>): ApiResponse {
  if (method === "POST" && segments.length === 1) {
    const lines = Array.isArray(body.lines) ? (body.lines as CartLine[]) : [];
    const rules = (asRecord(body.rules).member === undefined
      ? { member: false, freeShippingThresholdCents: 5000 }
      : body.rules) as PricingRules;
    const order = placeOrder(String(body.userId ?? ""), lines, rules);
    return { status: 201, body: { ...order, label: describeOrder(order, "USD"), statusLabel: statusLabel(order.status) } };
  }
  const id = segments[1];
  if (id === undefined) {
    return errorResponse(404, "route not found");
  }
  if (method === "GET" && segments.length === 2) {
    const order = getOrder(id);
    return order ? { status: 200, body: order } : errorResponse(404, "order not found");
  }
  if (method === "POST" && segments.length === 3) {
    if (segments[2] === "pay") return { status: 200, body: markPaid(id) };
    if (segments[2] === "ship") return { status: 200, body: markShipped(id) };
    if (segments[2] === "cancel") return { status: 200, body: cancelOrder(id) };
  }
  return errorResponse(404, "route not found");
}

/**
 * Pure request handler used by both the HTTP server and the test-suite.
 * Paths look like "/api/users/<id>/credit"; the "/api" prefix is optional.
 */
export function handleRequest(request: ApiRequest): ApiResponse {
  const cleanPath = (request.path.split("?")[0] ?? "").replace(/^\/api(?=\/|$)/, "");
  const segments = cleanPath.split("/").filter(Boolean).map(decodeURIComponent);
  const body = asRecord(request.body);
  const method = request.method.toUpperCase();

  try {
    if (method === "GET" && segments.length === 1 && segments[0] === "health") {
      return { status: 200, body: { ok: true, status: describeStatus("pending") } };
    }
    if (segments[0] === "users") {
      return handleUsers(method, segments, body);
    }
    if (segments[0] === "stock") {
      return handleStock(method, segments, body);
    }
    if (segments[0] === "orders") {
      return handleOrders(method, segments, body);
    }
    return errorResponse(404, "route not found");
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(400, error.message);
    }
    if (error instanceof Error) {
      return errorResponse(422, error.message);
    }
    return errorResponse(500, "internal error");
  }
}
