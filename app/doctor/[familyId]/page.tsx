"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getAccount, listFamilyMembers } from "@/lib/firestore";
import { ageFromDob } from "@/lib/dates";
import type { Account, FamilyMember } from "@/types";

export default function DoctorFamilyPage() {
  const params = useParams<{ familyId: string }>();
  const familyId = params.familyId;
  const [account, setAccount] = useState<Account | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [a, m] = await Promise.all([
        getAccount(familyId),
        listFamilyMembers(familyId, { activeOnly: true }),
      ]);
      setAccount(a);
      setMembers(m);
      setLoading(false);
    })();
  }, [familyId]);

  if (loading) {
    return <div className="text-sm text-ink-faint">Loading…</div>;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/doctor" className="text-xs text-ink-faint hover:text-ink">
        ← All patients
      </Link>
      <header className="mt-3 mb-8">
        <div className="text-xs uppercase tracking-[0.2em] text-ink-faint">
          Family
        </div>
        <h1 className="mt-1 text-3xl font-medium tracking-tight">
          {account?.name ?? familyId}
        </h1>
      </header>

      {members.length === 0 ? (
        <div className="rounded-lg border border-line bg-canvas-raised p-6 text-sm text-ink-faint">
          No active members in this family.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {members.map((m) => (
            <Link
              key={m.id}
              href={`/doctor/${familyId}/${m.id}`}
              className="block rounded-lg border border-line bg-canvas-raised p-5 transition-colors hover:border-line-strong"
            >
              <div className="text-base font-medium">{m.name}</div>
              <div className="mt-1 text-xs text-ink-faint">
                {ageFromDob(m.dob)} years · <span className="capitalize">{m.gender}</span> ·{" "}
                <span className="capitalize">{m.relation}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
