import { useState, useEffect } from "react";
import { VENUES, getActiveVenue, setActiveVenue } from "@/lib/store";
import { Building2, ChevronDown, CheckCircle2 } from "lucide-react";

export function VenueSwitcher() {
  const [active, setActive] = useState(getActiveVenue);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setActive(getActiveVenue());
    window.addEventListener("venue-change", handler);
    return () => window.removeEventListener("venue-change", handler);
  }, []);

  const current = VENUES.find(v => v.id === active) ?? VENUES[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-border bg-[var(--card)] text-muted-foreground hover:text-foreground transition"
      >
        <Building2 className="w-3.5 h-3.5 text-[var(--cyan-glow)]" />
        <span className="hidden sm:inline font-medium">{current.name}</span>
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 z-50 w-52 rounded-xl border border-border bg-[var(--card)] shadow-xl overflow-hidden">
            <div className="px-3 py-2 border-b border-border">
              <p className="text-[0.6rem] font-mono uppercase tracking-widest text-muted-foreground">Active Venue</p>
            </div>
            {VENUES.map(v => (
              <button
                key={v.id}
                onClick={() => { setActiveVenue(v.id); setOpen(false); }}
                className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-muted transition text-left"
              >
                <div>
                  <div className="text-sm font-medium text-foreground">{v.name}</div>
                  <div className="text-xs text-muted-foreground">{v.city}</div>
                </div>
                {v.id === active && <CheckCircle2 className="w-4 h-4 text-[var(--emerald-glow)]" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
