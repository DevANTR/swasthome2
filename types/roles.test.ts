import { describe, expect, it } from "vitest";
import {
  ROLES,
  homeRouteFor,
  isAdmin,
  isDoctor,
  isFamilyUser,
  isRoleToken,
  isStaff,
  roleLabel,
} from "./roles";

describe("ROLES", () => {
  it("uses opaque, non-obvious values (NOT 'admin'/'doctor'/'user')", () => {
    expect(ROLES.admin).not.toBe("admin");
    expect(ROLES.doctor).not.toBe("doctor");
    expect(ROLES.user).not.toBe("user");
    // Sanity check: every token follows the swh_* convention.
    for (const v of Object.values(ROLES)) {
      expect(v.startsWith("swh_")).toBe(true);
    }
  });

  it("has 5 unique tokens", () => {
    const set = new Set(Object.values(ROLES));
    expect(set.size).toBe(5);
  });
});

describe("isRoleToken", () => {
  it("accepts valid tokens", () => {
    for (const t of Object.values(ROLES)) {
      expect(isRoleToken(t)).toBe(true);
    }
  });
  it("rejects common-looking strings", () => {
    expect(isRoleToken("admin")).toBe(false);
    expect(isRoleToken("doctor")).toBe(false);
    expect(isRoleToken("user")).toBe(false);
    expect(isRoleToken("")).toBe(false);
    expect(isRoleToken(null)).toBe(false);
    expect(isRoleToken(undefined)).toBe(false);
    expect(isRoleToken(42)).toBe(false);
  });
});

describe("type-checking helpers", () => {
  it("isAdmin / isDoctor / isFamilyUser are mutually exclusive", () => {
    expect(isAdmin(ROLES.admin)).toBe(true);
    expect(isAdmin(ROLES.doctor)).toBe(false);
    expect(isDoctor(ROLES.doctor)).toBe(true);
    expect(isFamilyUser(ROLES.user)).toBe(true);
    expect(isFamilyUser(ROLES.doctor)).toBe(false);
  });

  it("isStaff returns true for all four staff tokens", () => {
    expect(isStaff(ROLES.admin)).toBe(true);
    expect(isStaff(ROLES.doctor)).toBe(true);
    expect(isStaff(ROLES.labTech)).toBe(true);
    expect(isStaff(ROLES.receptionist)).toBe(true);
    expect(isStaff(ROLES.user)).toBe(false);
  });
});

describe("roleLabel", () => {
  it("renders human-friendly labels for known tokens", () => {
    expect(roleLabel(ROLES.admin)).toBe("Admin");
    expect(roleLabel(ROLES.doctor)).toBe("Doctor");
    expect(roleLabel(ROLES.user)).toBe("Family");
  });
  it("returns 'Unknown' for unknown tokens", () => {
    expect(roleLabel("admin")).toBe("Unknown");
    expect(roleLabel(undefined)).toBe("Unknown");
  });
});

describe("homeRouteFor", () => {
  it("routes each role to its dashboard", () => {
    expect(homeRouteFor(ROLES.admin)).toBe("/admin");
    expect(homeRouteFor(ROLES.doctor)).toBe("/doctor");
    expect(homeRouteFor(ROLES.user)).toBe("/family");
  });
  it("sends not-yet-built roles back to /login with a notice", () => {
    expect(homeRouteFor(ROLES.labTech)).toContain("/login");
    expect(homeRouteFor(ROLES.receptionist)).toContain("/login");
  });
  it("sends unknown roles back to /login with a notice", () => {
    expect(homeRouteFor("admin")).toContain("/login");
  });
});
