import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { setRole } from "@/lib/auth";
import { useIncidents, useSystemEvents } from "@/hooks/use-realtime";
import { LiveMap } from "@/components/LiveMap";
import { IncidentTimeline } from "@/components/IncidentTimeline";
import { ActivityStream } from "@/components/ActivityStream";
import { triggerIncident, clearAllIncidents, type IncidentType } from "@/lib/orchestrator";
import { LogOut, LayoutDashboard, Map, Clock, Activity, Flame, HeartPulse, ShieldAlert, RotateCcw, ChevronRight } from "lucide-react";
import type { IncidentRow } from "@/lib/incident-types";

export const Route = createFileRoute("/staff")({
  head: () => ({ meta: [{ title: "Staff — CrisisSync" }] }),
  component: StaffPage,
});

type Tab = "overview" | "map" | "timeline" | "activity";

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: "text-red-600 bg-red-50 border-red-200",
  HIGH: "text-amber-600 bg-amber-50 border-amber-200",
  MODERATE: "text-[var(--cyan-glow)] bg-muted border-[var(--cyan-glow)]",
  PENDING: "text-muted-foreground bg-muted border-border",
};

function StaffPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const incidents = useIncidents();
  const events = useSystemEvents(60);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!localStorage.getItem("crisissync.profile") && !localStorage.getItem("crisissync.role"))
      window.location.replace("/login");
  }, []);

  const active = incidents.find((i) => i.status !== "RESOLVED") ?? null;
  const logout = () => { setRole(null); window.location.replace("/login"); };

  const simulate = async (t: IncidentType) => {
    setBusy(t);
    try { await triggerIncident(t); } finally { setTimeout(() => setBusy(null), 800); }
  };
  const reset = async () => { setBusy("reset"); try { await clearAllIncidents(); } finally { setBusy(null); } };

  const TABS: { id: Tab; icon: typeof LayoutDashboard; label: string }[] = [
    { id: "overview", icon: LayoutDashboard, label: "Overview" },
    { id: "map",      icon: Map,             label: "Map" },
    { id: "timeline", icon: Clock,           label: "Timeline" },
    { id: "activity", icon: Activity,        label: "Activity" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-[var(--card)] shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--emerald-glow)] glow-pulse" />
          <span className="font-semibold text-sm text-foreground">CrisisSync</span>
          <span className="text-xs text-muted-foreground">· Staff</span>
        </div>
        <button onClick={logout} className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition">
          <LogOut className="w-3.5 h-3.5" /> Sign out
        </button>
      </header>

      {/* Tab bar */}
      <nav className="flex border-b border-border bg-[var(--card)] shrink-0 overflow-x-auto">
        {TABS.map(({ id, icon: Icon, label }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-4 py-3 text-xs font-medium whitespace-nowrap border-b-2 transition ${
              tab === id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}>
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </nav>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">

        {/* ── Overview ── */}
        {tab === "overview" && (
          <div className="max-w-2xl mx-auto space-y-4">
            {/* Status bar */}
            <div className={`rounded-xl border p-4 flex items-center gap-3 ${active ? "bg-red-50 border-red-200" : "bg-green-50 border-green-200"}`}>
              <div className={`w-3 h-3 rounded-full shrink-0 ${active ? "bg-red-500" : "bg-green-500"} glow-pulse`} />
              <div>
                <p className={`text-sm font-semibold ${active ? "text-red-700" : "text-green-700"}`}>
                  {active ? `${active.type} incident active — ${active.severity}` : "All clear — systems nominal"}
                </p>
                <p className="text-xs text-muted-foreground">{active ? active.location : "No active incidents"}</p>
              </div>
            </div>

            {/* Active incident detail */}
            {active && (
              <div className="glass-panel rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full border ${SEVERITY_COLOR[active.severity] ?? SEVERITY_COLOR.PENDING}`}>
                      {active.severity}
                    </span>
                    <p className="text-base font-semibold mt-1 text-foreground">{active.type}</p>
                    <p className="text-xs text-muted-foreground">{active.location}</p>
                  </div>
                  <span className="text-xs text-muted-foreground font-mono bg-muted px-2 py-1 rounded">
                    {active.status.replace("_", " ")}
                  </span>
                </div>
                {active.narration && (
                  <p className="text-sm text-foreground leading-relaxed border-l-2 border-border pl-3">{active.narration}</p>
                )}
                {active.assigned_to && (
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-medium shrink-0">
                      {active.assigned_to.name[0]}
                    </div>
                    <div>
                      <p className="font-medium text-foreground text-xs">{active.assigned_to.name}</p>
                      <p className="text-muted-foreground text-xs">{active.assigned_to.role} · ETA {active.assigned_to.etaSeconds}s</p>
                    </div>
                  </div>
                )}
                <button onClick={() => setTab("timeline")} className="w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:underline">
                  View full timeline <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Incident history */}
            {incidents.length > 0 && (
              <div>
                <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-2">Recent Incidents ({incidents.length})</p>
                <div className="space-y-2">
                  {incidents.map((i) => <IncidentRow key={i.id} incident={i} />)}
                </div>
              </div>
            )}

            {/* Simulate controls */}
            <div className="glass-panel rounded-xl p-4">
              <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-3">Simulate Scenario</p>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {[
                  { type: "FIRE" as IncidentType, icon: Flame, color: "text-red-500", bg: "bg-red-50 border-red-200 hover:bg-red-100" },
                  { type: "MEDICAL" as IncidentType, icon: HeartPulse, color: "text-amber-500", bg: "bg-amber-50 border-amber-200 hover:bg-amber-100" },
                  { type: "THREAT" as IncidentType, icon: ShieldAlert, color: "text-violet-500", bg: "bg-violet-50 border-violet-200 hover:bg-violet-100" },
                ].map(({ type, icon: Icon, color, bg }) => (
                  <button key={type} disabled={!!busy} onClick={() => simulate(type)}
                    className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs font-medium transition disabled:opacity-40 active:scale-95 ${bg}`}>
                    {busy === type
                      ? <div className="w-5 h-5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                      : <Icon className={`w-5 h-5 ${color}`} />}
                    <span className="text-foreground">{type.charAt(0) + type.slice(1).toLowerCase()}</span>
                  </button>
                ))}
              </div>
              <button disabled={!!busy} onClick={reset}
                className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-xs text-muted-foreground hover:bg-muted transition disabled:opacity-40">
                {busy === "reset" ? <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent animate-spin rounded-full" /> : <RotateCcw className="w-3.5 h-3.5" />}
                Reset all incidents
              </button>
            </div>
          </div>
        )}

        {/* ── Map ── */}
        {tab === "map" && (
          <div className="max-w-2xl mx-auto" style={{ height: "calc(100vh - 130px)" }}>
            <LiveMap incident={active} fullscreen />
          </div>
        )}

        {/* ── Timeline ── */}
        {tab === "timeline" && (
          <div className="max-w-lg mx-auto">
            <IncidentTimeline incident={active} />
          </div>
        )}

        {/* ── Activity ── */}
        {tab === "activity" && (
          <div className="max-w-2xl mx-auto" style={{ height: "calc(100vh - 130px)" }}>
            <ActivityStream events={events} />
          </div>
        )}

      </div>
    </div>
  );
}

function IncidentRow({ incident }: { incident: IncidentRow }) {
  const resolved = incident.status === "RESOLVED";
  return (
    <div className={`rounded-lg border p-3 ${resolved ? "bg-muted/40 border-border" : "bg-[var(--card)] border-border"}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-medium px-1.5 py-0.5 rounded border ${SEVERITY_COLOR[incident.severity] ?? SEVERITY_COLOR.PENDING}`}>
            {incident.severity}
          </span>
          <span className="text-sm font-medium text-foreground">{incident.type}</span>
        </div>
        <span className={`text-xs font-mono ${resolved ? "text-green-600" : "text-muted-foreground"}`}>
          {incident.status.replace("_", " ")}
        </span>
      </div>
      <p className="text-xs text-muted-foreground mt-1">{incident.location}</p>
      {incident.assigned_to && (
        <p className="text-xs text-muted-foreground mt-0.5">→ {incident.assigned_to.name}</p>
      )}
    </div>
  );
}
