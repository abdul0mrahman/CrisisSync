// Shared incident type for components — mirrors the DB row but typed for UI.
export type IncidentRow = {
  id: string;
  type: "FIRE" | "MEDICAL" | "THREAT" | string;
  location: string;
  venue: string;
  severity: string;
  status: string;
  assigned_to: { name: string; role: string; position: { x: number; y: number }; etaSeconds: number } | null;
  timeline: Array<{ status: string; label: string; at: string }>;
  explanation_logs: Array<{ at: string; category: string; text: string }>;
  narration: string;
  metrics: Record<string, number | string>;
  responder_position: { x: number; y: number } | null;
  incident_position: { x: number; y: number } | null;
  escalated: boolean;
  created_at: string;
  updated_at: string;
};

export type SystemEventRow = {
  id: string;
  incident_id: string | null;
  level: string;
  message: string;
  source: string;
  created_at: string;
};
