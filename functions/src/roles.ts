/**
 * MIRROR of /types/roles.ts — must stay in sync.
 *
 * The functions package is a separate Cloud Functions deployment so it cannot
 * import from `@/types`. Whenever the canonical token list changes, update
 * BOTH this file AND firestore.rules.
 */
export const ROLES = {
  admin: "swh_steward_5x",
  doctor: "swh_clinician_3p",
  labTech: "swh_labwright_7q",
  receptionist: "swh_concierge_4m",
  user: "swh_kin_9z",
} as const;

export type RoleKey = keyof typeof ROLES;
export type RoleToken = (typeof ROLES)[RoleKey];

const TOKEN_SET: ReadonlySet<string> = new Set(Object.values(ROLES));

export function isRoleToken(value: unknown): value is RoleToken {
  return typeof value === "string" && TOKEN_SET.has(value);
}

export const SUPER_ADMIN_EMAIL = "admin@swasthomeo.com";
