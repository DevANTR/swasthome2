import { isRoleToken, SUPER_ADMIN_EMAIL, type RoleToken } from "./roles";

export const ALLOWED_MONTHS = [2, 4, 6, 12] as const;
export type AllowedMonths = (typeof ALLOWED_MONTHS)[number];

export function isAllowedMonths(value: unknown): value is AllowedMonths {
  return (ALLOWED_MONTHS as readonly number[]).includes(value as number);
}

export function isNonEmptyString(value: unknown, max = 256): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function isStrongPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= 8 && value.length <= 128;
}

export interface CreateAccountPayload {
  email: string;
  password: string;
  name: string;
  role: RoleToken;
  initialMonths?: AllowedMonths;
}

export function validateCreateAccount(input: unknown): CreateAccountPayload {
  if (!input || typeof input !== "object") {
    throw new Error("Invalid payload.");
  }
  const i = input as Record<string, unknown>;
  if (!isValidEmail(i.email)) throw new Error("Invalid email.");
  if (!isStrongPassword(i.password)) {
    throw new Error("Password must be at least 8 characters.");
  }
  if (!isNonEmptyString(i.name)) throw new Error("Name is required.");
  if (!isRoleToken(i.role)) throw new Error("Invalid role.");
  // Family-user accounts must include a valid initialMonths value.
  if (i.role === "swh_kin_9z") {
    if (!isAllowedMonths(i.initialMonths)) {
      throw new Error("initialMonths must be one of 2, 4, 6, or 12.");
    }
  } else if (i.initialMonths !== undefined) {
    throw new Error("initialMonths is only allowed for family accounts.");
  }
  return {
    email: i.email,
    password: i.password,
    name: i.name.trim(),
    role: i.role,
    initialMonths: i.initialMonths as AllowedMonths | undefined,
  };
}

export function validateMonthsOnly(value: unknown): AllowedMonths {
  if (!isAllowedMonths(value)) {
    throw new Error("months must be one of 2, 4, 6, or 12.");
  }
  return value;
}

export function isProtectedSuperAdminEmail(email: string | undefined): boolean {
  return email === SUPER_ADMIN_EMAIL;
}

/**
 * Pure helper used by tests: given the doc data of an account being deleted,
 * decide whether the request is allowed.
 */
export function ensureSuperAdminProtection(
  accountEmail: string | undefined,
  intent: "delete" | "modify-role" | "modify-email",
): void {
  if (!isProtectedSuperAdminEmail(accountEmail)) return;
  if (intent === "delete") {
    throw new Error("The Super Admin account cannot be deleted.");
  }
  if (intent === "modify-role" || intent === "modify-email") {
    throw new Error("The Super Admin's role and email are immutable.");
  }
}
