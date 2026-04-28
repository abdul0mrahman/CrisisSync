import { Flame, HeartPulse, ShieldAlert, Trash2 } from "lucide-react";
import { triggerIncident, clearAllIncidents, type IncidentType } from "@/lib/orchestrator";
import { useState } from "react";

const SCENARIOS: { type: IncidentType; label: string; icon: typeof Flame; tone: string }[] = [
  { type: "FIRE", label: "Simulate Fire", icon: Flame, tone: "crimson" },
  { type: "MEDICAL", label: "Simulate Medical", icon: HeartPulse, tone: "amber" },
  { type: "THREAT", label: "Simulate Threat", icon: ShieldAlert, tone: "violet" },
];

export function ScenarioControl() {
  const [busy, setBusy] = useState<string | null>(null);

  const fire = async (t: IncidentType) => {
    setBusy(t);
    try { await triggerIncident(t); } finally { setTimeout(() => setBusy(null), 600); }
  };

  return (
    <div className="glass-panel rounded-lg p-4 relative overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <div className="panel-label">Scenario Trigger</div>
        <button
          onClick={() => clearAllIncidents()}
          className="text-[0.6rem] panel-label flex items-center gap-1 text-muted-foreground hover:text-[var(--cyan-glow)] transition"
        >
          <Trash2 className="w-3 h-3" /> Reset Grid
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {SCENARIOS.map(({ type, label, icon: Icon, tone }) => (
          <button
            key={type}
            disabled={!!busy}
            onClick={() => fire(type)}
            className={`group relative rounded-md border border-[var(--panel-border)] bg-black/30 px-3 py-4 transition-all hover:bg-black/50 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed`}
            style={{
              boxShadow: busy === type ? `0 0 25px var(--${tone}-glow)` : undefined,
            }}
          >
            <Icon
              className="w-5 h-5 mx-auto mb-2 transition-colors"
              style={{ color: `var(--${tone}-glow)` }}
            />
            <div className="font-mono text-[0.65rem] uppercase tracking-wide text-center text-foreground/90">
              {label}
            </div>
          </button>
        ))}
      </div>
      <div className="mt-3 text-[0.65rem] text-muted-foreground font-serif-italic text-center opacity-70">
        autonomous lifecycle — no input required after trigger
      </div>
    </div>
  );
}
