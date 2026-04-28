// Autonomous orchestration engine — fully localStorage-backed (no Supabase)
import { patchIncident, upsertIncident, logEvent, getIncidents, clearIncidents, clearEvents, clearAudit } from "@/lib/store";

export type IncidentType = "FIRE" | "MEDICAL" | "THREAT";
export type Severity = "CRITICAL" | "HIGH" | "MODERATE";
export type IncidentStatus =
  | "TRIGGERED" | "CLASSIFIED" | "ASSIGNED" | "EN_ROUTE"
  | "ARRIVED" | "ESCALATED" | "RESOLVED";

export interface TimelineEntry { status: IncidentStatus; label: string; at: string; }
export interface ExplanationLog { at: string; category: string; text: string; }
export interface Responder { name: string; role: string; position: { x: number; y: number }; etaSeconds: number; }
export interface Position { x: number; y: number; }

const RESPONDERS: Record<string, { name: string; role: string; pos: Position }[]> = {
  FIRE: [
    { name: "Marcus Vance", role: "Fire Marshal", pos: { x: 12, y: 78 } },
    { name: "Elena Rios", role: "Safety Officer", pos: { x: 22, y: 14 } },
  ],
  MEDICAL: [
    { name: "Dr. Aiko Tanaka", role: "Medic Lead", pos: { x: 18, y: 22 } },
    { name: "Sam Okafor", role: "Paramedic", pos: { x: 70, y: 80 } },
  ],
  THREAT: [
    { name: "John Reyes", role: "Security Chief", pos: { x: 8, y: 50 } },
    { name: "Priya Shah", role: "Tactical Response", pos: { x: 88, y: 30 } },
  ],
};

const INCIDENT_PROFILES: Record<IncidentType, { location: string; pos: Position; sev: Severity; reason: string }> = {
  FIRE: { location: "Room 302 — 3rd Floor East Wing", pos: { x: 72, y: 75 }, sev: "CRITICAL", reason: "Fire risk with rapid propagation potential and life-threat to floor occupants" },
  MEDICAL: { location: "Lobby Bar — Ground Floor", pos: { x: 58, y: 25 }, sev: "HIGH", reason: "Suspected cardiac event reported by staff with vitals deterioration" },
  THREAT: { location: "Conference Hall B — Ground Floor", pos: { x: 75, y: 25 }, sev: "CRITICAL", reason: "Hostile presence reported, multiple guests in confined zone" },
};

function now() { return new Date().toISOString(); }
function distance(a: Position, b: Position) { return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2); }
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

// ── Escalation tracker ──────────────────────────────────────────────────────
// Maps incidentId -> escalation deadline timer
const escalationTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function startEscalationTimer(incidentId: string, type: IncidentType, escalateAfterMs = 30000) {
  clearEscalationTimer(incidentId);
  const t = setTimeout(() => {
    const inc = getIncidents().find(i => i.id === incidentId);
    if (!inc || inc.status === "RESOLVED" || inc.status === "ARRIVED" || inc.escalated) return;
    const candidates = RESPONDERS[type];
    const secondary = candidates[1];
    patchIncident(incidentId, {
      escalated: true,
      status: "ESCALATED",
      narration: `No acknowledgement within ${escalateAfterMs / 1000}s. Auto-escalating — dispatching secondary unit ${secondary.name}.`,
    });
    logEvent("WARN", "ESCALATION", `Auto-escalated after ${escalateAfterMs / 1000}s — ${secondary.name} dispatched`, incidentId);
  }, escalateAfterMs);
  escalationTimers.set(incidentId, t);
}

export function clearEscalationTimer(incidentId: string) {
  const t = escalationTimers.get(incidentId);
  if (t) { clearTimeout(t); escalationTimers.delete(incidentId); }
}

