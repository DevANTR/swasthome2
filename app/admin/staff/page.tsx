"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Table, TBody, THead, Tr, Th, Td, EmptyRow } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { listAllStaff } from "@/lib/firestore";
import { formatDate } from "@/lib/dates";
import { CreateStaffModal } from "@/components/admin/CreateStaffModal";
import { EditStaffModal } from "@/components/admin/EditStaffModal";
import { DeleteStaffConfirmModal } from "@/components/admin/DeleteStaffConfirmModal";
import { ROLES, roleLabel, type RoleToken } from "@/types/roles";
import type { Account } from "@/types";

const SUPER_ADMIN_EMAIL = "admin@swasthomeo.com";

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<Account[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | RoleToken>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState<Account | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      setStaff(await listAllStaff());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load staff.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = useMemo(() => {
    return staff.filter((a) => {
      if (filter !== "all" && a.role !== filter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q)
      );
    });
  }, [staff, search, filter]);

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex items-end justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-ink-faint">
            Admin
          </div>
          <h1 className="mt-1 text-3xl font-medium tracking-tight">Staff</h1>
        </div>
        <Button onClick={() => setCreateOpen(true)}>+ New staff</Button>
      </header>

      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder="Search by name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
        <Select
          value={filter}
          onChange={(e) => setFilter(e.target.value as "all" | RoleToken)}
          className="max-w-[200px]"
        >
          <option value="all">All roles</option>
          <option value={ROLES.doctor}>{roleLabel(ROLES.doctor)}</option>
          <option value={ROLES.labTech}>{roleLabel(ROLES.labTech)}</option>
          <option value={ROLES.receptionist}>{roleLabel(ROLES.receptionist)}</option>
          <option value={ROLES.admin}>{roleLabel(ROLES.admin)}</option>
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
            <Th>Name</Th>
            <Th>Role</Th>
            <Th>Email</Th>
            <Th>Created</Th>
            <Th className="text-right">Actions</Th>
          </Tr>
        </THead>
        <TBody>
          {loading ? (
            <EmptyRow colSpan={5}>Loading…</EmptyRow>
          ) : filtered.length === 0 ? (
            <EmptyRow colSpan={5}>No staff match your filters.</EmptyRow>
          ) : (
            filtered.map((a) => {
              const isSuper = a.email === SUPER_ADMIN_EMAIL;
              const isAdminRole = a.role === ROLES.admin;
              return (
                <Tr key={a.id}>
                  <Td>
                    <div className="flex items-center gap-2">
                      {a.name}
                      {isAdminRole && <Badge tone="accent">🛡 Admin</Badge>}
                      {isSuper && <Badge tone="warn">🔒 Super</Badge>}
                    </div>
                  </Td>
                  <Td>{roleLabel(a.role)}</Td>
                  <Td>{a.email}</Td>
                  <Td>{formatDate(a.createdAt)}</Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditing(a)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeleting(a)}
                        disabled={isSuper}
                        title={isSuper ? "Super Admin cannot be deleted" : undefined}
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

      <CreateStaffModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={refresh}
      />
      {editing && (
        <EditStaffModal
          open
          onClose={() => setEditing(null)}
          onSaved={refresh}
          account={editing}
        />
      )}
      {deleting && (
        <DeleteStaffConfirmModal
          open
          onClose={() => setDeleting(null)}
          onDeleted={refresh}
          account={deleting}
        />
      )}
    </div>
  );
}
