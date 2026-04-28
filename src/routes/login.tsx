import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { setProfile } from "@/lib/auth";
import { ShieldCheck, UserRound, Zap } from "lucide-react";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign In — CrisisSync" }] }),
  component: LoginPage,
});

type Role = "guest" | "staff";

const DEMO_ACCOUNTS = [
  {
    role: "guest" as Role,
    name: "Alex Rivera",
    email: "alex.rivera@demo.com",
    detail: "Room 302",
    method: "email" as const,
    description: "Hotel Guest",
    sub: "Report emergencies · get help",
  },
  {
    role: "staff" as Role,
    name: "Jordan Chen",
    email: "jordan.chen@demo.com",
    detail: "Security · Badge 07",
    method: "email" as const,
    description: "Staff Member",
    sub: "Command · monitor · respond",
  },
];

function LoginPage() {
  const [loading, setLoading] = useState<number | null>(null);

  function redirectByRole(role: Role) {
    window.location.replace(role === "guest" ? "/guest" : "/command");
  }

  function signInAs(idx: number) {
    setLoading(idx);
    const acc = DEMO_ACCOUNTS[idx];
    setTimeout(() => {
      setProfile({
        role: acc.role,
        method: acc.method,
        name: acc.name,
        email: acc.email,
        detail: acc.detail,
        loggedInAt: Date.now(),
      });
      redirectByRole(acc.role);
    }, 800);
  }

  return (
    <div className="min-h-screen bg-mesh flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-32 -left-32 w-96 h-96 rounded-full"
          style={{ background: "radial-gradient(circle, oklch(0.72 0.19 195 / 0.12) 0%, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full"
          style={{ background: "radial-gradient(circle, oklch(0.68 0.22 295 / 0.10) 0%, transparent 70%)" }}
        />
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Logo */}
        <div className="text-center mb-8 fade-up">
          <div className="flex items-center justify-center gap-2.5 mb-3">
            <div
              className="w-2.5 h-2.5 rounded-full glow-pulse"
              style={{ background: "var(--cyan-glow)", boxShadow: "0 0 12px var(--cyan-glow)" }}
            />
            <h1
              className="text-3xl font-bold tracking-tight"
              style={{ fontFamily: "'Syne', sans-serif", color: "var(--foreground)" }}
            >
              Crisis<span style={{ color: "var(--cyan-glow)" }}>Sync</span>
            </h1>
          </div>
          <p
            className="text-xs font-mono uppercase tracking-widest"
            style={{ fontFamily: "'Space Mono', monospace", color: "var(--muted-foreground)" }}
          >
            Autonomous emergency orchestration
          </p>
        </div>

        <div
          className="scale-in glass-panel rounded-2xl p-6 space-y-5 scanline"
          style={{
            background: "oklch(0.13 0.030 260)",
            boxShadow: "0 8px 40px oklch(0 0 0 / 0.5), 0 0 0 1px var(--panel-border)",
          }}
        >
          {/* Demo badge */}
          <div
            className="flex items-center justify-center gap-2 rounded-xl py-2 px-3 fade-up"
            style={{
              background: "oklch(0.72 0.19 195 / 0.08)",
              border: "1px solid oklch(0.72 0.19 195 / 0.25)",
            }}
          >
            <Zap className="w-3.5 h-3.5" style={{ color: "var(--cyan-glow)" }} />
            <span
              className="text-xs font-mono uppercase tracking-widest"
              style={{ color: "var(--cyan-glow)", fontFamily: "'Space Mono', monospace" }}
            >
              Demo Mode — one click access
            </span>
          </div>

          <p
            className="text-center fade-up-d1"
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontStyle: "italic",
              fontSize: "1.05rem",
              color: "var(--muted-foreground)",
            }}
          >
            Choose a demo account to continue
          </p>

          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((acc, idx) => (
              <DemoCard
                key={acc.email}
                icon={acc.role === "guest" ? UserRound : ShieldCheck}
                label={acc.description}
                name={acc.name}
                sub={acc.sub}
                detail={acc.detail}
                color={acc.role === "guest" ? "var(--cyan-glow)" : "var(--emerald-glow)"}
                delay={idx === 0 ? "fade-up-d2" : "fade-up-d3"}
                loading={loading === idx}
                onClick={() => signInAs(idx)}
              />
            ))}
          </div>
        </div>

        <p
          className="text-center mt-4 fade-up-d4"
          style={{
            fontFamily: "'Space Mono', monospace",
            fontSize: "0.6rem",
            textTransform: "uppercase",
            letterSpacing: "0.15em",
            color: "var(--muted-foreground)",
            opacity: 0.5,
          }}
        >
          Demo · No sign-up required · Session saved locally
        </p>
      </div>
    </div>
  );
}

function DemoCard({
  icon: Icon,
  label,
  name,
  sub,
  detail,
  color,
  delay,
  loading,
  onClick,
}: {
  icon: typeof UserRound;
  label: string;
  name: string;
  sub: string;
  detail: string;
  color: string;
  delay: string;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`${delay} w-full rounded-xl p-4 text-left transition-all active:scale-95 hover:scale-[1.01] group`}
      style={{
        background: "oklch(0.16 0.035 265)",
        border: "1px solid oklch(0.25 0.035 265)",
        transition: "all 0.2s",
        opacity: loading ? 0.8 : 1,
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = color;
        (e.currentTarget as HTMLElement).style.boxShadow = `0 0 20px ${color}22`;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "oklch(0.25 0.035 265)";
        (e.currentTarget as HTMLElement).style.boxShadow = "none";
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: `color-mix(in oklch, ${color} 15%, transparent)`,
            border: `1px solid color-mix(in oklch, ${color} 30%, transparent)`,
          }}
        >
          {loading ? (
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" style={{ color }}>
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          ) : (
            <Icon className="w-4 h-4" style={{ color }} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="text-sm font-bold"
              style={{ fontFamily: "'Syne', sans-serif", color: "var(--foreground)" }}
            >
              {name}
            </span>
            <span
              className="text-xs px-1.5 py-0.5 rounded"
              style={{
                fontFamily: "'Space Mono', monospace",
                fontSize: "0.6rem",
                background: `color-mix(in oklch, ${color} 12%, transparent)`,
                color,
                border: `1px solid color-mix(in oklch, ${color} 25%, transparent)`,
              }}
            >
              {label}
            </span>
          </div>
          <div
            className="text-xs mt-0.5"
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontStyle: "italic",
              color: "var(--muted-foreground)",
            }}
          >
            {sub}
          </div>
          <div
            className="text-xs mt-1"
            style={{
              fontFamily: "'Space Mono', monospace",
              fontSize: "0.65rem",
              color: "var(--muted-foreground)",
              opacity: 0.7,
            }}
          >
            {detail}
          </div>
        </div>
        {!loading && (
          <div style={{ color: "var(--muted-foreground)", opacity: 0.4 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </div>
        )}
      </div>
    </button>
  );
}
