import type { IncidentRow } from "@/lib/incident-types";

function fmt(ms: number | undefined) {
  if (!ms || ms < 0) return "—";
  return `${(ms / 1000).toFixed(1)}s`;
}

export function MetricsPanel({ incident }: { incident: IncidentRow | null }) {
  const m = incident?.metrics ?? {};
  const triggered  = (m as { triggeredAt?: string }).triggeredAt;
  const classified = (m as { classifiedAt?: string }).classifiedAt;
  const assigned   = (m as { assignedAt?: string }).assignedAt;
  const arrived    = (m as { arrivedAt?: string }).arrivedAt;
  const resolved   = (m as { resolvedAt?: string }).resolvedAt;

  const tToClassify = triggered && classified ? Date.parse(classified) - Date.parse(triggered) : 0;
  const tToAssign   = triggered && assigned   ? Date.parse(assigned)   - Date.parse(triggered) : 0;
  const tToArrive   = triggered && arrived    ? Date.parse(arrived)    - Date.parse(triggered) : 0;
  const tToResolve  = triggered && resolved   ? Date.parse(resolved)   - Date.parse(triggered) : 0;

  const items = [
    { label: "Classify", value: fmt(tToClassify), color: "var(--cyan-glow)" },
    { label: "Assign",   value: fmt(tToAssign),   color: "var(--cyan-glow)" },
    { label: "Arrive",   value: fmt(tToArrive),   color: "var(--amber-glow)" },
    { label: "Resolve",  value: fmt(tToResolve),  color: "var(--emerald-glow)" },
  ];

  return (
    <div className="glass-panel rounded-lg p-4">
      <div className="panel-label mb-3">Response Metrics</div>
      <div className="grid grid-cols-4 gap-2">
        {items.map((it) => (
          <div key={it.label} className="bg-muted/60 rounded-md p-3 text-center">
            <div className="text-2xl font-semibold font-mono tabular-nums" style={{ color: it.color }}>
              {it.value}
            </div>
            <div className="panel-label mt-1 text-[0.58rem]">{it.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
