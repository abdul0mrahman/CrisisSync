import type { IncidentRow } from "@/lib/incident-types";
import { Check, Circle, Loader2 } from "lucide-react";

const STAGES = [
  { key: "TRIGGERED",  label: "SOS Triggered" },
  { key: "CLASSIFIED", label: "Classified" },
  { key: "ASSIGNED",   label: "Responder Assigned" },
  { key: "EN_ROUTE",   label: "En Route" },
  { key: "ARRIVED",    label: "On Scene" },
  { key: "RESOLVED",   label: "Resolved" },
];
const ORDER: Record<string, number> = {
  TRIGGERED:0, CLASSIFIED:1, ASSIGNED:2, EN_ROUTE:3, ESCALATED:3, ARRIVED:4, RESOLVED:5,
};

export function IncidentTimeline({ incident }: { incident: IncidentRow | null }) {
  const currentIdx = incident ? ORDER[incident.status] ?? 0 : -1;
  const timelineMap = new Map(incident?.timeline.map((t) => [t.status, t]) ?? []);

  return (
    <div className="glass-panel rounded-xl p-4 fade-in">
      <p className="panel-label mb-4">Incident Timeline</p>
      {!incident && (
        <p className="flicker" style={{ fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", color: "var(--muted-foreground)", fontSize: "0.9rem" }}>
          No active incident.
        </p>
      )}
      <ol className="space-y-1">
        {STAGES.map((stage, i) => {
          const done = i < currentIdx;
          const active = i === currentIdx;
          const entry = timelineMap.get(stage.key);
          return (
            <li key={stage.key} className={`flex items-start gap-3 ${active ? "data-flow-in" : ""}`}>
              <div className="flex flex-col items-center mt-0.5">
                <div className="w-5 h-5 rounded-full flex items-center justify-center border-2 transition-all"
                  style={{
                    borderColor: done ? "var(--emerald-glow)" : active ? "var(--cyan-glow)" : "var(--border)",
                    background: done ? "oklch(0.70 0.20 158 / 0.15)" : active ? "oklch(0.72 0.19 195 / 0.15)" : "var(--muted)",
                    boxShadow: active ? "0 0 10px var(--cyan-glow)" : "none",
                  }}>
                  {done
                    ? <Check className="w-2.5 h-2.5" style={{ color: "var(--emerald-glow)" }} />
                    : active
                    ? <Loader2 className="w-2.5 h-2.5 animate-spin" style={{ color: "var(--cyan-glow)" }} />
                    : <Circle className="w-2 h-2" style={{ color: "var(--muted-foreground)", opacity: 0.3 }} />}
                </div>
                {i < STAGES.length - 1 && (
                  <div className="w-px h-5 mt-0.5 transition-all"
                    style={{ background: done ? "var(--emerald-glow)" : "var(--border)", opacity: done ? 0.5 : 0.3 }} />
                )}
              </div>
              <div className="flex-1 pb-1">
                <p className="text-xs font-medium transition-all"
                  style={{
                    fontFamily: "'Syne', sans-serif",
                    color: done ? "var(--foreground)" : active ? "var(--cyan-glow)" : "var(--muted-foreground)",
                    opacity: done || active ? 1 : 0.4,
                  }}>
                  {stage.label}
                </p>
                {entry && (
                  <p className="text-[0.6rem] mt-0.5" style={{ fontFamily: "'Space Mono', monospace", color: "var(--muted-foreground)" }}>
                    {new Date(entry.at).toLocaleTimeString()}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {incident?.escalated && (
        <div className="mt-3 px-3 py-2 rounded-lg text-xs data-flow-in"
          style={{ background: "oklch(0.78 0.18 62 / 0.12)", border: "1px solid oklch(0.78 0.18 62 / 0.35)", color: "var(--amber-glow)", fontFamily: "'Syne', sans-serif" }}>
          ⚡ Auto-escalation engaged
        </div>
      )}
    </div>
  );
}
