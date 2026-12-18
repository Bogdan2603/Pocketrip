"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, use, useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import toast from "react-hot-toast";
import { api } from "./api";
import { isExpired, parseSession, sessionStore, tokenExpiresAt } from "./auth-store";
import type { User } from "./types";

type SessionContextValue = {
  /** undefined cât timp încă nu am citit localStorage (server / hidratare) */
  user: User | null | undefined;
  ready: boolean;
  isAdmin: boolean;
  /** După login / cont nou: tokenul și profilul primite de la /api/auth. */
  signIn: (token: string, user: User) => void;
  /** Profilul s-a schimbat (salvare în Contul meu): păstrăm tokenul. */
  updateUser: (user: User) => void;
  signOut: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const raw = sessionStore.useValue();
  const session = useMemo(() => parseSession(raw), [raw]);
  const user = session === undefined ? undefined : (session?.user ?? null);
  const token = session?.token;

  const signIn = useCallback((nextToken: string, next: User) => {
    sessionStore.write(JSON.stringify({ token: nextToken, user: next }));
  }, []);

  const updateUser = useCallback((next: User) => {
    const current = parseSession(sessionStore.read());
    if (current) sessionStore.write(JSON.stringify({ ...current, user: next }));
  }, []);

  const signOut = useCallback(() => sessionStore.write(null), []);

  // Sesiunile vechi (dinainte de JWT) nu au token: le ștergem.
  useEffect(() => {
    try {
      window.localStorage.removeItem("pocketrip.user");
    } catch {}
  }, []);

  // Altă persoană (sau nimeni) în sesiune: datele din cache nu mai sunt ale ei.
  const lastUserId = useRef<number | null | undefined>(undefined);
  useEffect(() => {
    const id = user === undefined ? undefined : (user?.id ?? null);
    if (lastUserId.current !== undefined && id !== undefined && lastUserId.current !== id) {
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
    }
    if (id !== undefined) lastUserId.current = id;
  }, [user, queryClient]);

  // Tokenul expiră după un timp fix: închidem sesiunea la momentul acela, nu la prima eroare.
  useEffect(() => {
    if (!token) return;
    const expire = () => {
      sessionStore.write(null);
      toast.error("Sesiunea a expirat. Intră din nou în cont.", { id: "session-expired" });
    };
    if (isExpired(token)) return expire();
    const at = tokenExpiresAt(token);
    if (at === null) return;
    const timer = window.setTimeout(expire, Math.min(at - Date.now(), 2 ** 31 - 1));
    return () => window.clearTimeout(timer);
  }, [token]);

  // Profilul proaspăt, după token (de ex. dacă un admin i-a schimbat rolul sau și-a confirmat e-mailul).
  const fresh = useQuery({
    queryKey: ["me", token],
    queryFn: api.me,
    enabled: !!token && !isExpired(token),
    retry: false,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (fresh.data && session && JSON.stringify(fresh.data) !== JSON.stringify(session.user)) updateUser(fresh.data);
  }, [fresh.data, session, updateUser]);

  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      ready: user !== undefined,
      isAdmin: user?.role === "ADMIN",
      signIn,
      updateUser,
      signOut,
    }),
    [user, signIn, updateUser, signOut],
  );

  return <SessionContext value={value}>{children}</SessionContext>;
}

export function useSession() {
  const ctx = use(SessionContext);
  if (!ctx) throw new Error("useSession trebuie folosit în <SessionProvider>");
  return ctx;
}
