import { randomUUID } from "node:crypto";
import { isEmail, isNonEmptyString } from "../lib/validate.ts";
import { formatMoney } from "../lib/format.ts";

export interface User {
  id: string;
  name: string;
  email: string;
  creditCents: number;
}

const users = new Map<string, User>();

export function createUser(input: { name: string; email: string; creditCents?: number }): User {
  // TODO: replace the in-memory map with the persistence layer
  if (!isNonEmptyString(input.name)) {
    throw new Error("name is required");
  }
  if (!isEmail(input.email)) {
    throw new Error("email is invalid");
  }
  const user: User = {
    id: randomUUID(),
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    creditCents: input.creditCents ?? 0,
  };
  users.set(user.id, user);
  return user;
}

export function getUser(id: string): User | undefined {
  return users.get(id);
}

function requireUser(id: string): User {
  const user = getUser(id);
  if (user === undefined) {
    throw new Error("user not found");
  }
  return user;
}

export function updateUser(id: string, patch: { name?: string; email?: string }): User {
  const user = requireUser(id);
  if (patch.name !== undefined) {
    if (!isNonEmptyString(patch.name)) {
      throw new Error("name is required");
    }
    user.name = patch.name.trim();
  }
  if (patch.email !== undefined) {
    const nextEmail = patch.email.trim().toLowerCase();
    if (!isEmail(nextEmail)) {
      throw new Error("email is invalid");
    }
    user.email = nextEmail;
  }
  return user;
}

export function addCredit(id: string, cents: number): User {
  const user = requireUser(id);
  const previous = user.creditCents;
  user.creditCents = user.creditCents + cents;
  return user;
}

export function resetUsers(): void {
  users.clear();
}
