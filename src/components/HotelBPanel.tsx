import type { IncidentRow } from "@/lib/incident-types";
import { Building2, ShieldCheck } from "lucide-react";

export function HotelBPanel({ incident }: { incident: IncidentRow | null }) {
  const isCritical = incident?.severity === "CRITICAL" && incident.status !== "RESOLVED";
  const isResolved = incident?.status === "RESOLVED";

  return (
    <div className={`glass-panel rounded-lg p-4 transition-all ${isCritical ? "glass-panel-critical" : ""}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="panel-label flex items-center gap-2">
          <Building2 className="w-3.5 h-3.5 text-[var(--cyan-glow)]" />
          Hotel B · Multi-Venue Coordination
        </div>
        <div
          className="font-display text-[0.6rem] uppercase tracking-widest px-2 py-0.5 rounded"
          style={{
            color: isCritical ? "var(--crimson-glow)" : isResolved ? "var(--emerald-glow)" : "var(--muted-foreground)",
            background: isCritical ? "oklch(0.65 0.26 25 / 0.15)" : "transparent",
            border: `1px solid ${isCritical ? "var(--crimson-glow)" : isResolved ? "var(--emerald-glow)" : "var(--panel-border)"}`,
          }}
        >
          {isCritical ? "STANDBY MODE" : isResolved ? "STAND DOWN" : "NOMINAL"}
        </div>
      </div>

      {isCritical ? (
        <div className="mt-3 space-y-1.5">
          <div className="text-sm font-serif-italic text-[var(--crimson-glow)] text-glow-crimson">
            Risk propagated from Hotel A
          </div>
          <div className="text-xs text-foreground/80">
            Shared evacuation coordination active. Standby responders alerted. Egress routes clear.
          </div>
        </div>
      ) : isResolved ? (
        <div className="mt-2 flex items-center gap-2 text-sm text-[var(--emerald-glow)]">
          <ShieldCheck className="w-4 h-4" />
          All clear — operations resumed
        </div>
      ) : (
        <div className="mt-2 text-xs text-muted-foreground font-serif-italic">
          Monitoring shared risk channel. No active incidents.
        </div>
      )}
    </div>
  );
}
