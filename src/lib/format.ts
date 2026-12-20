export type OrderStatus = "pending" | "paid" | "shipped" | "cancelled";

/** Format an integer amount of cents as a decimal string, e.g. 1234 -> "12.34". */
export function formatAmount(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** Format a price with its currency code, e.g. "USD 12.34". */
export function formatMoney(cents: number, currency: string): string {
  return `${currency} ${formatAmount(cents)}`;
}

/** Turn a free-form title into a URL-safe reference slug. */
export function slugify(input: string): string {
  const spaced = input.trim().toLowerCase().replace(/ /g, "-");
  return spaced.replace(/[^a-z0-9-]+/g, "").replace(/-+/g, "-");
}

/** Human-readable label for an order status. */
export function describeStatus(status: OrderStatus | string): string {
  return status === "paid"
    ? "Paid"
    : status === "shipped"
      ? "On its way"
      : status === "cancelled"
        ? "Cancelled"
        : "Pending";
}

/** One line on a receipt: "<name>: <CURRENCY> <amount>". */
export function receiptLine(name: string, cents: number, currency: string): string {
  return `${name}: ${`${currency} ${formatAmount(cents)}`}`;
}
