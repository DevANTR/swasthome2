/**
 * Swasthomeo Cloud Functions — privileged operations.
 *
 * Every function here:
 *   1. Verifies the caller has the ADMIN role token from the `accounts` doc
 *      (using the Admin SDK; `request.auth.uid` is the Firebase Auth UID).
 *   2. Validates input strictly (see validators.ts).
 *   3. Performs the privileged work via the Admin SDK.
 *   4. Writes an `auditLogs` entry BEFORE destructive work whenever possible.
 */
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import {
  FieldValue,
  Timestamp,
  getFirestore,
} from "firebase-admin/firestore";
import { onCall, HttpsError, type CallableRequest } from "firebase-functions/v2/https";
import { logger } from "firebase-functions";

import { ROLES, SUPER_ADMIN_EMAIL, isRoleToken, type RoleToken } from "./roles";
import {
  validateCreateAccount,
  validateMonthsOnly,
  ensureSuperAdminProtection,
  isAllowedMonths,
  isNonEmptyString,
  isValidEmail,
  isStrongPassword,
} from "./validators";

initializeApp();
const db = getFirestore();

// ---------- helpers ----------

interface CallerContext {
  uid: string;
  name: string;
  role: RoleToken;
}

async function requireAdmin(req: CallableRequest): Promise<CallerContext> {
  if (!req.auth) throw new HttpsError("unauthenticated", "Sign-in required.");
  const snap = await db.doc(`accounts/${req.auth.uid}`).get();
  if (!snap.exists) {
    throw new HttpsError("permission-denied", "No account profile.");
  }
  const data = snap.data()!;
  if (data.role !== ROLES.admin) {
    throw new HttpsError("permission-denied", "Admin only.");
  }
  return {
    uid: req.auth.uid,
    name: typeof data.name === "string" ? data.name : "Unknown",
    role: data.role,
  };
}

interface AuditInput {
  action: string;
  performedBy: { uid: string; name: string };
  targetId: string;
  targetType: "account" | "subscription" | "familyMember" | "consultation";
  snapshot?: Record<string, unknown>;
}

async function writeAudit(input: AuditInput): Promise<void> {
  await db.collection("auditLogs").add({
    ...input,
    timestamp: FieldValue.serverTimestamp(),
  });
}

function addMonths(base: Date, months: number): Date {
  const d = new Date(base.getTime());
  d.setMonth(d.getMonth() + months);
  return d;
}

// ---------- createUserAccount ----------

export const createUserAccount = onCall(async (req) => {
  const caller = await requireAdmin(req);
  const payload = validateCreateAccount(req.data);

  // Block accidental creation of another account with the protected email.
  if (payload.email === SUPER_ADMIN_EMAIL) {
    throw new HttpsError(
      "already-exists",
      "Reserved email — only the seeded Super Admin may use this address.",
    );
  }

  let userRecord;
  try {
    userRecord = await getAuth().createUser({
      email: payload.email,
      password: payload.password,
      displayName: payload.name,
    });
  } catch (e) {
    logger.error("createUser failed", e);
    throw new HttpsError("internal", e instanceof Error ? e.message : "Auth failure.");
  }

  const uid = userRecord.uid;
  const accountDoc: Record<string, unknown> = {
    email: payload.email,
    role: payload.role,
    name: payload.name,
    passwordChanged: false,
    createdAt: FieldValue.serverTimestamp(),
    createdBy: caller.uid,
  };

  if (payload.role === ROLES.user) {
    accountDoc.familyId = uid;
  }

  await db.doc(`accounts/${uid}`).set(accountDoc);

  if (payload.role === ROLES.user && payload.initialMonths) {
    const start = new Date();
    const end = addMonths(start, payload.initialMonths);
    await db.doc(`subscriptions/${uid}`).set({
      familyId: uid,
      status: "active",
      subscriptionStart: Timestamp.fromDate(start),
      subscriptionEnd: Timestamp.fromDate(end),
      history: [],
    });
  }

  await writeAudit({
    action: "account.create",
    performedBy: { uid: caller.uid, name: caller.name },
    targetId: uid,
    targetType: "account",
    snapshot: { email: payload.email, role: payload.role, name: payload.name },
  });

  return { uid };
});

// ---------- deleteUserAccount ----------

