import type { Timestamp } from "firebase/firestore";

export function ageFromDob(dob: string, now: Date = new Date()): number {
  const d = new Date(dob);
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return Math.max(0, age);
}

export function formatDate(value: Date | Timestamp | undefined | null): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : value.toDate();
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(value: Date | Timestamp | undefined | null): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : value.toDate();
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
