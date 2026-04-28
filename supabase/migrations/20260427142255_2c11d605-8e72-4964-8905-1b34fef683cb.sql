
-- Incidents table
CREATE TABLE public.incidents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL,
  location TEXT NOT NULL,
  venue TEXT NOT NULL DEFAULT 'Hotel A',
  severity TEXT NOT NULL DEFAULT 'PENDING',
  status TEXT NOT NULL DEFAULT 'TRIGGERED',
  assigned_to JSONB,
  timeline JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation_logs JSONB NOT NULL DEFAULT '[]'::jsonb,
  narration TEXT NOT NULL DEFAULT '',
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  responder_position JSONB,
  incident_position JSONB,
  escalated BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- System events (global stream)
CREATE TABLE public.system_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  incident_id UUID REFERENCES public.incidents(id) ON DELETE CASCADE,
  level TEXT NOT NULL DEFAULT 'INFO',
  message TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'SYSTEM',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_events ENABLE ROW LEVEL SECURITY;

-- Public access policies (demo prototype)
CREATE POLICY "Public can read incidents" ON public.incidents FOR SELECT USING (true);
CREATE POLICY "Public can insert incidents" ON public.incidents FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can update incidents" ON public.incidents FOR UPDATE USING (true);
CREATE POLICY "Public can delete incidents" ON public.incidents FOR DELETE USING (true);

CREATE POLICY "Public can read events" ON public.system_events FOR SELECT USING (true);
CREATE POLICY "Public can insert events" ON public.system_events FOR INSERT WITH CHECK (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents;
ALTER PUBLICATION supabase_realtime ADD TABLE public.system_events;
ALTER TABLE public.incidents REPLICA IDENTITY FULL;
ALTER TABLE public.system_events REPLICA IDENTITY FULL;

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER incidents_touch BEFORE UPDATE ON public.incidents
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
