import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { setRole } from "@/lib/auth";
import { useIncidents, useSystemEvents } from "@/hooks/use-realtime";
import { triggerIncident, clearAllIncidents, type IncidentType } from "@/lib/orchestrator";
import { IncidentTimeline } from "@/components/IncidentTimeline";
import { ActivityStream } from "@/components/ActivityStream";
import { LiveMap } from "@/components/LiveMap";
import { MetricsPanel } from "@/components/MetricsPanel";
import { WhyPanel } from "@/components/WhyPanel";
import { AuditTrail } from "@/components/AuditTrail";
import { VenueSwitcher } from "@/components/VenueSwitcher";
import { OfflineBanner } from "@/components/OfflineBanner";
import { LogOut, Map, Users, Flame, HeartPulse, ShieldAlert, RotateCcw, LayoutDashboard, Brain, Activity, Clock, BarChart2, Shield, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/command")({
  head: () => ({ meta: [{ title: "Command — CrisisSync" }] }),
  component: CommandPage,
});

type Tab = "overview" | "map" | "reasoning" | "activity" | "metrics" | "audit";

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: "text-red-600 bg-red-50 border-red-200",
  HIGH: "text-amber-600 bg-amber-50 border-amber-200",
  MODERATE: "text-[var(--cyan-glow)] bg-muted border-[var(--cyan-glow)]",
  PENDING: "text-muted-foreground bg-muted border-border",
};

