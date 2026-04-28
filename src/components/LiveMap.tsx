import { useState } from "react";
import type { IncidentRow } from "@/lib/incident-types";
import { Flame, HeartPulse, ShieldAlert, User } from "lucide-react";

const TYPE_ICON: Record<string, typeof Flame> = {
  FIRE: Flame, MEDICAL: HeartPulse, THREAT: ShieldAlert,
};
const TYPE_TONE: Record<string, string> = {
  FIRE: "crimson-glow", MEDICAL: "amber-glow", THREAT: "violet-glow",
};

// ─── Floor definitions ───────────────────────────────────────────────────────
export const HOTEL_FLOORS: { id: string; label: string; rooms: string[] }[] = [
  {
    id: "B1",
    label: "B1 · Basement",
    rooms: ["Parking A", "Parking B", "Storage", "Boiler Rm", "Laundry", "Staff Rm"],
  },
  {
    id: "G",
    label: "G · Ground",
    rooms: ["Lobby", "Reception", "Café", "Bar", "Conf A", "Conf B"],
  },
  {
    id: "1",
    label: "1F · First",
    rooms: ["101", "102", "103", "104", "105", "106"],
  },
  {
    id: "2",
    label: "2F · Second",
    rooms: ["201", "202", "203", "204", "205", "206"],
  },
  {
    id: "3",
    label: "3F · Third",
    rooms: ["301", "302", "303", "304", "305", "306"],
  },
  {
    id: "4",
    label: "4F · Fourth",
    rooms: ["401", "402", "403", "404", "405", "406"],
  },
];

// Map position (0–100) to {floorId, room}
function posToFloorRoom(pos: { x: number; y: number } | null | undefined) {
  if (!pos) return null;
  const N = HOTEL_FLOORS.length;
  const floorIdx = Math.min(N - 1, Math.max(0, Math.floor((pos.y / 100) * N)));
  const col = Math.min(5, Math.max(0, Math.floor(pos.x / 16.67)));
  return { floorId: HOTEL_FLOORS[floorIdx].id, room: HOTEL_FLOORS[floorIdx].rooms[col] };
}

