"use client";

import { useEffect, useState, useCallback } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { Table, TBody, THead, Tr, Th, Td, EmptyRow } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { callUpdateAccount, callManageFamilyMember } from "@/lib/functions";
import {
  getSubscription,
  listFamilyMembers,
} from "@/lib/firestore";
import { ageFromDob } from "@/lib/dates";
import { ExtendSubscriptionPanel } from "./ExtendSubscriptionPanel";
import { MemberFormModal } from "./MemberFormModal";
import { DeleteMemberConfirmModal } from "./DeleteMemberConfirmModal";
import type { Account, FamilyMember, Subscription } from "@/types";

type Tab = "account" | "members" | "subscription";

interface Props {
  open: boolean;
  onClose: () => void;
  onChanged: () => void;
  family: Account;
}

export function EditFamilyModal({ open, onClose, onChanged, family }: Props) {
  const [tab, setTab] = useState<Tab>("account");
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);

  const refresh = useCallback(async () => {
    const [m, s] = await Promise.all([
      listFamilyMembers(family.id),
      getSubscription(family.id),
    ]);
    setMembers(m);
    setSubscription(s);
  }, [family.id]);

  useEffect(() => {
    if (open) {
      setTab("account");
      void refresh();
    }
  }, [open, refresh]);

  return (
    <Modal open={open} onClose={onClose} title={`Edit · ${family.name}`} size="xl">
      <div className="mb-6 flex gap-1 border-b border-line">
        {(["account", "members", "subscription"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={[
              "px-4 py-2 text-sm capitalize",
              tab === t
                ? "border-b-2 border-accent text-ink"
                : "text-ink-faint hover:text-ink",
            ].join(" ")}
          >
            {t === "account" ? "Account details" : t}
          </button>
        ))}
      </div>

      {tab === "account" && (
        <AccountTab family={family} onSaved={onChanged} />
      )}
      {tab === "members" && (
        <MembersTab
          familyId={family.id}
          members={members}
          onChanged={() => {
            void refresh();
            onChanged();
          }}
        />
      )}
      {tab === "subscription" && subscription && (
        <ExtendSubscriptionPanel
          subscription={subscription}
          onExtended={() => {
            void refresh();
            onChanged();
          }}
        />
      )}
      {tab === "subscription" && !subscription && (
        <div className="text-sm text-ink-faint">Loading subscription…</div>
      )}
    </Modal>
  );
}

function AccountTab({ family, onSaved }: { family: Account; onSaved: () => void }) {
  const [name, setName] = useState(family.name);
  const [email, setEmail] = useState(family.email);
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      await callUpdateAccount({
        uid: family.id,
        name: name !== family.name ? name : undefined,
        email: email !== family.email ? email : undefined,
        newTemporaryPassword: newPassword || undefined,
      });
      setNewPassword("");
      setMsg("Saved.");
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Field label="Family name">
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Primary login email">
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field
        label="Reset login password"
        hint="Optional. Setting a value forces the user to change it on next login."
      >
        <Input
          type="text"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="Leave blank to keep current"
        />
      </Field>
      {err && <div className="text-sm text-bad-text">{err}</div>}
      {msg && <div className="text-sm text-ok-text">{msg}</div>}
      <div className="flex justify-end">
        <Button onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}

function MembersTab({
  familyId,
  members,
  onChanged,
}: {
  familyId: string;
  members: FamilyMember[];
  onChanged: () => void;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<FamilyMember | null>(null);
  const [hardDeleting, setHardDeleting] = useState<FamilyMember | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const activeCount = members.filter((m) => m.isActive).length;
  const canAdd = activeCount < 4;

  const act = async (
    id: string,
    kind: "resetPin" | "softDelete",
    confirmText: string,
  ) => {
    if (!window.confirm(confirmText)) return;
    setBusyId(id);
    setErr(null);
    try {
      await callManageFamilyMember({
        action: { kind, memberId: id } as never,
      });
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <div className="text-sm text-ink-dim">
          {activeCount} / 4 active members
        </div>
        <Button onClick={() => setCreateOpen(true)} disabled={!canAdd}>
          + Add member
        </Button>
      </div>
      {err && <div className="mb-3 text-sm text-bad-text">{err}</div>}
      <Table>
        <THead>
          <Tr>
            <Th>Name</Th>
            <Th>Relation</Th>
            <Th>Age</Th>
            <Th>Gender</Th>
            <Th>PIN</Th>
            <Th>Active</Th>
            <Th className="text-right">Actions</Th>
          </Tr>
        </THead>
        <TBody>
          {members.length === 0 ? (
            <EmptyRow colSpan={7}>No members yet.</EmptyRow>
          ) : (
            members.map((m) => (
              <Tr key={m.id}>
                <Td>{m.name}</Td>
                <Td className="capitalize">{m.relation}</Td>
                <Td>{ageFromDob(m.dob)}</Td>
                <Td className="capitalize">{m.gender}</Td>
                <Td>
                  {m.pinChanged ? (
                    <Badge tone="ok">Custom</Badge>
                  ) : (
                    <Badge tone="warn">Default 1234</Badge>
                  )}
                </Td>
                <Td>
                  {m.isActive ? (
                    <Badge tone="ok">Yes</Badge>
                  ) : (
                    <Badge tone="neutral">No</Badge>
                  )}
                </Td>
                <Td>
                  <div className="flex justify-end gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditing(m)}
                      disabled={busyId === m.id || !m.isActive}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        act(
                          m.id,
                          "resetPin",
                          `Reset ${m.name}'s PIN to 1234?`,
                        )
                      }
                      disabled={busyId === m.id || !m.isActive}
                    >
                      Reset PIN
                    </Button>
                    {m.isActive && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          act(
                            m.id,
                            "softDelete",
                            `${m.name} will be deactivated. Their medical records will be preserved.`,
                          )
                        }
                        disabled={busyId === m.id}
                      >
                        Remove
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => setHardDeleting(m)}
                      disabled={busyId === m.id}
                    >
                      Delete
                    </Button>
                  </div>
                </Td>
              </Tr>
            ))
          )}
        </TBody>
      </Table>

      <MemberFormModal
        open={createOpen || !!editing}
        onClose={() => {
          setCreateOpen(false);
          setEditing(null);
        }}
        onSaved={onChanged}
        familyId={familyId}
        member={editing}
      />

      {hardDeleting && (
        <DeleteMemberConfirmModal
          open
          onClose={() => setHardDeleting(null)}
          onDone={onChanged}
          memberName={hardDeleting.name}
          memberId={hardDeleting.id}
        />
      )}
    </div>
  );
}
