import type { Timestamp } from "firebase/firestore";
import type { RoleToken } from "./roles";

export type * from "./roles";
export { ROLES, roleLabel, isRoleToken, isAdmin, isDoctor, isFamilyUser, isStaff, homeRouteFor } from "./roles";

// ---------- accounts ----------
export interface Account {
  id: string;
  email: string;
  role: RoleToken;
  name: string;
  /** Only set when role is the family-user token. Equals the account's UID. */
  familyId?: string;
  passwordChanged: boolean;
  createdAt: Timestamp;
  createdBy: string;
}

// ---------- subscriptions ----------
export type SubscriptionStatus = "active" | "expired" | "inactive";

/** Allowed durations for initial subscription and extensions. Strict whitelist. */
export const ALLOWED_MONTHS = [2, 4, 6, 12] as const;
export type AllowedMonths = (typeof ALLOWED_MONTHS)[number];

export interface SubscriptionExtension {
  addedMonths: AllowedMonths;
  addedBy: string;
  addedAt: Timestamp;
  newEndDate: Timestamp;
}

export interface Subscription {
  id: string;
  familyId: string;
  status: SubscriptionStatus;
  subscriptionStart: Timestamp;
  subscriptionEnd: Timestamp;
  history: SubscriptionExtension[];
}

// ---------- family members ----------
export type Gender = "male" | "female" | "other";
export type Relation = "self" | "spouse" | "child" | "parent" | "other";

export interface FamilyMember {
  id: string;
  familyId: string;
  name: string;
  /** Stored as ISO date string (YYYY-MM-DD) for portability. */
  dob: string;
  gender: Gender;
  relation: Relation;
  /** SHA-256 hex digest of the 4-digit PIN. NEVER plaintext. */
  pin: string;
  pinChanged: boolean;
  isActive: boolean;
  createdAt: Timestamp;
}

// ---------- consultations ----------
export type ConsultationType = "first" | "followup";
export type ImprovementStatus =
  | "worse"
  | "same"
  | "slightly_better"
  | "much_better"
  | "cured";

export interface Prescription {
  remedy: string;
  potency: string;
  repetition: string;
  notes: string;
  /** ISO date string (YYYY-MM-DD). */
  nextFollowUp: string;
}

export interface Consultation {
  id: string;
  memberId: string;
  familyId: string;
  doctorId: string;
  date: Timestamp;
  type: ConsultationType;

  // First-visit fields (required when type=first)
  chiefComplaint: string;
  duration: string;
  modalities: string;
  concomitants: string;

  // Follow-up fields (required when type=followup, except newSymptoms)
  changes?: string;
  newSymptoms?: string;
  improvementStatus?: ImprovementStatus;

  prescription: Prescription;

  status: "complete";
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// ---------- audit logs ----------
export type AuditAction =
  | "account.create"
  | "account.update"
  | "account.delete"
  | "account.passwordReset"
  | "subscription.extend"
  | "member.create"
  | "member.update"
  | "member.softDelete"
  | "member.hardDelete"
  | "member.pinReset";

export type AuditTargetType =
  | "account"
  | "subscription"
  | "familyMember"
  | "consultation";

export interface AuditLog {
  id: string;
  action: AuditAction;
  performedBy: { uid: string; name: string };
  targetId: string;
  targetType: AuditTargetType;
  timestamp: Timestamp;
  snapshot?: Record<string, unknown>;
}

// ---------- callable function payloads ----------
export interface CreateUserAccountInput {
  email: string;
  password: string;
  name: string;
  role: RoleToken;
  /** Required only when creating a family-user account. */
  initialMonths?: AllowedMonths;
}

export interface CreateUserAccountOutput {
  uid: string;
}

export interface DeleteUserAccountInput {
  uid: string;
}

export interface UpdateAccountInput {
  uid: string;
  name?: string;
  email?: string;
  role?: RoleToken;
  /** When provided, sets a new temporary password and resets passwordChanged. */
  newTemporaryPassword?: string;
}

export interface ExtendSubscriptionInput {
  familyId: string;
  months: AllowedMonths;
}

export type MemberAction =
  | { kind: "create"; familyId: string; name: string; dob: string; gender: Gender; relation: Relation }
  | { kind: "update"; memberId: string; name?: string; dob?: string; gender?: Gender; relation?: Relation }
  | { kind: "resetPin"; memberId: string }
  | { kind: "softDelete"; memberId: string }
  | { kind: "hardDelete"; memberId: string };

export interface ManageFamilyMemberInput {
  action: MemberAction;
}
