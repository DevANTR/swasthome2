"use client";

import { useEffect, useState } from "react";
import { PasswordChangeModal } from "@/components/shared/PasswordChangeModal";
import { SubscriptionExpiredScreen } from "@/components/shared/SubscriptionExpiredScreen";
import { useRequireRole } from "@/hooks/useRequireRole";
import { ROLES } from "@/types/roles";
import { getSubscription } from "@/lib/firestore";
import { deriveStatus } from "@/lib/subscription";
import { signOut } from "@/lib/auth";
import { Button } from "@/components/ui/Button";

export default function FamilyLayout({ children }: { children: React.ReactNode }) {
  const auth = useRequireRole(ROLES.user);
  const forced = !!auth.account && auth.account.passwordChanged === false;
  const [expired, setExpired] = useState<boolean | null>(null);

  useEffect(() => {
    if (!auth.user) return;
    (async () => {
      const sub = await getSubscription(auth.user!.uid);
      if (!sub) {
        setExpired(true);
        return;
      }
      setExpired(deriveStatus(sub.subscriptionEnd.toDate()) === "expired");
    })();
  }, [auth.user]);

  if (auth.loading || !auth.account || expired === null) {
    return (
      <main className="flex min-h-screen items-center justify-center text-ink-faint">
        Loading…
      </main>
    );
  }

  if (expired) return <SubscriptionExpiredScreen />;

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-line px-8 py-5">
        <div>
          <div className="text-xs uppercase tracking-[0.2em] text-ink-faint">
            Swasthomeo
          </div>
          <div className="text-sm">{auth.account.name}</div>
        </div>
        <Button variant="ghost" onClick={() => signOut()}>
          Sign out
        </Button>
      </header>
      <main className="px-8 py-10">{children}</main>
      <PasswordChangeModal open={forced} forced />
    </div>
  );
}