function CommandPage() {
  const [tab, setTab] = useState<Tab>("overview");
  const incidents = useIncidents();
  const events = useSystemEvents(80);
  const [busy, setBusy] = useState<string | null>(null);
  const [now, setNow] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("crisissync.profile") && !localStorage.getItem("crisissync.role"))
      window.location.replace("/login");
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date().toLocaleTimeString([], { hour12: false })), 1000);
    setNow(new Date().toLocaleTimeString([], { hour12: false }));
    return () => clearInterval(t);
  }, []);

  const active = incidents.find((i) => i.status !== "RESOLVED") ?? incidents[0] ?? null;
  const logout = () => { setRole(null); window.location.replace("/login"); };
  const simulate = async (t: IncidentType) => { setBusy(t); try { await triggerIncident(t); } finally { setTimeout(() => setBusy(null), 800); } };
  const reset = async () => { setBusy("reset"); try { await clearAllIncidents(); } finally { setBusy(null); } };

  const TABS = [
    { id: "overview" as Tab, icon: LayoutDashboard, label: "Overview" },
    { id: "map" as Tab,      icon: Map,             label: "Map" },
    { id: "reasoning" as Tab,icon: Brain,           label: "AI Reasoning" },
    { id: "activity" as Tab, icon: Activity,        label: "Activity" },
    { id: "metrics" as Tab,  icon: BarChart2,       label: "Metrics" },
    { id: "audit" as Tab,    icon: Shield,          label: "Audit" },
  ];

  return (
    <div className="min-h-screen bg-mesh flex flex-col" role="main" aria-label="CrisisSync Command Center">
      <OfflineBanner />

      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-[var(--card)] shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--emerald-glow)] glow-pulse" aria-hidden />
          <span className="font-bold text-sm text-foreground" style={{ fontFamily: "'Syne', sans-serif" }}>CrisisSync</span>
          <span className="text-xs text-muted-foreground hidden sm:inline">· Command Center</span>
        </div>
        <div className="flex items-center gap-3">
          <VenueSwitcher />
          <span className="font-mono text-xs text-muted-foreground tabular-nums hidden sm:block" suppressHydrationWarning>{now}</span>
          <Link to="/staff" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition">
            <Users className="w-3.5 h-3.5" /><span className="hidden sm:inline">Staff</span>
          </Link>
          <Link to="/map" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition">
            <Map className="w-3.5 h-3.5" /><span className="hidden sm:inline">Map</span>
          </Link>
          <button onClick={logout} className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1 transition" aria-label="Sign out">
            <LogOut className="w-3.5 h-3.5" /><span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      {/* Tab bar */}
      <nav className="flex border-b border-border bg-[var(--card)] shrink-0 overflow-x-auto" role="tablist" aria-label="Command center tabs">
        {TABS.map(({ id, icon: Icon, label }) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-4 py-3 text-xs font-medium whitespace-nowrap border-b-2 transition ${
              tab === id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}>
            <Icon className="w-3.5 h-3.5" aria-hidden /><span className="hidden sm:inline">{label}</span><span className="sm:hidden">{label.split(" ")[0]}</span>
          </button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5">

        {/* Overview */}
        {tab === "overview" && (
          <div className="max-w-2xl mx-auto space-y-4">
            {/* Live status */}
            <div className={`rounded-xl border p-4 ${active ? "bg-red-50 border-red-200" : "bg-green-50 border-green-200"}`} role="status">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full shrink-0 glow-pulse ${active ? "bg-red-500" : "bg-green-500"}`} aria-hidden />
                <div className="flex-1">
                  <p className={`text-sm font-semibold ${active ? "text-red-700" : "text-green-700"}`}>
                    {active ? `${active.type} — ${active.severity}` : "All clear — nominal"}
                  </p>
                  <p className="text-xs text-muted-foreground">{active?.location ?? `${incidents.length} incidents tracked`}</p>
                </div>
              </div>
            </div>

            {/* Active incident */}
            {active && (
              <div className="glass-panel rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full border ${SEVERITY_COLOR[active.severity] ?? ""}`}>{active.severity}</span>
                    <p className="text-lg font-semibold text-foreground mt-1">{active.type}</p>
                    <p className="text-xs text-muted-foreground">{active.location}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="text-xs text-muted-foreground font-mono bg-muted px-2 py-1 rounded shrink-0">{active.status.replace("_"," ")}</span>
                    {active.escalated && (
                      <span className="flex items-center gap-1 text-[0.6rem] font-mono px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-700">
                        <AlertTriangle className="w-2.5 h-2.5" aria-hidden /> ESCALATED
                      </span>
                    )}
                  </div>
                </div>
                {active.narration && <p className="text-sm text-foreground border-l-2 border-border pl-3 leading-relaxed">{active.narration}</p>}
                {active.assigned_to && (
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-semibold shrink-0">{active.assigned_to.name[0]}</div>
                    <div>
                      <p className="text-xs font-medium text-foreground">{active.assigned_to.name}</p>
                      <p className="text-xs text-muted-foreground">{active.assigned_to.role} · ETA {active.assigned_to.etaSeconds}s</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Simulate */}
            <div className="glass-panel rounded-xl p-4">
              <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-3">Simulate Emergency</p>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {[
                  { type: "FIRE" as IncidentType, icon: Flame, color: "text-red-500", bg: "bg-red-50 border-red-200 hover:bg-red-100" },
                  { type: "MEDICAL" as IncidentType, icon: HeartPulse, color: "text-amber-500", bg: "bg-amber-50 border-amber-200 hover:bg-amber-100" },
                  { type: "THREAT" as IncidentType, icon: ShieldAlert, color: "text-violet-500", bg: "bg-violet-50 border-violet-200 hover:bg-violet-100" },
                ].map(({ type, icon: Icon, color, bg }) => (
                  <button key={type} disabled={!!busy} onClick={() => simulate(type)} aria-label={`Simulate ${type} incident`}
                    className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs font-medium transition disabled:opacity-40 active:scale-95 ${bg}`}>
                    {busy === type ? <div className="w-5 h-5 border-2 border-current border-t-transparent animate-spin rounded-full" /> : <Icon className={`w-5 h-5 ${color}`} aria-hidden />}
                    <span className="text-foreground">{type.charAt(0) + type.slice(1).toLowerCase()}</span>
                  </button>
                ))}
              </div>
              <button disabled={!!busy} onClick={reset} aria-label="Reset all incidents"
                className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-xs text-muted-foreground hover:bg-muted transition disabled:opacity-40">
                {busy === "reset" ? <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent animate-spin rounded-full" /> : <RotateCcw className="w-3.5 h-3.5" aria-hidden />} Reset all
              </button>
            </div>

            {/* Incident list */}
            {incidents.length > 0 && (
              <div>
                <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground mb-2">All Incidents ({incidents.length})</p>
                <div className="space-y-2">
                  {incidents.map((i) => (
                    <div key={i.id} className="rounded-lg border border-border bg-[var(--card)] p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">{i.type} · {i.location}</span>
                        <div className="flex items-center gap-1.5">
                          {i.escalated && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" aria-label="Escalated" />}
                          <span className={`text-xs px-1.5 py-0.5 rounded border ${SEVERITY_COLOR[i.severity] ?? ""}`}>{i.severity}</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{i.status.replace("_"," ")} {i.assigned_to ? `· ${i.assigned_to.name}` : ""}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "map" && (
          <div className="max-w-2xl mx-auto" style={{ height: "calc(100vh - 130px)" }}>
            <LiveMap incident={active} fullscreen />
          </div>
        )}

        {tab === "reasoning" && (
          <div className="max-w-lg mx-auto space-y-4">
            <IncidentTimeline incident={active} />
            <WhyPanel incident={active} />
          </div>
        )}

        {tab === "activity" && (
          <div className="max-w-2xl mx-auto" style={{ height: "calc(100vh - 130px)" }}>
            <ActivityStream events={events} />
          </div>
        )}

        {tab === "metrics" && (
          <div className="max-w-lg mx-auto">
            <MetricsPanel incident={active} />
          </div>
        )}

        {tab === "audit" && (
          <div className="max-w-2xl mx-auto">
            <AuditTrail />
          </div>
        )}
      </div>
    </div>
  );
}
