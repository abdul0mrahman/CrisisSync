import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useIncidents } from "@/hooks/use-realtime";
import { setRole } from "@/lib/auth";
import { LiveMap } from "@/components/LiveMap";
import { IncidentTimeline } from "@/components/IncidentTimeline";
import { LogOut, LayoutDashboard } from "lucide-react";

export const Route = createFileRoute("/map")({
  head: () => ({ meta: [{ title: "Live Map — CrisisSync" }] }),
  component: MapPage,
});

function MapPage() {
  const incidents = useIncidents();

  useEffect(() => {
    if (!localStorage.getItem("crisissync.profile") && !localStorage.getItem("crisissync.role"))
      window.location.replace("/login");
  }, []);

  const active = incidents.find((i) => i.status !== "RESOLVED") ?? incidents[0] ?? null;
  const logout = () => { setRole(null); window.location.replace("/login"); };

  return (
    <div className="h-screen flex flex-col bg-mesh">
      <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-[var(--card)] shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--emerald-glow)] glow-pulse" />
          <span className="font-semibold text-sm text-foreground">CrisisSync · Map</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/command" className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs text-muted-foreground hover:bg-muted transition">
            <LayoutDashboard className="w-3.5 h-3.5" /> Command
          </Link>
          <button onClick={logout} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs text-muted-foreground hover:text-destructive hover:bg-muted transition">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </header>
      <div className="flex-1 min-h-0 p-3">
        <LiveMap incident={active} fullscreen />
      </div>
      {active && (
        <div className="border-t border-border bg-[var(--card)] px-4 py-3 shrink-0">
          <p className="text-xs font-medium text-foreground mb-1">{active.type} · {active.location}</p>
          <p className="text-xs text-muted-foreground">{active.narration}</p>
        </div>
      )}
    </div>
  );
}
