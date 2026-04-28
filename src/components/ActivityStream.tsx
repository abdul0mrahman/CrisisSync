import type { SystemEventRow } from "@/lib/incident-types";

const LEVEL_STYLE: Record<string, { bg: string; color: string }> = {
  INFO:    { bg: "oklch(0.72 0.19 195 / 0.15)", color: "var(--cyan-glow)" },
  ALERT:   { bg: "oklch(0.65 0.26 22 / 0.15)",  color: "var(--crimson-glow)" },
  WARN:    { bg: "oklch(0.78 0.18 62 / 0.15)",   color: "var(--amber-glow)" },
  SUCCESS: { bg: "oklch(0.70 0.20 158 / 0.15)",  color: "var(--emerald-glow)" },
};

export function ActivityStream({ events }: { events: SystemEventRow[] }) {
  return (
    <div className="glass-panel rounded-xl p-4 h-full flex flex-col fade-in">
      <div className="flex items-center justify-between mb-3 shrink-0">
        <p className="panel-label">Activity Log</p>
        <span className="text-xs px-2 py-0.5 rounded-full font-mono"
          style={{ background: "oklch(0.72 0.19 195 / 0.12)", color: "var(--cyan-glow)", border: "1px solid oklch(0.72 0.19 195 / 0.25)" }}>
          {events.length}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto space-y-0.5 text-xs">
        {events.length === 0 && (
          <p className="flicker" style={{ fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic", color: "var(--muted-foreground)", fontSize: "0.9rem" }}>
            No activity yet.
          </p>
        )}
        {events.map((e) => {
          const style = LEVEL_STYLE[e.level] ?? { bg: "var(--muted)", color: "var(--muted-foreground)" };
          return (
            <div key={e.id} className="ticker-in flex items-start gap-2 py-1.5 border-b last:border-0" style={{ borderColor: "var(--border)" }}>
              <span className="shrink-0 text-[0.6rem] mt-0.5 tabular-nums" style={{ fontFamily: "'Space Mono', monospace", color: "var(--muted-foreground)" }}>
                {new Date(e.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </span>
              <span className="text-[0.6rem] font-bold px-1.5 py-0.5 rounded shrink-0"
                style={{ background: style.bg, color: style.color, fontFamily: "'Space Mono', monospace" }}>
                {e.level}
              </span>
              <span className="leading-relaxed" style={{ color: "var(--foreground)", opacity: 0.85 }}>{e.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
