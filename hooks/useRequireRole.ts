"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./useAuth";
import { homeRouteFor, type RoleToken } from "@/types/roles";

/**
 * Page-level guard. Redirects:
 *  - Unauthenticated users to /login
 *  - Authenticated users with the wrong role to their own home route
 *
 * Returns the same shape as useAuth so the page can render its own loading state.
 */
export function useRequireRole(expected: RoleToken) {
  const router = useRouter();
  const auth = useAuth();

  useEffect(() => {
    if (auth.loading) return;
    if (!auth.user) {
      router.replace("/login");
      return;
    }
    if (!auth.account) return; // wait for account doc
    if (auth.account.role !== expected) {
      router.replace(homeRouteFor(auth.account.role));
    }
  }, [auth.loading, auth.user, auth.account, expected, router]);

  return auth;
}
