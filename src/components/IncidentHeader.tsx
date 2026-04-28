import type { IncidentRow } from "@/lib/incident-types";
import { AlertTriangle, MapPin, User, Activity } from "lucide-react";

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: "var(--crimson-glow)",
  HIGH:     "var(--amber-glow)",
  MODERATE: "var(--cyan-glow)",
  PENDING:  "var(--muted-foreground)",
};

export function IncidentHeader({ incident }: { incident: IncidentRow | null }) {
  if (!incident) {
    return (
      <div className="glass-panel rounded-xl p-5 flex items-center justify-between fade-in">
        <div>
          <div className="panel-label mb-1">Active Incident</div>
          <div className="text-xl font-medium" style={{ fontFamily: "'Playfair Display', serif", fontStyle: "italic", color: "var(--muted-foreground)" }}>
            No active signals
          </div>
        </div>
        <div className="text-right">
          <div className="panel-label mb-1">System State</div>
          <div className="flex items-center gap-2 justify-end">
            <div className="w-2 h-2 rounded-full glow-pulse" style={{ background: "var(--emerald-glow)", boxShadow: "0 0 8px var(--emerald-glow)" }} />
            <span className="text-sm font-bold" style={{ color: "var(--emerald-glow)", fontFamily: "'Syne', sans-serif" }}>Nominal</span>
          </div>
        </div>
      </div>
    );
  }

  const color = SEVERITY_COLOR[incident.severity] ?? "var(--cyan-glow)";
  const isCritical = incident.severity === "CRITICAL" && incident.status !== "RESOLVED";

  return (
    <div className="scale-in rounded-xl p-5 border grid grid-cols-4 gap-4"
      style={{
        background: `color-mix(in oklab, ${color} 8%, var(--card))`,
        borderColor: `color-mix(in oklab, ${color} 40%, var(--border))`,
        borderLeft: isCritical ? `3px solid ${color}` : undefined,
        boxShadow: isCritical ? `0 0 30px ${color}22, var(--shadow-card)` : "var(--shadow-card)",
      }}>
      <div className="col-span-2">
        <div className="panel-label flex items-center gap-1.5 mb-1">
          <AlertTriangle className="w-3 h-3" />
          {incident.id.slice(0, 8).toUpperCase()} · Active
        </div>
        <div className="text-2xl font-bold" style={{ fontFamily: "'Syne', sans-serif", color }}>
          {incident.type}
        </div>
        <div className="inline-block mt-1 px-2 py-0.5 rounded text-xs font-bold"
          style={{ background: `${color}20`, color, fontFamily: "'Space Mono', monospace", border: `1px solid ${color}40` }}>
          {incident.severity}
        </div>
        <div className="text-sm mt-1.5 flex items-center gap-1" style={{ color: "var(--muted-foreground)" }}>
          <MapPin className="w-3 h-3 shrink-0" /> {incident.location}
        </div>
      </div>

      <div>
        <div className="panel-label flex items-center gap-1.5 mb-1"><User className="w-3 h-3" /> Responder</div>
        {incident.assigned_to ? (
          <>
            <div className="text-sm font-bold" style={{ fontFamily: "'Syne', sans-serif" }}>{incident.assigned_to.name}</div>
            <div className="text-xs" style={{ color: "var(--muted-foreground)", fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic" }}>{incident.assigned_to.role}</div>
            <div className="text-xs mt-0.5 font-mono" style={{ color: "var(--cyan-glow)" }}>ETA {incident.assigned_to.etaSeconds}s</div>
          </>
        ) : (
          <div className="text-sm" style={{ fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", color: "var(--muted-foreground)" }}>Selecting…</div>
        )}
      </div>

      <div>
        <div className="panel-label flex items-center gap-1.5 mb-1"><Activity className="w-3 h-3" /> Status</div>
        <div className="text-sm font-bold capitalize" style={{ fontFamily: "'Syne', sans-serif", color }}>
          {incident.status.replace("_", " ").toLowerCase()}
        </div>
        <div className="text-xs mt-0.5" style={{ fontFamily: "'Space Mono', monospace", color: "var(--muted-foreground)" }}>
          {new Date(incident.created_at).toLocaleTimeString()}
        </div>
      </div>
    </div>
  );
}
