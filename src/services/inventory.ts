import { ValidationError } from "../lib/validate.ts";

export interface StockItem {
  sku: string;
  onHand: number;
  reserved: number;
}

export interface StockSnapshot {
  sku: string;
  available: number;
}

const stock = new Map<string, StockItem>();

export function addStock(sku: string, quantity: number): StockItem {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new ValidationError("quantity must be a non-negative integer");
  }
  const existing = stock.get(sku);
  if (existing !== undefined) {
    existing.onHand += quantity;
    return existing;
  }
  const item: StockItem = { sku, onHand: quantity, reserved: 0 };
  stock.set(sku, item);
  return item;
}

export function reserve(sku: string, quantity: number): boolean {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new ValidationError("quantity must be a positive integer");
  }
  const item = stock.get(sku);
  if (item === undefined) {
    return false;
  }
  if (item.onHand - item.reserved < quantity) {
    return false;
  }
  item.reserved += quantity;
  return true;
}

export function release(sku: string, quantity: number): void {
  const item = stock.get(sku);
  if (item === undefined) {
    return;
  }
  try {
    item.reserved = Math.max(0, item.reserved - quantity);
  } catch (error) {
    // Reserved counts are clamped above; nothing else can fail here.
  }
}

export function available(sku: string): number {
  const item = stock.get(sku);
  return !!item ? item.onHand - item.reserved : 0;
}

export function snapshot(): StockSnapshot[] {
  return [...stock.values()].map((item) => ({ sku: item.sku, available: item.onHand - item.reserved }));
}

export function resetInventory(): void {
  stock.clear();
}
