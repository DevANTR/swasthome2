"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { signIn } from "@/lib/auth";
import { getAccount } from "@/lib/firestore";
import { homeRouteFor } from "@/types/roles";
import { useAuth } from "@/hooks/useAuth";

const NOTICES: Record<string, string> = {
  "role-not-yet-enabled":
    "Your role's dashboard isn't available yet. Please contact the clinic.",
  "unknown-role":
    "Your account has an unrecognised role. Please contact the clinic.",
};

export default function LoginPage() {
  const router = useRouter();
  const search = useSearchParams();
  const auth = useAuth();
  const notice = search.get("notice");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already-signed-in users should bounce straight to their home.
  useEffect(() => {
    if (!auth.loading && auth.account) {
      router.replace(homeRouteFor(auth.account.role));
    }
  }, [auth.loading, auth.account, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user = await signIn(email.trim(), password);
      const acc = await getAccount(user.uid);
      if (!acc) throw new Error("No account profile found. Contact the clinic.");
      router.replace(homeRouteFor(acc.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-lg border border-line bg-canvas-raised p-8"
      >
        <div className="mb-1 text-xs uppercase tracking-[0.2em] text-ink-faint">
          Swasthomeo
        </div>
        <h1 className="mb-6 text-xl font-medium">Sign in</h1>

        {notice && NOTICES[notice] && (
          <div className="mb-4 rounded border border-warn-text/30 bg-warn p-3 text-sm text-warn-text">
            {NOTICES[notice]}
          </div>
        )}

        <div className="flex flex-col gap-4">
          <Field label="Email">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoFocus
              required
            />
          </Field>
          <Field label="Password" error={error ?? undefined}>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </Field>
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </div>

        <p className="mt-6 text-xs text-ink-faint">
          Accounts are issued by the clinic. There is no public sign-up.
        </p>
      </form>
    </main>
  );
}