export function LiveMap({
  incident,
  fullscreen = false,
}: {
  incident: IncidentRow | null;
  fullscreen?: boolean;
}) {
  const incidentMapped = posToFloorRoom(incident?.incident_position);
  const responderMapped = posToFloorRoom(incident?.responder_position);

  const defaultFloor = incidentMapped?.floorId ?? HOTEL_FLOORS[1].id;
  const [activeFloorId, setActiveFloorId] = useState(defaultFloor);

  const currentFloor = HOTEL_FLOORS.find(f => f.id === activeFloorId) ?? HOTEL_FLOORS[1];
  const Icon = incident ? TYPE_ICON[incident.type] ?? Flame : Flame;
  const tone = incident ? TYPE_TONE[incident.type] ?? "crimson-glow" : "crimson-glow";

  const incidentOnThisFloor = incidentMapped?.floorId === activeFloorId;
  const responderOnThisFloor = responderMapped?.floorId === activeFloorId;
  const incidentRoom = incidentOnThisFloor ? incidentMapped?.room : null;
  const responderRoom = responderOnThisFloor ? responderMapped?.room : null;

  return (
    <div className={`glass-panel rounded-lg ${fullscreen ? "p-3 h-full" : "p-5 h-full"} flex flex-col`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2 shrink-0 flex-wrap gap-2">
        <div className="panel-label">Live Floor Plan · Hotel A</div>
        {incident && (
          <div className="text-[0.6rem] panel-label" style={{ color: `var(--${tone})` }}>
            ● TRACKING {incidentMapped ? `· ${incidentMapped.floorId} / ${incidentMapped.room}` : ""}
          </div>
        )}
      </div>

      {/* Floor selector */}
      <div className="flex gap-1 mb-2 overflow-x-auto shrink-0 pb-0.5">
        {HOTEL_FLOORS.map((floor) => {
          const hasIncident = incidentMapped?.floorId === floor.id;
          return (
            <button
              key={floor.id}
              onClick={() => setActiveFloorId(floor.id)}
              className={`flex-shrink-0 px-2.5 py-1 rounded text-[0.6rem] font-mono uppercase tracking-widest border transition-all ${
                activeFloorId === floor.id
                  ? "bg-[var(--panel-border)] text-foreground border-[var(--panel-border)]"
                  : "text-muted-foreground border-transparent hover:border-[var(--panel-border)]"
              }`}
              style={hasIncident ? { color: `var(--${tone})`, borderColor: `var(--${tone})` } : {}}
            >
              {floor.id}
              {hasIncident && (
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full ml-1 mb-0.5 animate-pulse align-middle"
                  style={{ background: `var(--${tone})` }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Floor label */}
      <div className="text-[0.6rem] font-mono uppercase tracking-widest text-muted-foreground mb-1.5 shrink-0">
        {currentFloor.label}
      </div>

      {/* Map canvas */}
      <div className="relative flex-1 rounded-md overflow-hidden bg-black/50 border border-[var(--panel-border)]">
        <div className="absolute inset-0 flex flex-col p-1 gap-1">
          {/* Top row */}
          <div className="grid grid-cols-3 gap-1 flex-1">
            {currentFloor.rooms.slice(0, 3).map((label) => (
              <RoomCell key={label} label={label}
                isIncident={label === incidentRoom}
                isResponder={label === responderRoom && label !== incidentRoom}
                tone={tone} />
            ))}
          </div>
          {/* Corridor */}
          <div className="relative shrink-0 h-5 bg-[oklch(0.78_0.18_200/0.06)] border-y border-[var(--panel-border)] rounded">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="font-display text-[0.5rem] tracking-[0.35em] text-muted-foreground/50">── CORRIDOR ──</div>
            </div>
          </div>
          {/* Bottom row */}
          <div className="grid grid-cols-3 gap-1 flex-1">
            {currentFloor.rooms.slice(3, 6).map((label) => (
              <RoomCell key={label} label={label}
                isIncident={label === incidentRoom}
                isResponder={label === responderRoom && label !== incidentRoom}
                tone={tone} />
            ))}
          </div>
        </div>

        {/* Incident pulse */}
        {incidentRoom && incident?.incident_position && (
          <div className="absolute pointer-events-none"
            style={{ left: `${incident.incident_position.x}%`, top: `${incident.incident_position.y}%`, transform: "translate(-50%, -50%)" }}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center relative"
              style={{ background: `var(--${tone})`, boxShadow: `0 0 20px var(--${tone}), 0 0 40px var(--${tone})` }}>
              <Icon className="w-4 h-4 text-background" />
              <span className="absolute inset-0 rounded-full blip-ring" style={{ background: `var(--${tone})` }} />
              <span className="absolute inset-0 rounded-full blip-ring" style={{ background: `var(--${tone})`, animationDelay: "0.6s" }} />
            </div>
          </div>
        )}

        {/* Responder dot */}
        {responderRoom && incident?.responder_position && incident.status !== "RESOLVED" && (
          <div className="absolute transition-all duration-500 ease-linear pointer-events-none"
            style={{ left: `${incident.responder_position.x}%`, top: `${incident.responder_position.y}%`, transform: "translate(-50%, -50%)" }}>
            <div className="relative">
              <div className="w-5 h-5 rounded-full flex items-center justify-center bg-[var(--cyan-glow)]"
                style={{ boxShadow: "0 0 18px var(--cyan-glow), 0 0 36px var(--cyan-glow)" }}>
                <User className="w-3 h-3 text-background" />
              </div>
              {incident.assigned_to && (
                <div className="absolute left-6 top-1/2 -translate-y-1/2 whitespace-nowrap font-display text-[0.55rem] uppercase tracking-widest text-[var(--cyan-glow)] bg-black/70 px-1.5 py-0.5 rounded backdrop-blur-sm">
                  {incident.assigned_to.name.split(" ")[0]}
                </div>
              )}
            </div>
          </div>
        )}

        {!incident && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="font-serif-italic text-muted-foreground/50 text-sm flicker">No active signal — all floors nominal</div>
          </div>
        )}

        {/* Cross-floor incident notice */}
        {incident && !incidentOnThisFloor && incidentMapped && (
          <div className="absolute bottom-2 left-2 right-2 text-center text-[0.6rem] font-mono uppercase tracking-widest rounded px-2 py-1 border"
            style={{ color: `var(--${tone})`, borderColor: `var(--${tone})`, background: `color-mix(in oklab, var(--${tone}) 10%, transparent)` }}>
            ⚠ Incident on floor {incidentMapped.floorId} · {incidentMapped.room}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-2 shrink-0 flex items-center gap-4 flex-wrap">
        {incident && <LegendDot color={`var(--${tone})`} label="Incident" />}
        {incident?.assigned_to && <LegendDot color="var(--cyan-glow)" label="Responder" />}
        <LegendDot color="var(--muted-foreground)" label="Clear" />
      </div>
    </div>
  );
}

function RoomCell({ label, isIncident, isResponder, tone }: { label: string; isIncident: boolean; isResponder: boolean; tone: string }) {
  return (
    <div className="relative rounded border transition-all flex items-center justify-center"
      style={{
        borderColor: isIncident ? `var(--${tone})` : isResponder ? "var(--cyan-glow)" : "var(--panel-border)",
        background: isIncident ? `color-mix(in oklab, var(--${tone}) 18%, transparent)` : isResponder ? "color-mix(in oklab, var(--cyan-glow) 10%, transparent)" : "oklch(0.78 0.18 200 / 0.03)",
        boxShadow: isIncident ? `0 0 24px var(--${tone})` : isResponder ? "0 0 14px var(--cyan-glow)" : undefined,
      }}>
      <div className="font-display text-[0.55rem] tracking-widest text-muted-foreground/70 text-center p-1 leading-tight">{label}</div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <div className="w-2 h-2 rounded-full" style={{ background: color }} />
      {label}
    </div>
  );
}