export const deleteUserAccount = onCall(async (req) => {
  const caller = await requireAdmin(req);
  const data = req.data as { uid?: unknown };
  if (typeof data.uid !== "string" || !data.uid) {
    throw new HttpsError("invalid-argument", "uid is required.");
  }
  const targetUid = data.uid;

  const accSnap = await db.doc(`accounts/${targetUid}`).get();
  if (!accSnap.exists) {
    throw new HttpsError("not-found", "Account not found.");
  }
  const acc = accSnap.data()!;

  // GUARD: Super Admin is immune to deletion.
  ensureSuperAdminProtection(acc.email, "delete");

  // Audit BEFORE destruction so we have a record even if any step fails.
  await writeAudit({
    action: "account.delete",
    performedBy: { uid: caller.uid, name: caller.name },
    targetId: targetUid,
    targetType: "account",
    snapshot: { email: acc.email, role: acc.role, name: acc.name },
  });

  // Cascade for family-user accounts: members + consultations + subscription.
  if (acc.role === ROLES.user) {
    const [memberSnap, consSnap] = await Promise.all([
      db.collection("familyMembers").where("familyId", "==", targetUid).get(),
      db.collection("consultations").where("familyId", "==", targetUid).get(),
    ]);
    const batch = db.batch();
    memberSnap.docs.forEach((d) => batch.delete(d.ref));
    consSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(db.doc(`subscriptions/${targetUid}`));
    await batch.commit();
  }
  // For staff: consultations recorded by them are PRESERVED — medical records
  // are never deleted as a side effect of staff deletion.

  await db.doc(`accounts/${targetUid}`).delete();
  try {
    await getAuth().deleteUser(targetUid);
  } catch (e) {
    logger.warn("Auth deleteUser failed (account doc already removed)", e);
  }

  return { ok: true as const };
});

// ---------- updateAccount ----------

export const updateAccount = onCall(async (req) => {
  const caller = await requireAdmin(req);
  const data = req.data as Record<string, unknown>;
  const uid = data.uid;
  if (typeof uid !== "string" || !uid) {
    throw new HttpsError("invalid-argument", "uid is required.");
  }

  const accSnap = await db.doc(`accounts/${uid}`).get();
  if (!accSnap.exists) throw new HttpsError("not-found", "Account not found.");
  const before = accSnap.data()!;

  const updates: Record<string, unknown> = {};
  const authUpdates: { email?: string; password?: string; displayName?: string } = {};

  if (data.name !== undefined) {
    if (!isNonEmptyString(data.name)) {
      throw new HttpsError("invalid-argument", "Invalid name.");
    }
    updates.name = (data.name as string).trim();
    authUpdates.displayName = updates.name as string;
  }

  if (data.email !== undefined) {
    ensureSuperAdminProtection(before.email, "modify-email");
    if (!isValidEmail(data.email)) {
      throw new HttpsError("invalid-argument", "Invalid email.");
    }
    updates.email = data.email;
    authUpdates.email = data.email as string;
  }

  if (data.role !== undefined) {
    ensureSuperAdminProtection(before.email, "modify-role");
    if (!isRoleToken(data.role)) {
      throw new HttpsError("invalid-argument", "Invalid role.");
    }
    updates.role = data.role;
  }

  if (data.newTemporaryPassword !== undefined) {
    if (!isStrongPassword(data.newTemporaryPassword)) {
      throw new HttpsError(
        "invalid-argument",
        "Password must be at least 8 characters.",
      );
    }
    authUpdates.password = data.newTemporaryPassword as string;
    updates.passwordChanged = false;
  }

  if (Object.keys(updates).length === 0 && Object.keys(authUpdates).length === 0) {
    return { ok: true as const };
  }

  if (Object.keys(authUpdates).length > 0) {
    await getAuth().updateUser(uid, authUpdates);
  }
  if (Object.keys(updates).length > 0) {
    await db.doc(`accounts/${uid}`).update(updates);
  }

  await writeAudit({
    action: data.newTemporaryPassword ? "account.passwordReset" : "account.update",
    performedBy: { uid: caller.uid, name: caller.name },
    targetId: uid,
    targetType: "account",
    snapshot: { changedKeys: Object.keys(updates) },
  });

  return { ok: true as const };
});

// ---------- extendSubscription ----------

export const extendSubscription = onCall(async (req) => {
  const caller = await requireAdmin(req);
  const data = req.data as Record<string, unknown>;
  const familyId = data.familyId;
  const months = validateMonthsOnly(data.months);
  if (typeof familyId !== "string" || !familyId) {
    throw new HttpsError("invalid-argument", "familyId is required.");
  }

  const ref = db.doc(`subscriptions/${familyId}`);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError("not-found", "Subscription not found.");
  const sub = snap.data()!;

  const currentEnd: Date = (sub.subscriptionEnd as Timestamp).toDate();
  // Extend from current end if still in the future, else from now (defensive).
  const base = currentEnd.getTime() > Date.now() ? currentEnd : new Date();
  const newEnd = addMonths(base, months);

  const newHistoryEntry = {
    addedMonths: months,
    addedBy: caller.uid,
    addedAt: Timestamp.now(),
    newEndDate: Timestamp.fromDate(newEnd),
  };

  await ref.update({
    subscriptionEnd: Timestamp.fromDate(newEnd),
    status: "active",
    history: FieldValue.arrayUnion(newHistoryEntry),
  });

  await writeAudit({
    action: "subscription.extend",
    performedBy: { uid: caller.uid, name: caller.name },
    targetId: familyId,
    targetType: "subscription",
    snapshot: { months, newEndDate: newEnd.toISOString() },
  });

  return { ok: true as const };
});

// ---------- manageFamilyMember ----------

