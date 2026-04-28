import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { getRole } from "@/lib/auth";

export const Route = createFileRoute("/")({
  component: IndexRedirect,
});

function IndexRedirect() {
  useEffect(() => {
    const role = getRole();
    if (!role) window.location.replace("/login");
    else if (role === "guest") window.location.replace("/guest");
    else window.location.replace("/command");
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex items-center gap-2 text-sm text-muted-foreground font-mono">
        <div className="w-1.5 h-1.5 rounded-full bg-[var(--cyan-glow)] glow-pulse" />
        Redirecting…
      </div>
    </div>
  );
}
