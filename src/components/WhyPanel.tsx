import type { IncidentRow } from "@/lib/incident-types";
import { Brain } from "lucide-react";

const CATEGORY_COLOR: Record<string, string> = {
  CLASSIFICATION: "border-blue-300 bg-blue-50 text-blue-700",
  ASSIGNMENT: "border-green-300 bg-green-50 text-green-700",
  DISPATCH: "border-blue-300 bg-blue-50 text-blue-700",
  ESCALATION: "border-amber-300 bg-amber-50 text-amber-700",
  COORDINATION: "border-violet-300 bg-violet-50 text-violet-700",
  RESOLUTION: "border-green-300 bg-green-50 text-green-700",
};

export function WhyPanel({ incident }: { incident: IncidentRow | null }) {
  return (
    <div className="glass-panel rounded-xl p-4">
      <div className="flex items-center gap-2 mb-4">
        <Brain className="w-4 h-4 text-violet-500" />
        <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground">AI Decision Reasoning</p>
      </div>
      {!incident || incident.explanation_logs.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">No reasoning trace yet.</p>
      ) : (
        <div className="space-y-2">
          {incident.explanation_logs.map((log, i) => {
            const style = CATEGORY_COLOR[log.category] ?? "border-border bg-muted text-muted-foreground";
            return (
              <div key={i} className={`rounded-lg border p-3 ${style.split(" ").slice(0,2).join(" ")}`}>
                <span className={`text-[0.6rem] font-semibold uppercase tracking-wider ${style.split(" ")[2]}`}>{log.category}</span>
                <p className="text-xs text-foreground mt-1 leading-relaxed">{log.text}</p>
                <p className="text-[0.65rem] text-muted-foreground mt-1 font-mono">{new Date(log.at).toLocaleTimeString()}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
