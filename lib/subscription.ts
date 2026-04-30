import type { AllowedMonths, Subscription, SubscriptionStatus } from "@/types";
import { ALLOWED_MONTHS } from "@/types";

/**
 * Whitelist guard for subscription durations. Both initial duration and
 * extensions must be one of {2, 4, 6, 12} months — enforced both client-side
 * AND server-side (Cloud Functions).
 */
export function isAllowedMonths(value: unknown): value is AllowedMonths {
  return (ALLOWED_MONTHS as readonly number[]).includes(value as number);
}

/** Add `months` calendar months to a Date, preserving day-of-month where possible. */
export function addMonths(base: Date, months: number): Date {
  const d = new Date(base.getTime());
  const targetMonth = d.getMonth() + months;
  d.setMonth(targetMonth);
  return d;
}

/**
 * Status derived from {@link Subscription.subscriptionEnd} relative to now.
 * The cached `status` field is updated by Cloud Functions on writes; this
 * helper exists so the UI can re-derive without waiting for a write.
 */
export function deriveStatus(end: Date, now: Date = new Date()): SubscriptionStatus {
  return now.getTime() > end.getTime() ? "expired" : "active";
}

export function daysUntil(end: Date, now: Date = new Date()): number {
  const ms = end.getTime() - now.getTime();
  return Math.ceil(ms / 86_400_000);
}

export function isExpiringWithin(end: Date, days: number, now: Date = new Date()): boolean {
  const remaining = daysUntil(end, now);
  return remaining > 0 && remaining <= days;
}

/**
 * Given the current subscription end date and an extension in months, returns
 * the new end date. The extension is added to the CURRENT END (per spec) —
 * NOT from today — so unused time is never lost.
 */
export function computeNewEndDate(
  currentEnd: Date,
  months: AllowedMonths,
  now: Date = new Date(),
): Date {
  // If somehow currentEnd is in the past, extend from now instead so the user
  // gets the full benefit of their renewal. (Defensive — should not happen in
  // normal flow because admins extend before expiry.)
  const base = currentEnd.getTime() > now.getTime() ? currentEnd : now;
  return addMonths(base, months);
}

export function subscriptionToJSDate(
  s: Pick<Subscription, "subscriptionEnd">,
): Date {
  return s.subscriptionEnd.toDate();
}
