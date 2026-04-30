"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { changeOwnPassword } from "@/lib/auth";

interface Props {
  open: boolean;
  /**
   * When true, the modal cannot be dismissed (used for the mandatory
   * first-login flow). When false, this is a self-service password change.
   */
  forced?: boolean;
  onClose?: () => void;
}

export function PasswordChangeModal({ open, forced, onClose }: Props) {
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (pw !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await changeOwnPassword(pw);
      setPw("");
      setConfirm("");
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      blocking={forced}
      onClose={onClose}
      title={forced ? "Welcome — please set a new password" : "Change password"}
      size="sm"
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        {forced && (
          <p className="text-sm text-ink-dim">
            For your security, please set a new password before continuing.
          </p>
        )}
        <Field label="New password">
          <Input
            type="password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            autoFocus
            autoComplete="new-password"
            minLength={8}
            required
          />
        </Field>
        <Field label="Confirm password" error={error ?? undefined}>
          <Input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          {!forced && (
            <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save password"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
