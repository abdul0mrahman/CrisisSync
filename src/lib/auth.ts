// Auth — localStorage-persisted accounts + OTP simulation
import { useEffect, useState } from "react";

export type Role = "guest" | "staff";
export type LoginMethod = "email" | "phone";

export type UserProfile = {
  role: Role;
  name: string;
  method: LoginMethod;
  email?: string;
  phone?: string;
  detail?: string;
  loggedInAt: number;
};

const SESSION_KEY = "crisissync.profile";
const ACCOUNTS_KEY = "crisissync.accounts";

type StoredAccount = UserProfile & { id: string };

type Listener = (p: UserProfile | null) => void;
const listeners = new Set<Listener>();

// ── Accounts DB ──────────────────────────────────────────────
export function getAccounts(): StoredAccount[] {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? "[]"); } catch { return []; }
}

function saveAccounts(accounts: StoredAccount[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function findAccount(email: string): StoredAccount | null {
  return getAccounts().find((a) => a.email?.toLowerCase() === email.toLowerCase()) ?? null;
}

export function upsertAccount(profile: UserProfile): StoredAccount {
  const accounts = getAccounts();
  const existing = accounts.findIndex((a) => a.email?.toLowerCase() === profile.email?.toLowerCase());
  const account: StoredAccount = { ...profile, id: existing >= 0 ? accounts[existing].id : crypto.randomUUID() };
  if (existing >= 0) accounts[existing] = account;
  else accounts.push(account);
  saveAccounts(accounts);
  return account;
}

// ── Session ──────────────────────────────────────────────────
export function getProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as UserProfile;
    return p?.role ? p : null;
  } catch { return null; }
}

export function getRole(): Role | null { return getProfile()?.role ?? null; }

export function setProfile(profile: UserProfile | null) {
  if (profile) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(profile));
    if (profile.email) upsertAccount(profile);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
  listeners.forEach((l) => l(profile));
}

export function setRole(role: Role | null) {
  if (role === null) { setProfile(null); return; }
  const existing = getProfile();
  if (existing?.role === role) return;
  setProfile({ role, name: existing?.name ?? role, method: existing?.method ?? "email", loggedInAt: Date.now() });
}

export function useProfile(): UserProfile | null {
  const [p, setLocal] = useState<UserProfile | null>(getProfile);
  useEffect(() => {
    const l: Listener = (np) => setLocal(np);
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEY) setLocal(getProfile());
    };
    window.addEventListener("storage", onStorage);
    return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
  }, []);
  return p;
}

export function useRole(): Role | null { return useProfile()?.role ?? null; }
export function isLoggedIn(): boolean { return !!getProfile(); }
