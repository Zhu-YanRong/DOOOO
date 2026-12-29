CREATE TABLE IF NOT EXISTS public.gardens (
  owner_id TEXT PRIMARY KEY NOT NULL DEFAULT auth.uid(),
  rev INTEGER NOT NULL DEFAULT 0 CHECK (rev >= 0),
  body JSONB NOT NULL,
  modified TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.gardens ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gardens TO authenticated;
DROP POLICY IF EXISTS "DODO users own their garden" ON public.gardens;
CREATE POLICY "DODO users own their garden" ON public.gardens FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
