"use client";

import { Sidebar, type NavItem } from "@/components/ui/Sidebar";
import { PasswordChangeModal } from "@/components/shared/PasswordChangeModal";
import { useRequireRole } from "@/hooks/useRequireRole";
import { ROLES } from "@/types/roles";

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/families", label: "Families" },
  { href: "/admin/staff", label: "Staff" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const auth = useRequireRole(ROLES.admin);
  const forced = !!auth.account && auth.account.passwordChanged === false;

  if (auth.loading || !auth.account) {
    return (
      <main className="flex min-h-screen items-center justify-center text-ink-faint">
        Loading…
      </main>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar items={NAV} title="Swasthomeo" subtitle="Admin" />
      <main className="flex-1 px-8 py-10">{children}</main>
      <PasswordChangeModal open={forced} forced />
    </div>
  );
}
