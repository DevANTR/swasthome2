import { describe, expect, it } from "vitest";
import {
  addMonths,
  computeNewEndDate,
  daysUntil,
  deriveStatus,
  isAllowedMonths,
  isExpiringWithin,
} from "./subscription";

describe("isAllowedMonths", () => {
  it("accepts only 2, 4, 6, 12", () => {
    expect(isAllowedMonths(2)).toBe(true);
    expect(isAllowedMonths(4)).toBe(true);
    expect(isAllowedMonths(6)).toBe(true);
    expect(isAllowedMonths(12)).toBe(true);
  });

  it("rejects everything else", () => {
    for (const v of [0, 1, 3, 5, 7, 8, 11, 13, 24, "2", null, undefined, NaN]) {
      expect(isAllowedMonths(v)).toBe(false);
    }
  });
});

describe("addMonths", () => {
  it("adds full months", () => {
    const out = addMonths(new Date("2026-01-15T00:00:00Z"), 2);
    expect(out.getUTCMonth()).toBe(2); // March (0-indexed)
  });
});

describe("deriveStatus", () => {
  const now = new Date("2026-04-29T12:00:00Z");
  it("returns active when end > now", () => {
    expect(deriveStatus(new Date("2026-05-01T00:00:00Z"), now)).toBe("active");
  });
  it("returns expired when end < now", () => {
    expect(deriveStatus(new Date("2026-04-28T00:00:00Z"), now)).toBe("expired");
  });
});

describe("isExpiringWithin", () => {
  const now = new Date("2026-04-29T12:00:00Z");
  it("flags subscriptions ending within window", () => {
    const end = new Date("2026-05-15T12:00:00Z"); // 16 days
    expect(isExpiringWithin(end, 30, now)).toBe(true);
    expect(isExpiringWithin(end, 10, now)).toBe(false);
  });
  it("does not flag already-expired subscriptions", () => {
    const end = new Date("2026-04-28T12:00:00Z");
    expect(isExpiringWithin(end, 30, now)).toBe(false);
  });
});

describe("daysUntil", () => {
  const now = new Date("2026-04-29T12:00:00Z");
  it("computes positive days for future", () => {
    expect(daysUntil(new Date("2026-04-30T12:00:00Z"), now)).toBe(1);
  });
});

describe("computeNewEndDate", () => {
  const now = new Date("2026-04-29T12:00:00Z");
  it("extends from current end when end is in the future", () => {
    const currentEnd = new Date("2026-06-01T00:00:00Z");
    const newEnd = computeNewEndDate(currentEnd, 4, now);
    expect(newEnd.getUTCFullYear()).toBe(2026);
    expect(newEnd.getUTCMonth()).toBe(9); // October
  });
  it("extends from now when current end is in the past (defensive)", () => {
    const currentEnd = new Date("2026-01-01T00:00:00Z");
    const newEnd = computeNewEndDate(currentEnd, 2, now);
    expect(newEnd.getUTCMonth()).toBe(5); // June (29 April + 2 months)
  });
});
