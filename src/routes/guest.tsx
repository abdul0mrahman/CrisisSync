import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { useRole, setRole, useProfile } from "@/lib/auth";
import { useIncidents } from "@/hooks/use-realtime";
import { triggerIncident, type IncidentType } from "@/lib/orchestrator";
import { OfflineBanner } from "@/components/OfflineBanner";
import {
  Flame, HeartPulse, ShieldAlert, LogOut, MapPin, User,
  Clock, CheckCircle2, Phone, Info, Navigation, AlertTriangle, Zap
} from "lucide-react";
import type { IncidentRow } from "@/lib/incident-types";

export const Route = createFileRoute("/guest")({
  head: () => ({ meta: [{ title: "Guest — CrisisSync" }] }),
  component: GuestPage,
});

const SCENARIOS = [
  { type: "FIRE" as IncidentType, label: "Fire", icon: Flame, color: "var(--crimson-glow)", bg: "bg-red-50 border-red-200", hint: "Stay low. Move to nearest exit. Do not use elevators." },
  { type: "MEDICAL" as IncidentType, label: "Medical", icon: HeartPulse, color: "var(--amber-glow)", bg: "bg-amber-50 border-amber-200", hint: "Stay calm. Do not move the patient. Help is on the way." },
  { type: "THREAT" as IncidentType, label: "Threat", icon: ShieldAlert, color: "var(--violet-glow)", bg: "bg-violet-50 border-violet-200", hint: "Lock your door. Stay away from windows. Do not open for anyone." },
];

const STATUSES = ["TRIGGERED","CLASSIFIED","ASSIGNED","EN_ROUTE","ARRIVED","RESOLVED"] as const;
type Status = typeof STATUSES[number];
const STATUS_LABELS: Record<Status, string> = {
  TRIGGERED: "Triggered", CLASSIFIED: "Classified", ASSIGNED: "Assigned",
  EN_ROUTE: "En Route", ARRIVED: "On Scene", RESOLVED: "Resolved",
};

// Voice announcement helper
function announce(msg: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(msg);
  u.rate = 0.9; u.volume = 1;
  window.speechSynthesis.speak(u);
}

