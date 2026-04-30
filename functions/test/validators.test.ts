import { describe, expect, it } from "vitest";
import {
  ALLOWED_MONTHS,
  ensureSuperAdminProtection,
  isAllowedMonths,
  isProtectedSuperAdminEmail,
  isStrongPassword,
  isValidEmail,
  validateCreateAccount,
  validateMonthsOnly,
} from "../src/validators";
import { ROLES } from "../src/roles";

describe("isAllowedMonths", () => {
  it("accepts only the whitelist", () => {
    expect(ALLOWED_MONTHS).toEqual([2, 4, 6, 12]);
    for (const m of ALLOWED_MONTHS) expect(isAllowedMonths(m)).toBe(true);
    for (const v of [0, 1, 3, 5, 7, 11, 13, 24, "2", null]) {
      expect(isAllowedMonths(v)).toBe(false);
    }
  });
});

describe("validateMonthsOnly", () => {
  it("returns the value when valid", () => {
    expect(validateMonthsOnly(6)).toBe(6);
  });
  it("throws for invalid values", () => {
    expect(() => validateMonthsOnly(3)).toThrow(/2, 4, 6, or 12/);
    expect(() => validateMonthsOnly("2")).toThrow();
  });
});

describe("isValidEmail / isStrongPassword", () => {
  it("rejects malformed emails", () => {
    expect(isValidEmail("bad")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("a@b.c")).toBe(true);
  });
  it("requires 8+ char passwords", () => {
    expect(isStrongPassword("short")).toBe(false);
    expect(isStrongPassword("longenough")).toBe(true);
  });
});

describe("validateCreateAccount", () => {
  const base = {
    email: "alice@example.com",
    password: "supersecret",
    name: "Alice",
  };

  it("requires initialMonths for family-user role", () => {
    expect(() =>
      validateCreateAccount({ ...base, role: ROLES.user }),
    ).toThrow(/initialMonths/);
    const ok = validateCreateAccount({
      ...base,
      role: ROLES.user,
      initialMonths: 4,
    });
    expect(ok.role).toBe(ROLES.user);
    expect(ok.initialMonths).toBe(4);
  });

  it("rejects initialMonths for staff roles", () => {
    expect(() =>
      validateCreateAccount({ ...base, role: ROLES.doctor, initialMonths: 2 }),
    ).toThrow(/only allowed for family/);
  });

  it("rejects unknown roles (e.g. plain string 'admin')", () => {
    expect(() => validateCreateAccount({ ...base, role: "admin" })).toThrow(/role/i);
  });

  it("rejects bad emails and weak passwords", () => {
    expect(() =>
      validateCreateAccount({ ...base, email: "bad", role: ROLES.doctor }),
    ).toThrow();
    expect(() =>
      validateCreateAccount({ ...base, password: "x", role: ROLES.doctor }),
    ).toThrow();
  });
});

describe("Super Admin protection", () => {
  it("isProtectedSuperAdminEmail flags the seeded address", () => {
    expect(isProtectedSuperAdminEmail("admin@swasthomeo.com")).toBe(true);
    expect(isProtectedSuperAdminEmail("other@swasthomeo.com")).toBe(false);
    expect(isProtectedSuperAdminEmail(undefined)).toBe(false);
  });

  it("ensureSuperAdminProtection blocks delete and role/email mutation for the seeded admin", () => {
    expect(() =>
      ensureSuperAdminProtection("admin@swasthomeo.com", "delete"),
    ).toThrow(/cannot be deleted/);
    expect(() =>
      ensureSuperAdminProtection("admin@swasthomeo.com", "modify-role"),
    ).toThrow(/immutable/);
    expect(() =>
      ensureSuperAdminProtection("admin@swasthomeo.com", "modify-email"),
    ).toThrow(/immutable/);
  });

  it("ensureSuperAdminProtection allows operations on other accounts", () => {
    expect(() =>
      ensureSuperAdminProtection("other@example.com", "delete"),
    ).not.toThrow();
    expect(() =>
      ensureSuperAdminProtection(undefined, "modify-role"),
    ).not.toThrow();
  });
});
