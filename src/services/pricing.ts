import { ValidationError } from "../lib/validate.ts";

export type LineCategory = "standard" | "sale" | "digital";

export interface CartLine {
  sku: string;
  unitPriceCents: number;
  quantity: number;
  category: LineCategory;
}

export interface PricingRules {
  member: boolean;
  couponCode?: string;
  freeShippingThresholdCents: number;
}

export interface Totals {
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
}

export const MEMBER_DISCOUNT_RATE = 0.05;
export const BASE_SHIPPING_CENTS = 599;
export const SALE_MARKDOWN_RATE = 0.1;

const COUPONS: Record<string, number> = {
  NIGHT10: 0.1,
  SHIFT20: 0.2,
};

const UNKNOWN_COUPON = "unknown coupon code";

export function lineTotal(line: CartLine): number {
  return line.unitPriceCents * line.quantity;
}

export function couponRate(couponCode: string): number | undefined {
  return COUPONS[couponCode.toUpperCase()];
}

/**
 * Price a cart: markdowns on sale lines, member and coupon discounts, then
 * shipping (free for all-digital carts or carts above the threshold).
 */
export function computeTotal(lines: CartLine[], rules: PricingRules): Totals {
  let subtotalCents = 0;
  let activeUnits = 0;
  let digitalUnits = 0;

  for (const line of lines) {
    if (line.quantity <= 0) {
      continue;
    }
    let price = lineTotal(line);
    if (line.category === "sale") {
      price = Math.round(price * (1 - SALE_MARKDOWN_RATE));
    } else if (line.category === "digital") {
      digitalUnits += line.quantity;
    }
    activeUnits += line.quantity;
    subtotalCents += price;
  }

  let discountCents = 0;
  if (rules.member) {
    discountCents += Math.round(subtotalCents * MEMBER_DISCOUNT_RATE);
  }
  if (rules.couponCode !== undefined && rules.couponCode.length > 0) {
    const rate = couponRate(rules.couponCode);
    if (rate === undefined) {
      throw new ValidationError(UNKNOWN_COUPON);
    }
    discountCents += Math.round(subtotalCents * rate);
  }
  discountCents = Math.min(discountCents, subtotalCents);

  const afterDiscount = subtotalCents - discountCents;
  let shippingCents = 0;
  const allDigital = activeUnits > 0 && digitalUnits === activeUnits;
  if (allDigital) {
    shippingCents = 0;
  } else if (afterDiscount >= rules.freeShippingThresholdCents) {
    shippingCents = 0;
  } else if (rules.member) {
    shippingCents = Math.round(BASE_SHIPPING_CENTS / 2);
  } else {
    shippingCents = BASE_SHIPPING_CENTS;
  }

  return {
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents: afterDiscount + shippingCents,
  };
}
