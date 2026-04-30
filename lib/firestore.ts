import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
  type QueryConstraint,
} from "firebase/firestore";
import { firestore } from "./firebase";
import type {
  Account,
  AuditLog,
  Consultation,
  FamilyMember,
  Subscription,
} from "@/types";
import { ROLES, type RoleToken } from "@/types/roles";

// ---------- accounts ----------
export async function getAccount(uid: string): Promise<Account | null> {
  const snap = await getDoc(doc(firestore(), "accounts", uid));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Account) : null;
}

export async function listAccountsByRole(role: RoleToken): Promise<Account[]> {
  const snap = await getDocs(
    query(collection(firestore(), "accounts"), where("role", "==", role)),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Account);
}

export async function listAllStaff(): Promise<Account[]> {
  const staffRoles: RoleToken[] = [
    ROLES.admin,
    ROLES.doctor,
    ROLES.labTech,
    ROLES.receptionist,
  ];
  const snap = await getDocs(
    query(collection(firestore(), "accounts"), where("role", "in", staffRoles)),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Account);
}

export async function listAllFamilyAccounts(): Promise<Account[]> {
  return listAccountsByRole(ROLES.user);
}

// ---------- subscriptions ----------
export async function getSubscription(familyId: string): Promise<Subscription | null> {
  const snap = await getDoc(doc(firestore(), "subscriptions", familyId));
  return snap.exists()
    ? ({ id: snap.id, ...snap.data() } as Subscription)
    : null;
}

export async function listAllSubscriptions(): Promise<Subscription[]> {
  const snap = await getDocs(collection(firestore(), "subscriptions"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Subscription);
}

// ---------- family members ----------
export async function listFamilyMembers(
  familyId: string,
  opts: { activeOnly?: boolean } = {},
): Promise<FamilyMember[]> {
  const constraints: QueryConstraint[] = [where("familyId", "==", familyId)];
  if (opts.activeOnly) constraints.push(where("isActive", "==", true));
  const snap = await getDocs(
    query(collection(firestore(), "familyMembers"), ...constraints),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FamilyMember);
}

export async function getFamilyMember(memberId: string): Promise<FamilyMember | null> {
  const snap = await getDoc(doc(firestore(), "familyMembers", memberId));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as FamilyMember) : null;
}

export async function updateMemberPin(
  memberId: string,
  pinHash: string,
): Promise<void> {
  await updateDoc(doc(firestore(), "familyMembers", memberId), {
    pin: pinHash,
    pinChanged: true,
  });
}

// ---------- consultations ----------
export async function listConsultationsForMember(
  memberId: string,
): Promise<Consultation[]> {
  const snap = await getDocs(
    query(
      collection(firestore(), "consultations"),
      where("memberId", "==", memberId),
      orderBy("date", "desc"),
    ),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Consultation);
}

export async function getConsultation(id: string): Promise<Consultation | null> {
  const snap = await getDoc(doc(firestore(), "consultations", id));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Consultation) : null;
}

export interface NewConsultationInput
  extends Omit<Consultation, "id" | "createdAt" | "updatedAt" | "status" | "date"> {
  date: Date;
}

export async function createConsultation(input: NewConsultationInput): Promise<string> {
  const payload: DocumentData = {
    ...input,
    status: "complete",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const ref = await addDoc(collection(firestore(), "consultations"), payload);
  return ref.id;
}

// ---------- audit logs ----------
export async function listRecentAuditLogs(n = 10): Promise<AuditLog[]> {
  const snap = await getDocs(
    query(
      collection(firestore(), "auditLogs"),
      orderBy("timestamp", "desc"),
      limit(n),
    ),
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AuditLog);
}
