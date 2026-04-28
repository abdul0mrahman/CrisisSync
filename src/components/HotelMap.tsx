import { useState } from "react";
import type { IncidentRow } from "@/lib/incident-types";
import { Flame, HeartPulse, ShieldAlert } from "lucide-react";
import { HOTEL_FLOORS } from "./LiveMap";

const TYPE_COLOR: Record<string, string> = {
  FIRE: "var(--crimson-glow)",
  MEDICAL: "var(--amber-glow)",
  THREAT: "var(--violet-glow)",
};

function posToFloorRoom(pos: { x: number; y: number } | null | undefined) {
  if (!pos) return null;
  const N = HOTEL_FLOORS.length;
  const floorIdx = Math.min(N - 1, Math.max(0, Math.floor((pos.y / 100) * N)));
  const col = Math.min(5, Math.max(0, Math.floor(pos.x / 16.67)));
  return { floorId: HOTEL_FLOORS[floorIdx].id, room: HOTEL_FLOORS[floorIdx].rooms[col] };
}

export function HotelMap({ incident, className = "" }: { incident: IncidentRow | null; className?: string }) {
  const incidentMapped = posToFloorRoom(incident?.incident_position);
  const responderMapped = posToFloorRoom(incident?.responder_position);
  const incColor = incident ? (TYPE_COLOR[incident.type] ?? "var(--crimson-glow)") : "";

  const defaultFloor = incidentMapped?.floorId ?? HOTEL_FLOORS[1].id;
  const [activeFloorId, setActiveFloorId] = useState(defaultFloor);
  const currentFloor = HOTEL_FLOORS.find(f => f.id === activeFloorId) ?? HOTEL_FLOORS[1];

  const incidentRoom = incidentMapped?.floorId === activeFloorId ? incidentMapped.room : null;
  const responderRoom = responderMapped?.floorId === activeFloorId ? responderMapped.room : null;

  return (
    <div className={`glass-panel rounded-xl overflow-hidden flex flex-col ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border shrink-0">
        <span className="text-xs font-mono uppercase tracking-wide text-muted-foreground">Hotel A · Live Floor Plan</span>
        {incident && (
          <span className="flex items-center gap-1.5 text-xs font-medium" style={{ color: incColor }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: incColor }} />
            Tracking · {incidentMapped ? `${incidentMapped.floorId}/${incidentMapped.room}` : incident.location}
          </span>
        )}
      </div>

      {/* Floor tabs */}
      <div className="flex gap-1 px-3 pt-2 pb-1 overflow-x-auto shrink-0 border-b border-border">
        {HOTEL_FLOORS.map((floor) => {
          const hasIncident = incidentMapped?.floorId === floor.id;
          return (
            <button
              key={floor.id}
              onClick={() => setActiveFloorId(floor.id)}
              className={`flex-shrink-0 px-2.5 py-1 rounded text-[0.6rem] font-mono uppercase tracking-widest border transition-all ${
                activeFloorId === floor.id
                  ? "bg-muted text-foreground border-border"
                  : "text-muted-foreground border-transparent hover:border-border"
              }`}
              style={hasIncident ? { color: incColor, borderColor: incColor } : {}}
            >
              {floor.id}
              {hasIncident && (
                <span className="inline-block w-1.5 h-1.5 rounded-full ml-1 mb-0.5 animate-pulse align-middle"
                  style={{ background: incColor }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Map grid */}
      <div className="flex-1 overflow-auto p-3">
        <div className="text-[0.6rem] font-mono uppercase tracking-widest text-muted-foreground mb-1.5 px-0.5">
          {currentFloor.label}
        </div>
        <div className="space-y-1.5 min-w-[320px]">
          {/* Top 3 rooms */}
          <div className="grid grid-cols-3 gap-1.5">
            {currentFloor.rooms.slice(0, 3).map(room => (
              <RoomCell key={room} room={room} incidentRoom={incidentRoom} responderRoom={responderRoom} incColor={incColor} incident={incident} />
            ))}
          </div>
          {/* Corridor */}
          <div className="text-center text-[0.5rem] font-mono tracking-widest text-muted-foreground/50 py-0.5 border-y border-dashed border-border">
            ── CORRIDOR ──
          </div>
          {/* Bottom 3 rooms */}
          <div className="grid grid-cols-3 gap-1.5">
            {currentFloor.rooms.slice(3, 6).map(room => (
              <RoomCell key={room} room={room} incidentRoom={incidentRoom} responderRoom={responderRoom} incColor={incColor} incident={incident} />
            ))}
          </div>

          {/* Cross-floor notice */}
          {incident && !incidentRoom && incidentMapped && (
            <div className="mt-2 text-center text-[0.6rem] font-mono uppercase tracking-widest rounded px-2 py-1 border"
              style={{ color: incColor, borderColor: incColor, background: `color-mix(in oklab, ${incColor} 8%, transparent)` }}>
              ⚠ Incident on floor {incidentMapped.floorId} · {incidentMapped.room}
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="px-4 py-2 border-t border-border flex items-center gap-4 shrink-0 flex-wrap">
        {incident && <LegendDot color={incColor} label="Incident" />}
        {incident?.assigned_to && <LegendDot color="var(--emerald-glow)" label="Responder" />}
        <LegendDot color="var(--muted-foreground)" label="Clear" />
      </div>
    </div>
  );
}

function RoomCell({ room, incidentRoom, responderRoom, incColor, incident }: {
  room: string; incidentRoom: string | null; responderRoom: string | null;
  incColor: string; incident: IncidentRow | null;
}) {
  const isIncident = room === incidentRoom;
  const isResponder = room === responderRoom && room !== incidentRoom;
  return (
    <div className={`relative rounded-lg border text-center py-3 px-1 transition-all text-xs font-medium ${
      isIncident ? "text-white" : isResponder ? "bg-green-50 border-green-300 text-green-700" : "bg-muted/40 border-border text-muted-foreground"
    }`}
      style={isIncident ? { background: incColor, borderColor: incColor } : {}}>
      {room}
      {isIncident && (
        <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center">
          {incident?.type === "FIRE" && <Flame className="w-2 h-2" style={{ color: incColor }} />}
          {incident?.type === "MEDICAL" && <HeartPulse className="w-2 h-2" style={{ color: incColor }} />}
          {incident?.type === "THREAT" && <ShieldAlert className="w-2 h-2" style={{ color: incColor }} />}
        </div>
      )}
      {isResponder && (
        <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-green-500 text-white flex items-center justify-center text-[7px]">R</div>
      )}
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
