"use client";

import { createLocalStore } from "./local-store";
import type { User } from "./types";

/** Ce primim de la POST /api/auth/login și /api/auth/register. */
export type StoredSession = { token: string; user: User };

/*
 * Tokenul JWT stă în localStorage, lângă profil. API-ul e fără stare (fără cookie),
 * iar fiecare cerere îl trimite în antetul Authorization.
 */
export const sessionStore = createLocalStore("pocketrip.session");

export function parseSession(raw: string | null | undefined): StoredSession | null | undefined {
  if (raw === undefined) return undefined;
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<StoredSession>;
    return typeof value.token === "string" && value.user ? (value as StoredSession) : null;
  } catch {
    return null;
  }
}

export function readSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  return parseSession(sessionStore.read()) ?? null;
}

/** Momentul expirării (ms), citit din claim-ul `exp`. Nu verificăm semnătura: asta o face serverul. */
export function tokenExpiresAt(token: string): number | null {
  try {
    const part = token.split(".")[1];
    const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    const exp = (JSON.parse(json) as { exp?: number }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isExpired(token: string) {
  const at = tokenExpiresAt(token);
  return at !== null && at <= Date.now();
}
