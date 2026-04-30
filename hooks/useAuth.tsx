"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import { firebaseAuth, firestore } from "@/lib/firebase";
import type { Account } from "@/types";

interface AuthState {
  loading: boolean;
  user: User | null;
  account: Account | null;
}

const AuthContext = createContext<AuthState>({
  loading: true,
  user: null,
  account: null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [loadingAccount, setLoadingAccount] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(firebaseAuth(), (u) => {
      setUser(u);
      setLoadingUser(false);
      if (!u) {
        setAccount(null);
        setLoadingAccount(false);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoadingAccount(true);
    const unsub = onSnapshot(
      doc(firestore(), "accounts", user.uid),
      (snap) => {
        setAccount(
          snap.exists() ? ({ id: snap.id, ...snap.data() } as Account) : null,
        );
        setLoadingAccount(false);
      },
      () => setLoadingAccount(false),
    );
    return unsub;
  }, [user]);

  const value = useMemo<AuthState>(
    () => ({
      loading: loadingUser || loadingAccount,
      user,
      account,
    }),
    [loadingUser, loadingAccount, user, account],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}
