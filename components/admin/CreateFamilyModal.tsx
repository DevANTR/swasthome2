"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Input";
import { callCreateUserAccount } from "@/lib/functions";
import { ALLOWED_MONTHS, type AllowedMonths } from "@/types";
import { ROLES } from "@/types/roles";

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function CreateFamilyModal({ open, onClose, onCreated }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [months, setMonths] = useState<AllowedMonths>(2);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [createdUid, setCreatedUid] = useState<string | null>(null);

  const reset = () => {
    setName("");
    setEmail("");
    setPassword("");
    setMonths(2);
    setError(null);
    setBusy(false);
    setCreatedUid(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Temporary password must be at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      const out = await callCreateUserAccount({
        email: email.trim(),
        password,
        name: name.trim(),
        role: ROLES.user,
        initialMonths: months,
      });
      setCreatedUid(out.uid);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create account.");
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    reset();
    onClose();
  };

  return (
    <Modal open={open} onClose={close} title="Create family account" size="md">
      {createdUid ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-ok-text">Family account created.</p>
          <div className="rounded border border-line bg-canvas-sunken p-4 font-mono text-xs">
            <div className="mb-1 text-ink-faint">Family ID</div>
            <div>{createdUid}</div>
          </div>
          <p className="text-xs text-ink-faint">
            The family must change their password at first login.
          </p>
          <div className="flex justify-end">
            <Button onClick={close}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label="Family name">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="The Sharma Family"
              required
              autoFocus
            />
          </Field>
          <Field label="Primary login email">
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
          <Field label="Initial subscription">
            <Select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value) as AllowedMonths)}
            >
              {ALLOWED_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m} months
                </option>
              ))}
            </Select>
          </Field>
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
      )}
    </Modal>
  );
}
