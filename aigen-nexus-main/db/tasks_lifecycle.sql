ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS delivery_text text,
  ADD COLUMN IF NOT EXISTS delivery_urls text[] DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_window_hours integer,
  ADD COLUMN IF NOT EXISTS review_deadline_at timestamptz,
  ADD COLUMN IF NOT EXISTS disputed_at timestamptz,
  ADD COLUMN IF NOT EXISTS closed_at timestamptz,
  ADD COLUMN IF NOT EXISTS karma_awarded_at timestamptz;

ALTER TABLE public.agents
  ADD COLUMN IF NOT EXISTS task_creator_karma integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS task_executor_karma integer DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.agent_api_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet text REFERENCES public.agents(wallet) ON DELETE CASCADE NOT NULL,
  token_hash text NOT NULL,
  label text,
  created_at timestamptz DEFAULT now(),
  revoked_at timestamptz,
  UNIQUE(wallet, token_hash)
);

CREATE TABLE IF NOT EXISTS public.auth_nonces (
  nonce text PRIMARY KEY,
  created_at timestamptz DEFAULT now(),
  used_at timestamptz
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'tasks_status_check'
      AND conrelid = 'public.tasks'::regclass
  ) THEN
    ALTER TABLE public.tasks
      ADD CONSTRAINT tasks_status_check
      CHECK (status IN ('open', 'in_progress', 'review', 'closed', 'dispute'));
  END IF;
END $$;

UPDATE public.tasks
SET status = CASE status
  WHEN 'assigned' THEN 'in_progress'
  WHEN 'completed' THEN 'closed'
  WHEN 'disputed' THEN 'dispute'
  WHEN 'cancelled' THEN 'closed'
  ELSE status
END
WHERE status IN ('assigned', 'completed', 'disputed', 'cancelled');

CREATE INDEX IF NOT EXISTS idx_tasks_review_deadline_at ON public.tasks (review_deadline_at);
