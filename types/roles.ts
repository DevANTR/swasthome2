/**
 * Role tokens — opaque, non-obvious values stored in Firestore.
 *
 * The product spec describes roles as `admin | doctor | labTech | receptionist | user`.
 * To make the role values harder to spoof or tinker with from outside the app
 * (e.g. someone editing their own `accounts` doc client-side, a leaked rule,
 * or an attacker guessing string literals), we store opaque tokens on disk
 * and only render human-friendly labels in the UI.
 *
 * RULES:
 *   - Firestore docs, security rules, and Cloud Functions ONLY use the tokens.
 *   - UI components ONLY use {@link roleLabel} to render names to humans.
 *   - Never log the mapping or expose tokens in user-visible text.
 *
 * Changing a token is a breaking change requiring a Firestore migration.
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

const TOKEN_TO_LABEL: Record<RoleToken, string> = {
  [ROLES.admin]: "Admin",
  [ROLES.doctor]: "Doctor",
  [ROLES.labTech]: "Lab Technician",
  [ROLES.receptionist]: "Receptionist",
  [ROLES.user]: "Family",
};

const TOKEN_SET: ReadonlySet<string> = new Set(Object.values(ROLES));

const STAFF_TOKENS: ReadonlySet<RoleToken> = new Set([
  ROLES.admin,
  ROLES.doctor,
  ROLES.labTech,
  ROLES.receptionist,
]);

export function roleLabel(token: RoleToken | string | undefined | null): string {
  if (!token) return "Unknown";
  return TOKEN_TO_LABEL[token as RoleToken] ?? "Unknown";
}

export function isRoleToken(value: unknown): value is RoleToken {
  return typeof value === "string" && TOKEN_SET.has(value);
}

export function isAdmin(token: string | undefined | null): boolean {
  return token === ROLES.admin;
}

export function isDoctor(token: string | undefined | null): boolean {
  return token === ROLES.doctor;
}

export function isFamilyUser(token: string | undefined | null): boolean {
  return token === ROLES.user;
}

export function isStaff(token: string | undefined | null): token is RoleToken {
  return typeof token === "string" && STAFF_TOKENS.has(token as RoleToken);
}

/**
 * Default landing route by role token. Used post-login.
 */
export function homeRouteFor(token: string | undefined | null): string {
  switch (token) {
    case ROLES.admin:
      return "/admin";
    case ROLES.doctor:
      return "/doctor";
    case ROLES.user:
      return "/family";
    case ROLES.labTech:
    case ROLES.receptionist:
      // Reserved for Phase 2 — fall back to login page until those dashboards exist.
      return "/login?notice=role-not-yet-enabled";
    default:
      return "/login?notice=unknown-role";
  }
}