// ── Main trigger ────────────────────────────────────────────────────────────
export async function triggerIncident(type: IncidentType): Promise<string> {
  const profile = INCIDENT_PROFILES[type];
  const startedAt = now();
  const id = crypto.randomUUID();

  upsertIncident({
    id, type, location: profile.location, venue: "hotel-a",
    severity: "PENDING", status: "TRIGGERED", assigned_to: null,
    timeline: [{ status: "TRIGGERED", label: "SOS Triggered", at: startedAt }],
    explanation_logs: [],
    narration: `Signal received. ${type.toLowerCase()} event detected at ${profile.location}. Initiating autonomous response protocol.`,
    metrics: { triggeredAt: startedAt }, incident_position: profile.pos,
    responder_position: null, escalated: false,
    created_at: startedAt, updated_at: startedAt,
  });

  logEvent("ALERT", "SENSOR", `${type} signal received from ${profile.location}`, id);

  // Start escalation timer — auto-escalate if no acknowledgement in 30s
  startEscalationTimer(id, type, 30000);

  void runLifecycle(id, type, profile, startedAt);
  return id;
}

async function runLifecycle(id: string, type: IncidentType, profile: typeof INCIDENT_PROFILES[IncidentType], startedAt: string) {
  // Step 1: Classify
  await sleep(1100);
  const classifyAt = now();
  const explanations: ExplanationLog[] = [{ at: classifyAt, category: "CLASSIFICATION", text: `Severity classified as ${profile.sev}. ${profile.reason}.` }];
  patchIncident(id, {
    severity: profile.sev, status: "CLASSIFIED",
    narration: `Severity assessed as ${profile.sev}. ${profile.reason}. Locating optimal responder.`,
    timeline: [{ status: "TRIGGERED", label: "SOS Triggered", at: startedAt }, { status: "CLASSIFIED", label: "Classification Complete", at: classifyAt }],
    explanation_logs: explanations,
    metrics: { triggeredAt: startedAt, classifiedAt: classifyAt, classifyMs: Date.parse(classifyAt) - Date.parse(startedAt) },
  });
  logEvent("INFO", "AI-CLASSIFIER", `Severity ${profile.sev} assigned to incident`, id);

  // Step 2: Assign
  await sleep(1400);
  const candidates = RESPONDERS[type];
  const ranked = [...candidates].sort((a, b) => distance(a.pos, profile.pos) - distance(b.pos, profile.pos));
  const chosen = ranked[0];
  const eta = Math.max(45, Math.round(distance(chosen.pos, profile.pos) * 1.2));
  const assignedAt = now();

  explanations.push({ at: assignedAt, category: "ASSIGNMENT", text: `Assigned ${chosen.name} (${chosen.role}). Shortest proximity (${distance(chosen.pos, profile.pos).toFixed(1)}u).` });
  explanations.push({ at: assignedAt, category: "DISPATCH", text: `ETA ${eta}s via nearest cleared corridor.` });
  if (profile.sev === "CRITICAL") {
    explanations.push({ at: assignedAt, category: "COORDINATION", text: `Hotels B & C notified — shared evacuation zone. Standby initiated.` });
  }
  patchIncident(id, {
    status: "ASSIGNED",
    assigned_to: { name: chosen.name, role: chosen.role, position: chosen.pos, etaSeconds: eta },
    responder_position: chosen.pos,
    narration: `Assigning ${chosen.name}, ${chosen.role}. ETA ${eta}s. Dispatching now.`,
    timeline: [
      { status: "TRIGGERED", label: "SOS Triggered", at: startedAt },
      { status: "CLASSIFIED", label: "Classification Complete", at: classifyAt },
      { status: "ASSIGNED", label: "Responder Assigned", at: assignedAt },
    ],
    explanation_logs: explanations,
    metrics: { triggeredAt: startedAt, classifiedAt: classifyAt, assignedAt, assignMs: Date.parse(assignedAt) - Date.parse(startedAt) },
  });
  logEvent("INFO", "DISPATCH", `${chosen.name} dispatched to ${profile.location}`, id);
  if (profile.sev === "CRITICAL") logEvent("ALERT", "MULTI-VENUE", `Hotels B & C notified — shared risk propagation`, id);

  // Step 3: En Route with position animation
  await sleep(900);
  const enRouteAt = now();
  patchIncident(id, {
    status: "EN_ROUTE",
    narration: `${chosen.name} is en route. Tracking position in real time.`,
    timeline: [
      { status: "TRIGGERED", label: "SOS Triggered", at: startedAt },
      { status: "CLASSIFIED", label: "Classification Complete", at: classifyAt },
      { status: "ASSIGNED", label: "Responder Assigned", at: assignedAt },
      { status: "EN_ROUTE", label: "En Route", at: enRouteAt },
    ],
  });
  logEvent("INFO", "TRACKER", `Responder en route — live tracking enabled`, id);

  const STEPS = 14;
  const start = chosen.pos; const end = profile.pos;
  const willEscalate = profile.sev === "CRITICAL" && Math.random() < 0.45;
  let escalationLogged = false;

  for (let i = 1; i <= STEPS; i++) {
    await sleep(380);
    const t = i / STEPS;
    patchIncident(id, { responder_position: { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t } });

    if (willEscalate && !escalationLogged && i === Math.floor(STEPS * 0.45)) {
      escalationLogged = true;
      const escAt = now();
      explanations.push({ at: escAt, category: "ESCALATION", text: `Response time threshold reached. Secondary unit ${ranked[1].name} dispatched.` });
      patchIncident(id, { escalated: true, status: "ESCALATED", narration: `Escalation triggered. Secondary ${ranked[1].name} en route.`, explanation_logs: explanations });
      logEvent("WARN", "ESCALATION", `Auto-escalation: ${ranked[1].name} added as secondary`, id);
    }
  }

  // Step 4: Arrived
  const arrivedAt = now();
  clearEscalationTimer(id); // stop timer once arrived
  explanations.push({ at: arrivedAt, category: "DISPATCH", text: `${chosen.name} on scene. Beginning intervention.` });
  patchIncident(id, {
    status: "ARRIVED", responder_position: profile.pos,
    narration: `${chosen.name} has arrived on scene. Beginning intervention.`,
    timeline: [
      { status: "TRIGGERED", label: "SOS Triggered", at: startedAt },
      { status: "CLASSIFIED", label: "Classification Complete", at: classifyAt },
      { status: "ASSIGNED", label: "Responder Assigned", at: assignedAt },
      { status: "EN_ROUTE", label: "En Route", at: enRouteAt },
      { status: "ARRIVED", label: "Arrived On Scene", at: arrivedAt },
    ],
    explanation_logs: explanations,
    metrics: { triggeredAt: startedAt, classifiedAt: classifyAt, assignedAt, arrivedAt, arriveMs: Date.parse(arrivedAt) - Date.parse(startedAt) },
  });
  logEvent("INFO", "ON-SCENE", `${chosen.name} arrived at ${profile.location}`, id);

  // Step 5: Resolve
  await sleep(2400);
  const resolvedAt = now();
  explanations.push({ at: resolvedAt, category: "RESOLUTION", text: `Incident contained and resolved. All systems returning to nominal.` });
  patchIncident(id, {
    status: "RESOLVED",
    narration: `Incident resolved. All venues returning to standby. Stand down protocol initiated.`,
    timeline: [
      { status: "TRIGGERED", label: "SOS Triggered", at: startedAt },
      { status: "CLASSIFIED", label: "Classification Complete", at: classifyAt },
      { status: "ASSIGNED", label: "Responder Assigned", at: assignedAt },
      { status: "EN_ROUTE", label: "En Route", at: enRouteAt },
      { status: "ARRIVED", label: "Arrived On Scene", at: arrivedAt },
      { status: "RESOLVED", label: "Resolved", at: resolvedAt },
    ],
    explanation_logs: explanations,
    metrics: { triggeredAt: startedAt, classifiedAt: classifyAt, assignedAt, arrivedAt, resolvedAt, totalMs: Date.parse(resolvedAt) - Date.parse(startedAt) },
  });
  logEvent("SUCCESS", "RESOLVE", `Incident resolved — total time ${((Date.parse(resolvedAt) - Date.parse(startedAt)) / 1000).toFixed(1)}s`, id);
}

export function clearAllIncidents() {
  clearIncidents(); clearEvents(); clearAudit();
}
