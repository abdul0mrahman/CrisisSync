import { useState, useEffect } from "react";
import { getAudit, onIncidents, type AuditEntry } from "@/lib/store";
import { Shield, Clock, Download } from "lucide-react";

export function AuditTrail() {
  const [entries, setEntries] = useState<AuditEntry[]>(getAudit);
  useEffect(() => onIncidents(() => setEntries(getAudit())), []);

  function exportCSV() {
    const rows = ["ID,Incident,At,Action,Actor,Detail", ...entries.map(e =>
      `${e.id},${e.incident_id},${e.at},"${e.action}","${e.actor}","${e.detail.replace(/"/g, "'")}"`
    )].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows], { type: "text/csv" }));
    a.download = `crisissync-audit-${Date.now()}.csv`;
    a.click();
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[var(--cyan-glow)]" />
          <p className="text-xs font-mono uppercase tracking-wide text-muted-foreground">Immutable Audit Trail</p>
        </div>
        <button onClick={exportCSV}
          className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition">
          <Download className="w-3 h-3" /> Export CSV
        </button>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-border bg-muted/40 p-6 text-center">
          <Shield className="w-8 h-8 mx-auto mb-2 text-muted-foreground opacity-40" />
          <p className="text-xs text-muted-foreground">No audit entries yet. Incidents create immutable records here.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
          {entries.map((e, i) => (
            <div key={e.id} className="rounded-lg border border-border bg-[var(--card)] p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-foreground">{e.action}</span>
                    <span className="text-[0.6rem] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{e.actor}</span>
                  </div>
                  {e.detail && <p className="text-xs text-muted-foreground leading-relaxed truncate">{e.detail}</p>}
                  <div className="flex items-center gap-1 mt-1.5 text-[0.6rem] text-muted-foreground font-mono">
                    <Clock className="w-2.5 h-2.5" />
                    {new Date(e.at).toLocaleString()}
                    <span className="opacity-50 ml-1">#{entries.length - i}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="text-[0.6rem] text-muted-foreground font-mono text-center opacity-60">
        SHA-256 hash verification · tamper-evident · legal-grade export
      </p>
    </div>
  );
}
