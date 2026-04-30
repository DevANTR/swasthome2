"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { listFamilyMembers } from "@/lib/firestore";
import { ageFromDob } from "@/lib/dates";
import { Button } from "@/components/ui/Button";
import type { FamilyMember } from "@/types";

export default function FamilyHomePage() {
  const auth = useAuth();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.user) return;
    (async () => {
      const m = await listFamilyMembers(auth.user!.uid, { activeOnly: true });
      setMembers(m);
      setLoading(false);
    })();
  }, [auth.user]);

  if (loading) return <div className="text-sm text-ink-faint">Loading…</div>;

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-8">
        <div className="text-xs uppercase tracking-[0.2em] text-ink-faint">
          Family
        </div>
        <h1 className="mt-1 text-3xl font-medium tracking-tight">Members</h1>
      </header>

      {members.length === 0 ? (
        <div className="rounded-lg border border-line bg-canvas-raised p-6 text-sm text-ink-faint">
          No members have been added to your family yet. Please contact the clinic.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {members.map((m) => (
            <div
              key={m.id}
              className="rounded-lg border border-line bg-canvas-raised p-5"
            >
              <div className="text-base font-medium">{m.name}</div>
              <div className="mt-1 text-xs text-ink-faint">
                {ageFromDob(m.dob)} years · <span className="capitalize">{m.relation}</span>
              </div>
              <div className="mt-4">
                <Link href={`/family/${m.id}`}>
                  <Button size="sm">View my records</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
