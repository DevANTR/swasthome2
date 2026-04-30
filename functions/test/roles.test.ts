import { describe, expect, it } from "vitest";
import { ROLES, isRoleToken, SUPER_ADMIN_EMAIL } from "../src/roles";

describe("functions/src/roles.ts (mirror)", () => {
  it("matches the canonical token values used by the client + Firestore rules", () => {
    // If you change these, you MUST also change types/roles.ts AND firestore.rules.
    expect(ROLES.admin).toBe("swh_steward_5x");
    expect(ROLES.doctor).toBe("swh_clinician_3p");
    expect(ROLES.labTech).toBe("swh_labwright_7q");
    expect(ROLES.receptionist).toBe("swh_concierge_4m");
    expect(ROLES.user).toBe("swh_kin_9z");
  });

  it("guards against common-looking role strings", () => {
    expect(isRoleToken("admin")).toBe(false);
    expect(isRoleToken("doctor")).toBe(false);
    expect(isRoleToken("user")).toBe(false);
  });

  it("seeded Super Admin email constant", () => {
    expect(SUPER_ADMIN_EMAIL).toBe("admin@swasthomeo.com");
  });
});