const DEFAULT_PIN_HASH =
  // SHA-256("1234")
  "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4";

export const manageFamilyMember = onCall(async (req) => {
  const caller = await requireAdmin(req);
  const data = req.data as { action?: { kind?: string } };
  const action = data?.action;
  if (!action || typeof action.kind !== "string") {
    throw new HttpsError("invalid-argument", "action.kind is required.");
  }

  const a = action as Record<string, unknown> & { kind: string };

  switch (a.kind) {
    case "create": {
      const familyId = a.familyId;
      const name = a.name;
      const dob = a.dob;
      const gender = a.gender;
      const relation = a.relation;
      if (
        typeof familyId !== "string" ||
        !isNonEmptyString(name) ||
        typeof dob !== "string" ||
        !["male", "female", "other"].includes(String(gender)) ||
        !["self", "spouse", "child", "parent", "other"].includes(String(relation))
      ) {
        throw new HttpsError("invalid-argument", "Missing or invalid fields.");
      }
      // Enforce the 4-active-member cap server-side as well.
      const activeSnap = await db
        .collection("familyMembers")
        .where("familyId", "==", familyId)
        .where("isActive", "==", true)
        .get();
      if (activeSnap.size >= 4) {
        throw new HttpsError(
          "failed-precondition",
          "A family can have at most 4 active members.",
        );
      }
      const ref = db.collection("familyMembers").doc();
      await ref.set({
        familyId,
        name: name.trim(),
        dob,
        gender,
        relation,
        pin: DEFAULT_PIN_HASH,
        pinChanged: false,
        isActive: true,
        createdAt: FieldValue.serverTimestamp(),
      });
      await writeAudit({
        action: "member.create",
        performedBy: { uid: caller.uid, name: caller.name },
        targetId: ref.id,
        targetType: "familyMember",
        snapshot: { familyId, name },
      });
      return { ok: true as const, memberId: ref.id };
    }

    case "update": {
      const memberId = a.memberId;
      if (typeof memberId !== "string") {
        throw new HttpsError("invalid-argument", "memberId is required.");
      }
      const updates: Record<string, unknown> = {};
      if (a.name !== undefined) {
        if (!isNonEmptyString(a.name)) {
          throw new HttpsError("invalid-argument", "Invalid name.");
        }
        updates.name = (a.name as string).trim();
      }
      if (a.dob !== undefined) updates.dob = a.dob;
      if (a.gender !== undefined) updates.gender = a.gender;
      if (a.relation !== undefined) updates.relation = a.relation;
      if (Object.keys(updates).length > 0) {
        await db.doc(`familyMembers/${memberId}`).update(updates);
      }
      await writeAudit({
        action: "member.update",
        performedBy: { uid: caller.uid, name: caller.name },
        targetId: memberId,
        targetType: "familyMember",
        snapshot: { changedKeys: Object.keys(updates) },
      });
      return { ok: true as const };
    }

    case "resetPin": {
      const memberId = a.memberId;
      if (typeof memberId !== "string") {
        throw new HttpsError("invalid-argument", "memberId is required.");
      }
      await db.doc(`familyMembers/${memberId}`).update({
        pin: DEFAULT_PIN_HASH,
        pinChanged: false,
      });
      await writeAudit({
        action: "member.pinReset",
        performedBy: { uid: caller.uid, name: caller.name },
        targetId: memberId,
        targetType: "familyMember",
      });
      return { ok: true as const };
    }

    case "softDelete": {
      const memberId = a.memberId;
      if (typeof memberId !== "string") {
        throw new HttpsError("invalid-argument", "memberId is required.");
      }
      await db.doc(`familyMembers/${memberId}`).update({ isActive: false });
      await writeAudit({
        action: "member.softDelete",
        performedBy: { uid: caller.uid, name: caller.name },
        targetId: memberId,
        targetType: "familyMember",
      });
      return { ok: true as const };
    }

    case "hardDelete": {
      const memberId = a.memberId;
      if (typeof memberId !== "string") {
        throw new HttpsError("invalid-argument", "memberId is required.");
      }
      const memberSnap = await db.doc(`familyMembers/${memberId}`).get();
      if (!memberSnap.exists) {
        throw new HttpsError("not-found", "Member not found.");
      }
      await writeAudit({
        action: "member.hardDelete",
        performedBy: { uid: caller.uid, name: caller.name },
        targetId: memberId,
        targetType: "familyMember",
        snapshot: memberSnap.data() ?? undefined,
      });
      const consSnap = await db
        .collection("consultations")
        .where("memberId", "==", memberId)
        .get();
      const batch = db.batch();
      consSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(db.doc(`familyMembers/${memberId}`));
      await batch.commit();
      return { ok: true as const };
    }

    default:
      throw new HttpsError("invalid-argument", `Unknown action: ${a.kind}`);
  }
});

// Defensive: ensure the unused validators import keeps the file's semantics
// even if a build tree-shakes aggressively. (No-op at runtime.)
void isAllowedMonths;
