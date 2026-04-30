"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Table, TBody, THead, Tr, Th, Td, EmptyRow } from "@/components/ui/Table";
import { StatusChip } from "@/components/ui/Badge";
import {
  listAllFamilyAccounts,
  listAllSubscriptions,
} from "@/lib/firestore";
import { firestore } from "@/lib/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import { deriveStatus } from "@/lib/subscription";
import { formatDate } from "@/lib/dates";
import { CreateFamilyModal } from "@/components/admin/CreateFamilyModal";
import { EditFamilyModal } from "@/components/admin/EditFamilyModal";
import { DeleteFamilyConfirmModal } from "@/components/admin/DeleteFamilyConfirmModal";
import type { Account, Subscription } from "@/types";

type Filter = "all" | "active" | "expired";

interface FamilyRow {
  account: Account;
  subscription: Subscription | null;
  activeMembers: number;
}

export default function AdminFamiliesPage() {
  const [rows, setRows] = useState<FamilyRow[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState<Account | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [accs, subs] = await Promise.all([
        listAllFamilyAccounts(),
        listAllSubscriptions(),
      ]);
      // Active member counts in parallel
      const counts = await Promise.all(
        accs.map(async (a) => {
          const snap = await getDocs(
            query(
              collection(firestore(), "familyMembers"),
              where("familyId", "==", a.id),
              where("isActive", "==", true),
            ),
          );
          return [a.id, snap.size] as const;
        }),
      );
      const countMap = new Map(counts);
      const subMap = new Map(subs.map((s) => [s.familyId, s]));
      setRows(
        accs.map((a) => ({
          account: a,
          subscription: subMap.get(a.id) ?? null,
          activeMembers: countMap.get(a.id) ?? 0,
        })),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = useMemo(() => {
    const now = new Date();
    return rows.filter((r) => {
      const status = r.subscription
        ? deriveStatus(r.subscription.subscriptionEnd.toDate(), now)
        : "inactive";
      if (filter === "active" && status !== "active") return false;
      if (filter === "expired" && status === "active") return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        r.account.name.toLowerCase().includes(q) ||
        r.account.id.toLowerCase().includes(q)
      );
    });
  }, [rows, search, filter]);

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex items-end justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-ink-faint">
            Admin
          </div>
          <h1 className="mt-1 text-3xl font-medium tracking-tight">Families</h1>
        </div>
        <Button onClick={() => setCreateOpen(true)}>+ New family</Button>
      </header>

      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder="Search by name or Family ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <Select
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
          className="max-w-[160px]"
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="expired">Expired</option>
        </Select>
      </div>

      {error && (
        <div className="mb-4 rounded border border-bad-text/30 bg-bad p-3 text-sm text-bad-text">
          {error}
        </div>
      )}

      <Table>
        <THead>
          <Tr>
            <Th>Family name</Th>
            <Th>Family ID</Th>
            <Th>Email</Th>
            <Th>Members</Th>
            <Th>Status</Th>
            <Th>Expires</Th>
            <Th className="text-right">Actions</Th>
          </Tr>
        </THead>
        <TBody>
          {loading ? (
            <EmptyRow colSpan={7}>Loading…</EmptyRow>
          ) : filtered.length === 0 ? (
            <EmptyRow colSpan={7}>No families match your filters.</EmptyRow>
          ) : (
            filtered.map((r) => {
              const status = r.subscription
                ? deriveStatus(r.subscription.subscriptionEnd.toDate())
                : "inactive";
              return (
                <Tr key={r.account.id}>
                  <Td>{r.account.name}</Td>
                  <Td className="font-mono text-xs text-ink-dim">
                    {r.account.id.slice(0, 12)}…
                  </Td>
                  <Td>{r.account.email}</Td>
                  <Td>{r.activeMembers} / 4</Td>
                  <Td>
                    <StatusChip status={status} />
                  </Td>
                  <Td>{formatDate(r.subscription?.subscriptionEnd)}</Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditing(r.account)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeleting(r.account)}
                      >
                        Delete
                      </Button>
                    </div>
                  </Td>
                </Tr>
              );
            })
          )}
        </TBody>
      </Table>

      <CreateFamilyModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={refresh}
      />
      {editing && (
        <EditFamilyModal
          open
          onClose={() => setEditing(null)}
          onChanged={refresh}
          family={editing}
        />
      )}
      {deleting && (
        <DeleteFamilyConfirmModal
          open
          onClose={() => setDeleting(null)}
          onDeleted={refresh}
          familyName={deleting.name}
          familyUid={deleting.id}
        />
      )}
    </div>
  );
}
