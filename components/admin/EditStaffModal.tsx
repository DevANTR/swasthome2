"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Input";
import { callUpdateAccount } from "@/lib/functions";
import { ROLES, roleLabel, type RoleToken } from "@/types/roles";
import type { Account } from "@/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  account: Account;
}

const STAFF_OPTIONS: RoleToken[] = [
  ROLES.doctor,
  ROLES.labTech,
  ROLES.receptionist,
  ROLES.admin,
];

const SUPER_ADMIN_EMAIL = "admin@swasthomeo.com";

export function EditStaffModal({ open, onClose, onSaved, account }: Props) {
  const [name, setName] = useState(account.name);
  const [email, setEmail] = useState(account.email);
  const [role, setRole] = useState<RoleToken>(account.role);
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const isSuper = account.email === SUPER_ADMIN_EMAIL;

  const save = async () => {
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      await callUpdateAccount({
        uid: account.id,
        name: name !== account.name ? name : undefined,
        email: !isSuper && email !== account.email ? email : undefined,
        role: !isSuper && role !== account.role ? role : undefined,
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
    <Modal open={open} onClose={onClose} title={`Edit · ${account.name}`} size="md">
      <div className="flex flex-col gap-4">
        {isSuper && (
          <div className="rounded border border-line bg-canvas-sunken p-3 text-xs text-ink-dim">
            🔒 This is the seeded Super Admin. Email and role are locked.
          </div>
        )}
        <Field label="Full name">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isSuper}
          />
        </Field>
        <Field label="Role">
          <Select
            value={role}
            onChange={(e) => setRole(e.target.value as RoleToken)}
            disabled={isSuper}
          >
            {STAFF_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {roleLabel(t)}
              </option>
            ))}
          </Select>
        </Field>
        {!isSuper && (role === ROLES.admin) !== (account.role === ROLES.admin) && (
          <div className="rounded border border-warn-text/30 bg-warn p-3 text-xs text-warn-text">
            ⚠️ This changes the account's system access level.
          </div>
        )}
        <Field
          label="Reset login password"
          hint="Optional. The user will be forced to change it on next login."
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
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Close
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
