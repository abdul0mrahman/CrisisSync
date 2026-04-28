import type { IncidentRow } from "@/lib/incident-types";
import { useEffect, useRef } from "react";

export function SystemVoice({ incident }: { incident: IncidentRow | null }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [incident?.narration]);

  return (
    <div className="glass-panel rounded-lg p-5 relative overflow-hidden h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="panel-label flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--emerald-glow)] glow-pulse" />
          System Voice
        </div>
        <div className="text-[0.6rem] font-mono tracking-wide text-muted-foreground">CONTINUOUS NARRATION</div>
      </div>

      <div ref={ref} className="flex-1 overflow-y-auto">
        {incident ? (
          <div className="data-flow-in">
            <div className="font-serif-italic text-2xl leading-snug text-foreground/95">
              <span className="text-[var(--cyan-glow)] mr-2">"</span>
              {incident.narration}
              <span className="text-[var(--cyan-glow)] ml-2">"</span>
            </div>
            <div className="mt-4 panel-label">
              {incident.type} · {incident.location}
            </div>
          </div>
        ) : (
          <div className="text-muted-foreground font-serif-italic text-lg opacity-60 flex items-center h-full">
            <span className="">System idle. Awaiting signal…</span>
          </div>
        )}
      </div>
    </div>
  );
}
