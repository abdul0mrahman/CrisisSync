// localStorage-backed reactive store — replaces Supabase for demo
import type { IncidentRow, SystemEventRow } from "@/lib/incident-types";

const INC_KEY = "crisissync.incidents";
const EVT_KEY = "crisissync.events";
const AUDIT_KEY = "crisissync.audit";
const VENUE_KEY = "crisissync.venue";

type Listener = () => void;
const incListeners = new Set<Listener>();
const evtListeners = new Set<Listener>();

// ── Venues ──────────────────────────────────────
export const VENUES = [
  { id: "hotel-a", name: "Hotel A", city: "Hyderabad" },
  { id: "hotel-b", name: "Hotel B", city: "Secunderabad" },
  { id: "hotel-c", name: "Hotel C", city: "Gachibowli" },
];

export function getActiveVenue(): string {
  return localStorage.getItem(VENUE_KEY) ?? "hotel-a";
}
export function setActiveVenue(id: string) {
  localStorage.setItem(VENUE_KEY, id);
  window.dispatchEvent(new Event("venue-change"));
}

// ── Incidents ────────────────────────────────────
export function getIncidents(): IncidentRow[] {
  try { return JSON.parse(localStorage.getItem(INC_KEY) ?? "[]"); } catch { return []; }
}

export function saveIncidents(rows: IncidentRow[]) {
  localStorage.setItem(INC_KEY, JSON.stringify(rows));
  incListeners.forEach(l => l());
}

export function upsertIncident(row: IncidentRow) {
  const all = getIncidents();
  const idx = all.findIndex(i => i.id === row.id);
  if (idx >= 0) all[idx] = row; else all.unshift(row);
  saveIncidents(all);
}

export function patchIncident(id: string, patch: Partial<IncidentRow>) {
  const all = getIncidents();
  const idx = all.findIndex(i => i.id === id);
  if (idx < 0) return;
  all[idx] = { ...all[idx], ...patch, updated_at: new Date().toISOString() };
  saveIncidents(all);
  // Audit every status change
  if (patch.status) appendAudit({
    id: crypto.randomUUID(),
    incident_id: id,
    at: new Date().toISOString(),
    action: `Status → ${patch.status}`,
    actor: "System",
    detail: (patch as { narration?: string }).narration ?? "",
  });
}

export function clearIncidents() {
  localStorage.removeItem(INC_KEY);
  incListeners.forEach(l => l());
}

export function onIncidents(fn: Listener) { incListeners.add(fn); return () => incListeners.delete(fn); }

// ── Events ───────────────────────────────────────
export function getEvents(limit = 80): SystemEventRow[] {
  try { return (JSON.parse(localStorage.getItem(EVT_KEY) ?? "[]") as SystemEventRow[]).slice(0, limit); }
  catch { return []; }
}

export function logEvent(level: string, source: string, message: string, incident_id?: string) {
  const row: SystemEventRow = { id: crypto.randomUUID(), incident_id: incident_id ?? null, level, source, message, created_at: new Date().toISOString() };
  const all = getEvents(200);
  all.unshift(row);
  localStorage.setItem(EVT_KEY, JSON.stringify(all.slice(0, 200)));
  evtListeners.forEach(l => l());
  return row;
}

export function clearEvents() { localStorage.removeItem(EVT_KEY); evtListeners.forEach(l => l()); }
export function onEvents(fn: Listener) { evtListeners.add(fn); return () => evtListeners.delete(fn); }

// ── Audit Trail ──────────────────────────────────
export type AuditEntry = { id: string; incident_id: string; at: string; action: string; actor: string; detail: string };

export function getAudit(): AuditEntry[] {
  try { return JSON.parse(localStorage.getItem(AUDIT_KEY) ?? "[]"); } catch { return []; }
}
export function appendAudit(entry: AuditEntry) {
  const all = getAudit();
  all.unshift(entry);
  localStorage.setItem(AUDIT_KEY, JSON.stringify(all.slice(0, 500)));
}
export function clearAudit() { localStorage.removeItem(AUDIT_KEY); }

// ── Offline queue ────────────────────────────────
const Q_KEY = "crisissync.offlineq";
export type QueuedAction = { id: string; type: string; payload: unknown; at: string };

export function enqueueAction(type: string, payload: unknown) {
  const q: QueuedAction[] = JSON.parse(localStorage.getItem(Q_KEY) ?? "[]");
  q.push({ id: crypto.randomUUID(), type, payload, at: new Date().toISOString() });
  localStorage.setItem(Q_KEY, JSON.stringify(q));
}
export function getQueue(): QueuedAction[] {
  return JSON.parse(localStorage.getItem(Q_KEY) ?? "[]");
}
export function clearQueue() { localStorage.removeItem(Q_KEY); }
