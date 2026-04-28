import type { IncidentRow } from "@/lib/incident-types";
import { Flame, HeartPulse, ShieldAlert, User } from "lucide-react";

const TYPE_ICON: Record<string, typeof Flame> = {
  FIRE: Flame, MEDICAL: HeartPulse, THREAT: ShieldAlert,
};

const TYPE_TONE: Record<string, string> = {
  FIRE: "crimson-glow", MEDICAL: "amber-glow", THREAT: "violet-glow",
};

// A stylized hotel floor: rooms grid, corridors, elevator zone.
export function FloorPlan({ incident }: { incident: IncidentRow | null }) {
  const Icon = incident ? TYPE_ICON[incident.type] ?? Flame : Flame;
  const tone = incident ? TYPE_TONE[incident.type] ?? "crimson-glow" : "crimson-glow";

  return (
    <div className="glass-panel rounded-lg p-5 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="panel-label">Live Floor Plan · Hotel A</div>
        {incident && (
          <div className="text-[0.6rem] panel-label" style={{ color: `var(--${tone})` }}>
            ● TRACKING
          </div>
        )}
      </div>

      <div className="relative flex-1 rounded-md overflow-hidden bg-black/40 border border-[var(--panel-border)]">
        {/* SVG floor */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          {/* outer wall */}
          <rect x="2" y="2" width="96" height="96" fill="none" stroke="oklch(0.78 0.18 200 / 0.3)" strokeWidth="0.4" />
          {/* corridor */}
          <rect x="2" y="46" width="96" height="8" fill="oklch(0.78 0.18 200 / 0.04)" />
          <line x1="2" y1="46" x2="98" y2="46" stroke="oklch(0.78 0.18 200 / 0.2)" strokeWidth="0.2" />
          <line x1="2" y1="54" x2="98" y2="54" stroke="oklch(0.78 0.18 200 / 0.2)" strokeWidth="0.2" />

          {/* room grid - top */}
          {[10, 25, 40, 55, 70, 85].map((x, i) => (
            <g key={"t" + i}>
              <rect x={x - 6} y={6} width="12" height="36" fill="none" stroke="oklch(0.78 0.18 200 / 0.18)" strokeWidth="0.25" />
              <text x={x} y={11} fontSize="2.2" fill="oklch(0.78 0.18 200 / 0.4)" textAnchor="middle" fontFamily="Orbitron, sans-serif">
                30{i + 1}
              </text>
            </g>
          ))}
          {/* room grid - bottom */}
          {[10, 25, 40, 55, 70, 85].map((x, i) => (
            <g key={"b" + i}>
              <rect x={x - 6} y={58} width="12" height="36" fill="none" stroke="oklch(0.78 0.18 200 / 0.18)" strokeWidth="0.25" />
              <text x={x} y={63} fontSize="2.2" fill="oklch(0.78 0.18 200 / 0.4)" textAnchor="middle" fontFamily="Orbitron, sans-serif">
                {i === 0 ? "LOBBY" : i === 2 ? "CONF B" : `21${i}`}
              </text>
            </g>
          ))}

          {/* path line from responder to incident */}
          {incident?.incident_position && incident.responder_position && (
            <line
              x1={incident.responder_position.x}
              y1={incident.responder_position.y}
              x2={incident.incident_position.x}
              y2={incident.incident_position.y}
              stroke={`oklch(0.82 0.18 200 / 0.6)`}
              strokeWidth="0.4"
              strokeDasharray="1.5 1.5"
              className="glow-pulse"
            />
          )}
        </svg>

        {/* Incident pulse */}
        {incident?.incident_position && (
          <div
            className="absolute"
            style={{
              left: `${incident.incident_position.x}%`,
              top: `${incident.incident_position.y}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center relative"
              style={{
                background: `var(--${tone})`,
                boxShadow: `0 0 20px var(--${tone}), 0 0 40px var(--${tone})`,
              }}
            >
              <Icon className="w-3.5 h-3.5 text-background" />
              <span
                className="absolute inset-0 rounded-full blip-ring"
                style={{ background: `var(--${tone})` }}
              />
              <span
                className="absolute inset-0 rounded-full blip-ring"
                style={{ background: `var(--${tone})`, animationDelay: "0.6s" }}
              />
            </div>
          </div>
        )}

        {/* Responder dot */}
        {incident?.responder_position && incident.status !== "RESOLVED" && (
          <div
            className="absolute transition-all duration-500 ease-linear"
            style={{
              left: `${incident.responder_position.x}%`,
              top: `${incident.responder_position.y}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <div className="relative">
              <div
                className="w-5 h-5 rounded-full flex items-center justify-center bg-[var(--cyan-glow)]"
                style={{ boxShadow: "0 0 18px var(--cyan-glow), 0 0 36px var(--cyan-glow)" }}
              >
                <User className="w-3 h-3 text-background" />
              </div>
              {incident.assigned_to && (
                <div className="absolute left-6 top-1/2 -translate-y-1/2 whitespace-nowrap font-display text-[0.55rem] uppercase tracking-widest text-[var(--cyan-glow)] bg-black/60 px-1.5 py-0.5 rounded backdrop-blur-sm">
                  {incident.assigned_to.name.split(" ")[0]}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