function GuestPage() {
  const role = useRole();
  const profile = useProfile();
  const incidents = useIncidents();
  const [busy, setBusy] = useState<string | null>(null);
  const [safe, setSafe] = useState(false);
  const [etaLeft, setEtaLeft] = useState<number | null>(null);
  const [sosActive, setSosActive] = useState(false); // big SOS state
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevStatusRef = useRef<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem("crisissync.profile") && !localStorage.getItem("crisissync.role"))
      window.location.replace("/login");
  }, [role]);

  const active = incidents.find((i) => i.status !== "RESOLVED") ?? null;
  const scenario = active ? SCENARIOS.find((s) => s.type === active.type) ?? null : null;

  // Announce status changes via voice
  useEffect(() => {
    if (!active) return;
    if (prevStatusRef.current !== active.status) {
      prevStatusRef.current = active.status;
      if (active.status === "ASSIGNED") announce(`Responder assigned. ${active.assigned_to?.name ?? "Help"} is on the way.`);
      if (active.status === "EN_ROUTE") announce("Responder is en route to your location.");
      if (active.status === "ARRIVED") announce("Responder has arrived on scene. You are safe.");
      if (active.status === "RESOLVED") announce("Incident resolved. Please await further instructions.");
    }
  }, [active?.status]);

  // ETA countdown
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (active?.assigned_to?.etaSeconds && active.status === "EN_ROUTE") {
      setEtaLeft(active.assigned_to.etaSeconds);
      timerRef.current = setInterval(() => setEtaLeft((p) => (p !== null && p > 0 ? p - 1 : 0)), 1000);
    } else setEtaLeft(null);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [active?.assigned_to?.etaSeconds, active?.status]);

  const fire = async (t: IncidentType) => {
    setBusy(t); setSafe(false); setSosActive(false);
    try { await triggerIncident(t); } finally { setTimeout(() => setBusy(null), 800); }
  };

  // One-tap SOS — uses room from profile, auto-attaches location
  const fireSOSPanic = async () => {
    if (busy || active) return;
    setSosActive(true);
    announce("SOS signal sent. Help is on the way. Stay calm.");
    await fire("MEDICAL"); // default panic = medical, can be changed
    setSosActive(false);
  };

  const logout = () => { setRole(null); window.location.replace("/login"); };
  const statusIndex = active ? STATUSES.indexOf(active.status as Status) : -1;
  const responderPos = active?.responder_position ?? null;
  const incidentPos = active?.incident_position ?? null;

  return (
    <div className="min-h-screen bg-background flex flex-col" role="main" aria-label="CrisisSync Guest Portal">
      <OfflineBanner />
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-[var(--card)] shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--emerald-glow)] glow-pulse" aria-hidden />
          <span className="text-base font-semibold text-foreground">CrisisSync</span>
          <span className="hidden sm:block text-xs text-muted-foreground ml-1">· Guest</span>
        </div>
        <div className="flex items-center gap-3">
          {profile?.name && (
            <span className="text-xs text-muted-foreground hidden sm:block">
              {profile.name}{profile.detail ? ` · ${profile.detail}` : ""}
            </span>
          )}
          <button onClick={logout} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition" aria-label="Sign out">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row flex-1 min-h-0">
        {/* Left: map */}
        <div className="relative lg:flex-1 h-[55vw] lg:h-auto min-h-[300px] bg-slate-50 border-b lg:border-b-0 lg:border-r border-border overflow-hidden">
          <GuestFloorMap incident={active} responderPos={responderPos} incidentPos={incidentPos} guestDetail={profile?.detail} />
          <div className="absolute bottom-3 left-3 flex flex-col gap-1.5 pointer-events-none">
            <MapLegendItem color="var(--cyan-glow)" label="Your location" />
            {active && <MapLegendItem color={scenario?.color ?? "var(--crimson-glow)"} label="Incident" />}
            {active?.assigned_to && <MapLegendItem color="var(--emerald-glow)" label="Responder" />}
          </div>
          <div className="absolute top-3 left-3 bg-[var(--card)]/90 backdrop-blur-sm rounded-md px-2.5 py-1 border border-border text-xs font-mono text-muted-foreground">
            Hotel A · Live Floor Plan
          </div>
        </div>

        {/* Right: controls */}
        <div className="w-full lg:w-[360px] xl:w-[400px] flex flex-col overflow-y-auto shrink-0">

          {/* ONE-TAP SOS PANIC BUTTON */}
          {!active && (
            <div className="p-4 border-b border-border">
              <button
                onClick={fireSOSPanic}
                disabled={!!busy || !!active}
                aria-label="Emergency SOS — send immediate help request"
                className="w-full rounded-2xl py-5 flex flex-col items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-40 relative overflow-hidden"
                style={{
                  background: "linear-gradient(135deg, #dc2626 0%, #991b1b 100%)",
                  boxShadow: "0 0 32px rgba(220,38,38,0.4), 0 4px 20px rgba(0,0,0,0.3)",
                  border: "2px solid rgba(220,38,38,0.6)",
                }}
              >
                {busy || sosActive
                  ? <div className="w-8 h-8 rounded-full border-4 border-white/40 border-t-white animate-spin" />
                  : <>
                    <Zap className="w-8 h-8 text-white" aria-hidden />
                    <span className="text-xl font-black text-white tracking-widest" style={{ fontFamily: "'Syne', sans-serif" }}>SOS</span>
                    <span className="text-xs text-red-200 font-mono">{profile?.detail ? `Room ${profile.detail} · ` : ""}One tap · Instant alert</span>
                  </>
                }
              </button>
            </div>
          )}

          {/* Specific emergency buttons */}
          <div className="p-4 border-b border-border">
            <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-3">Specify Emergency Type</p>
            <div className="grid grid-cols-3 gap-2">
              {SCENARIOS.map(({ type, label, icon: Icon, color, bg }) => (
                <button
                  key={type}
                  disabled={!!busy || !!active}
                  onClick={() => fire(type)}
                  aria-label={`Report ${label} emergency`}
                  className={`rounded-xl border p-3 flex flex-col items-center gap-1.5 transition disabled:opacity-40 disabled:cursor-not-allowed ${bg} hover:opacity-90 active:scale-95`}
                >
                  {busy === type
                    ? <div className="w-6 h-6 rounded-full border-2 border-current border-t-transparent animate-spin" style={{ color }} />
                    : <Icon className="w-6 h-6" style={{ color }} aria-hidden />
                  }
                  <span className="text-xs font-medium text-foreground">{label}</span>
                </button>
              ))}
            </div>
            {active && <p className="mt-2.5 text-[0.7rem] text-muted-foreground text-center">Signal active · only one incident at a time</p>}
          </div>

          {/* No active incident */}
          {!active && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-green-50 border border-green-200 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-green-500" aria-hidden />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">You're safe</p>
                <p className="text-xs text-muted-foreground mt-0.5">Tap SOS or an emergency type above if you need help</p>
              </div>
              <div className="mt-4 w-full rounded-lg border border-border p-3 text-left space-y-2">
                <p className="text-xs font-medium text-foreground flex items-center gap-1.5"><Info className="w-3.5 h-3.5 text-[var(--cyan-glow)]" aria-hidden /> Emergency Contacts</p>
                <Contact icon={Phone} label="Front Desk" value="Ext. 0" />
                <Contact icon={Phone} label="Security" value="Ext. 911" />
                <Contact icon={Navigation} label="Nearest Exit" value="Floor 3 Stairwell B" />
              </div>
            </div>
          )}

          {/* Active incident panel */}
          {active && scenario && (
            <div className="flex-1 flex flex-col" role="region" aria-live="polite" aria-label="Incident status">
              <div className={`mx-4 mt-4 rounded-xl border p-3.5 ${scenario.bg}`}>
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: scenario.color }} aria-hidden />
                  <div>
                    <p className="text-xs font-semibold mb-0.5" style={{ color: scenario.color }}>{active.type} — Immediate Instructions</p>
                    <p className="text-xs text-foreground leading-relaxed">{scenario.hint}</p>
                  </div>
                </div>
              </div>

              {/* Status progress */}
              <div className="px-4 pt-4">
                <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-2">Response Progress</p>
                <div className="flex items-center gap-0" role="progressbar" aria-label={`Status: ${active.status}`}>
                  {STATUSES.filter(s => s !== "ESCALATED").map((s, i, arr) => {
                    const reached = statusIndex >= STATUSES.indexOf(s);
                    return (
                      <div key={s} className="flex items-center" style={{ flex: i === arr.length - 1 ? "none" : 1 }}>
                        <div className={`w-2.5 h-2.5 rounded-full border-2 transition-all ${reached ? "border-transparent" : "border-border bg-background"}`}
                          style={reached ? { background: scenario.color, borderColor: scenario.color } : {}} />
                        {i < arr.length - 1 && <div className="flex-1 h-0.5 mx-0.5 transition-all" style={{ background: reached ? scenario.color : "var(--border)" }} />}
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between mt-1">
                  {STATUSES.filter(s => s !== "ESCALATED").map((s) => (
                    <span key={s} className="text-[0.58rem] text-muted-foreground" style={statusIndex >= STATUSES.indexOf(s) ? { color: scenario.color } : {}}>
                      {STATUS_LABELS[s]}
                    </span>
                  ))}
                </div>
              </div>

              {/* Responder card */}
              {active.assigned_to && (
                <div className="mx-4 mt-4 rounded-xl border border-border bg-[var(--card)] p-3.5">
                  <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-2">Responder</p>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: `${scenario.color}18` }}>
                      <User className="w-4 h-4" style={{ color: scenario.color }} aria-hidden />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{active.assigned_to.name}</p>
                      <p className="text-xs text-muted-foreground">{active.assigned_to.role}</p>
                    </div>
                    <div className="text-right shrink-0">
                      {active.status === "EN_ROUTE" && etaLeft !== null ? (
                        <><div className="text-lg font-semibold font-mono tabular-nums" style={{ color: scenario.color }}>{etaLeft}s</div><div className="text-[0.6rem] text-muted-foreground">ETA</div></>
                      ) : active.status === "ARRIVED" || active.status === "RESOLVED" ? (
                        <div className="flex items-center gap-1 text-xs text-green-600"><CheckCircle2 className="w-4 h-4" aria-hidden /> On scene</div>
                      ) : (
                        <div className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" aria-hidden /> En route</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Escalation notice */}
              {active.escalated && (
                <div className="mx-4 mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden />
                  <p className="text-xs text-amber-800">Escalated — secondary unit dispatched for additional support.</p>
                </div>
              )}

              <div className="mx-4 mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden /><span>{active.location}</span>
              </div>

              {active.narration && (
                <div className="mx-4 mt-3 rounded-xl bg-muted/60 border border-border p-3">
                  <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-1">System Update</p>
                  <p className="text-sm text-foreground leading-relaxed">{active.narration}</p>
                </div>
              )}

              {(active.status === "ARRIVED" || active.status === "RESOLVED") && !safe && (
                <div className="mx-4 mt-4">
                  <button onClick={() => setSafe(true)}
                    className="w-full rounded-xl py-3 text-sm font-medium text-white flex items-center justify-center gap-2 transition hover:opacity-90 active:scale-95"
                    style={{ background: "var(--emerald-glow)" }} aria-label="Confirm you are safe">
                    <CheckCircle2 className="w-4 h-4" aria-hidden /> I'm Safe — Confirm
                  </button>
                </div>
              )}
              {safe && (
                <div className="mx-4 mt-4 rounded-xl bg-green-50 border border-green-200 p-3 flex items-center gap-2" role="status">
                  <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" aria-hidden />
                  <p className="text-sm text-green-700">Confirmed safe. Thank you — stay in your location until cleared.</p>
                </div>
              )}

              <div className="mx-4 mt-4 mb-4 rounded-xl border border-border p-3 space-y-2">
                <p className="text-xs font-medium text-foreground flex items-center gap-1.5"><Info className="w-3.5 h-3.5 text-[var(--cyan-glow)]" aria-hidden /> Emergency Contacts</p>
                <Contact icon={Phone} label="Front Desk" value="Ext. 0" />
                <Contact icon={Phone} label="Security" value="Ext. 911" />
                <Contact icon={Navigation} label="Nearest Exit" value="Floor 3 — Stairwell B" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Contact({ icon: Icon, label, value }: { icon: typeof Phone; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Icon className="w-3 h-3" aria-hidden /> {label}</div>
      <span className="text-xs font-medium text-foreground">{value}</span>
    </div>
  );
}

function MapLegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 bg-[var(--card)]/80 backdrop-blur-sm rounded px-2 py-1 border border-border">
      <div className="w-2.5 h-2.5 rounded-full" style={{ background: color }} aria-hidden />
      <span className="text-[0.65rem] text-foreground">{label}</span>
    </div>
  );
}

const VW = 600; const VH = 400;
const ROOM_W = 82; const ROOM_H = 110;
const CORRIDOR_Y = 155; const CORRIDOR_H = 90;
const FLOOR3_Y = 16; const FLOOR2_Y = CORRIDOR_Y + CORRIDOR_H + 8;
const ALL_ROOMS = [
  ...["301","302","303","304","305","306"].map((id,i) => ({ id, x: 8 + i*(ROOM_W+4), y: FLOOR3_Y, floor: 3 })),
  ...["201","202","203","204","205","206"].map((id,i) => ({ id, x: 8 + i*(ROOM_W+4), y: FLOOR2_Y, floor: 2 })),
];
function scalePos(p: {x:number;y:number}) { return { x: p.x / 100 * VW, y: p.y / 100 * VH }; }

function GuestFloorMap({ incident, responderPos, incidentPos, guestDetail }: { incident: IncidentRow | null; responderPos: { x: number; y: number } | null; incidentPos: { x: number; y: number } | null; guestDetail?: string; }) {
  const guestRoom = guestDetail?.replace(/room\s*/i, "").trim() ?? null;
  const incidentRoomNum = incident?.location?.match(/\d{3}/)?.[0] ?? null;
  const scenario = incident ? SCENARIOS.find((s) => s.type === incident.type) : null;
  const incColor = scenario?.color ?? "#ef4444";
  const scaledInc = incidentPos ? scalePos(incidentPos) : null;
  const scaledResp = responderPos ? scalePos(responderPos) : null;

  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full h-full" style={{ background: "#f8fafc" }} xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Hotel floor plan with incident and responder positions">
      <defs><pattern id="mapgrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.5" /></pattern></defs>
      <rect width={VW} height={VH} fill="url(#mapgrid)" />
      <rect x="4" y="4" width={VW-8} height={VH-8} rx="4" fill="white" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="4" y={CORRIDOR_Y} width={VW-8} height={CORRIDOR_H} fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="0.5" />
      <text x={VW/2} y={CORRIDOR_Y + CORRIDOR_H/2 + 5} fontSize="11" fill="#94a3b8" textAnchor="middle" fontFamily="monospace" letterSpacing="4">CORRIDOR</text>
      <rect x={VW/2-28} y={CORRIDOR_Y+18} width="56" height="36" rx="3" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1" />
      <text x={VW/2} y={CORRIDOR_Y+40} fontSize="9" fill="#94a3b8" textAnchor="middle" fontFamily="monospace">LIFT</text>
      <rect x="4" y={CORRIDOR_Y} width="24" height={CORRIDOR_H} fill="#e8edf2" stroke="#cbd5e1" strokeWidth="0.5" />
      <text x="16" y={CORRIDOR_Y+CORRIDOR_H/2} fontSize="8" fill="#94a3b8" textAnchor="middle" fontFamily="monospace" transform={`rotate(-90,16,${CORRIDOR_Y+CORRIDOR_H/2})`}>STAIRS</text>
      <rect x={VW-28} y={CORRIDOR_Y} width="24" height={CORRIDOR_H} fill="#e8edf2" stroke="#cbd5e1" strokeWidth="0.5" />
      <text x={VW-16} y={CORRIDOR_Y+CORRIDOR_H/2} fontSize="8" fill="#94a3b8" textAnchor="middle" fontFamily="monospace" transform={`rotate(-90,${VW-16},${CORRIDOR_Y+CORRIDOR_H/2})`}>STAIRS</text>
      <text x={VW/2} y={FLOOR3_Y + ROOM_H/2 + 5} fontSize="10" fill="#cbd5e1" textAnchor="middle" fontFamily="monospace" letterSpacing="3">FLOOR 3</text>
      <text x={VW/2} y={FLOOR2_Y + ROOM_H/2 + 5} fontSize="10" fill="#cbd5e1" textAnchor="middle" fontFamily="monospace" letterSpacing="3">FLOOR 2</text>
      {ALL_ROOMS.map((r) => {
        const isGuest = r.id === guestRoom; const isIncident = r.id === incidentRoomNum;
        return (
          <g key={r.id}>
            <rect x={r.x} y={r.y} width={ROOM_W} height={ROOM_H} rx="3" fill={isGuest ? "#eff6ff" : isIncident ? "#fff1f2" : "white"} stroke={isGuest ? "#3b82f6" : isIncident ? "#fca5a5" : "#cbd5e1"} strokeWidth={isGuest || isIncident ? 2 : 1} />
            <text x={r.x + ROOM_W/2} y={r.y + ROOM_H/2 + 5} fontSize="15" fill={isGuest ? "#2563eb" : isIncident ? "#dc2626" : "#94a3b8"} textAnchor="middle" fontFamily="monospace" fontWeight={isGuest || isIncident ? "700" : "400"}>{r.id}</text>
            {isGuest && <text x={r.x+ROOM_W/2} y={r.y+ROOM_H-12} fontSize="8" fill="#3b82f6" textAnchor="middle" fontFamily="sans-serif">YOU</text>}
          </g>
        );
      })}
      {scaledInc && (
        <g>
          <circle cx={scaledInc.x} cy={scaledInc.y} r="14" fill={incColor} opacity="0.1" />
          <circle cx={scaledInc.x} cy={scaledInc.y} r="8" fill={incColor} opacity="0.2" />
          <circle cx={scaledInc.x} cy={scaledInc.y} r="5" fill={incColor} />
          <circle cx={scaledInc.x} cy={scaledInc.y} r="14" fill="none" stroke={incColor} strokeWidth="1.5" opacity="0.5">
            <animate attributeName="r" values="5;18;5" dur="2s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.5;0;0.5" dur="2s" repeatCount="indefinite" />
          </circle>
        </g>
      )}
      {scaledResp && (
        <g>
          <circle cx={scaledResp.x} cy={scaledResp.y} r="10" fill="#16a34a" opacity="0.15" />
          <circle cx={scaledResp.x} cy={scaledResp.y} r="6" fill="#16a34a" />
          <text x={scaledResp.x} y={scaledResp.y-12} fontSize="9" fill="#16a34a" textAnchor="middle" fontFamily="sans-serif" fontWeight="600">RESP</text>
        </g>
      )}
    </svg>
  );
}
