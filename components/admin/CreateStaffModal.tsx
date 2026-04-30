"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Input";
import { callCreateUserAccount } from "@/lib/functions";
import { ROLES, roleLabel, type RoleToken } from "@/types/roles";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const STAFF_OPTIONS: RoleToken[] = [
  ROLES.doctor,
  ROLES.labTech,
  ROLES.receptionist,
  ROLES.admin,
];

export function CreateStaffModal({ open, onClose, onCreated }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<RoleToken>(ROLES.doctor);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRole(ROLES.doctor);
    setError(null);
    onClose();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError("Temporary password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await callCreateUserAccount({
        email: email.trim(),
        password,
        name: name.trim(),
        role,
      });
      onCreated();
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title="Create staff account" size="md">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Full name">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Field label="Temporary password" hint="The user must change this on first login.">
          <Input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </Field>
        <Field label="Role">
          <Select value={role} onChange={(e) => setRole(e.target.value as RoleToken)}>
            {STAFF_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {roleLabel(t)}
              </option>
            ))}
          </Select>
        </Field>
        {role === ROLES.admin && (
          <div className="rounded border border-warn-text/30 bg-warn p-3 text-xs text-warn-text">
            ⚠️ Admin role grants full system access including the ability to
            create, edit, and delete other accounts.
          </div>
        )}
        {error && <div className="text-sm text-bad-text">{error}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
