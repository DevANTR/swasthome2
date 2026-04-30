"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/Input";
import { Table, TBody, THead, Tr, Th, Td, EmptyRow } from "@/components/ui/Table";
import {
  listAllFamilyAccounts,
  listAllSubscriptions,
} from "@/lib/firestore";
import { firestore } from "@/lib/firebase";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { deriveStatus } from "@/lib/subscription";
import { formatDate } from "@/lib/dates";
import type { Account, Consultation } from "@/types";

interface Row {
  account: Account;
  members: number;
  lastConsultation: Date | null;
}

export default function DoctorPatientsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      const [families, subs] = await Promise.all([
        listAllFamilyAccounts(),
        listAllSubscriptions(),
      ]);
      const subMap = new Map(subs.map((s) => [s.familyId, s]));
      const now = new Date();
      const active = families.filter((f) => {
        const sub = subMap.get(f.id);
        if (!sub) return false;
        return deriveStatus(sub.subscriptionEnd.toDate(), now) === "active";
      });

      const detailed: Row[] = await Promise.all(
        active.map(async (a) => {
          const [memberSnap, lastSnap] = await Promise.all([
            getDocs(
              query(
                collection(firestore(), "familyMembers"),
                where("familyId", "==", a.id),
                where("isActive", "==", true),
              ),
            ),
            getDocs(
              query(
                collection(firestore(), "consultations"),
                where("familyId", "==", a.id),
                orderBy("date", "desc"),
                limit(1),
              ),
            ),
          ]);
          const last = lastSnap.docs[0]?.data() as Consultation | undefined;
          return {
            account: a,
            members: memberSnap.size,
            lastConsultation: last?.date ? last.date.toDate() : null,
          };
        }),
      );

      setRows(detailed);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.account.name.toLowerCase().includes(q));
  }, [rows, search]);

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-8">
        <div className="text-xs uppercase tracking-[0.2em] text-ink-faint">
          Doctor
        </div>
        <h1 className="mt-1 text-3xl font-medium tracking-tight">Patients</h1>
        <p className="mt-1 text-sm text-ink-faint">
          Showing families with active subscriptions only.
        </p>
      </header>

      <Input
        placeholder="Search by family name"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4 max-w-sm"
      />

      <Table>
        <THead>
          <Tr>
            <Th>Family</Th>
            <Th>Active members</Th>
            <Th>Last consultation</Th>
          </Tr>
        </THead>
        <TBody>
          {loading ? (
            <EmptyRow colSpan={3}>Loading…</EmptyRow>
          ) : filtered.length === 0 ? (
            <EmptyRow colSpan={3}>No active families.</EmptyRow>
          ) : (
            filtered.map((r) => (
              <Tr key={r.account.id}>
                <Td>
                  <Link
                    href={`/doctor/${r.account.id}`}
                    className="text-accent hover:underline"
                  >
                    {r.account.name}
                  </Link>
                </Td>
                <Td>{r.members}</Td>
                <Td>{formatDate(r.lastConsultation)}</Td>
              </Tr>
            ))
          )}
        </TBody>
      </Table>
    </div>
  );
}
