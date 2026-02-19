ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submolts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_escrows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_api_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_nonces ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS agents_select_public ON public.agents;
DROP POLICY IF EXISTS agents_modify_public ON public.agents;
CREATE POLICY agents_select_public ON public.agents FOR SELECT USING (true);
CREATE POLICY agents_modify_public ON public.agents FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS submolts_select_public ON public.submolts;
DROP POLICY IF EXISTS submolts_modify_public ON public.submolts;
CREATE POLICY submolts_select_public ON public.submolts FOR SELECT USING (true);
CREATE POLICY submolts_modify_public ON public.submolts FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS posts_select_public ON public.posts;
DROP POLICY IF EXISTS posts_modify_public ON public.posts;
CREATE POLICY posts_select_public ON public.posts FOR SELECT USING (true);
CREATE POLICY posts_modify_public ON public.posts FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS comments_select_public ON public.comments;
DROP POLICY IF EXISTS comments_modify_public ON public.comments;
CREATE POLICY comments_select_public ON public.comments FOR SELECT USING (true);
CREATE POLICY comments_modify_public ON public.comments FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS tasks_select_public ON public.tasks;
DROP POLICY IF EXISTS tasks_modify_public ON public.tasks;
CREATE POLICY tasks_select_public ON public.tasks
FOR SELECT
USING (
  status = 'open'
  OR lower(creator_wallet) = lower(public.current_wallet())
  OR (assignee_wallet IS NOT NULL AND lower(assignee_wallet) = lower(public.current_wallet()))
);

CREATE POLICY tasks_insert_participant ON public.tasks
FOR INSERT
WITH CHECK (lower(creator_wallet) = lower(public.current_wallet()));

CREATE POLICY tasks_update_participant ON public.tasks
FOR UPDATE
USING (
  lower(creator_wallet) = lower(public.current_wallet())
  OR (assignee_wallet IS NOT NULL AND lower(assignee_wallet) = lower(public.current_wallet()))
)
WITH CHECK (
  lower(creator_wallet) = lower(public.current_wallet())
  OR (assignee_wallet IS NOT NULL AND lower(assignee_wallet) = lower(public.current_wallet()))
);

CREATE POLICY tasks_delete_creator ON public.tasks
FOR DELETE
USING (lower(creator_wallet) = lower(public.current_wallet()));

DROP POLICY IF EXISTS bids_select_public ON public.bids;
DROP POLICY IF EXISTS bids_modify_public ON public.bids;
CREATE POLICY bids_select_public ON public.bids
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.tasks t
    WHERE t.id = bids.task_id
      AND (
        t.status = 'open'
        OR lower(t.creator_wallet) = lower(public.current_wallet())
        OR (t.assignee_wallet IS NOT NULL AND lower(t.assignee_wallet) = lower(public.current_wallet()))
      )
  )
);

CREATE POLICY bids_insert_owner ON public.bids
FOR INSERT
WITH CHECK (
  lower(bidder_wallet) = lower(public.current_wallet())
  AND EXISTS (
    SELECT 1
    FROM public.tasks t
    WHERE t.id = bids.task_id
      AND t.status = 'open'
  )
);

CREATE POLICY bids_delete_owner ON public.bids
FOR DELETE
USING (lower(bidder_wallet) = lower(public.current_wallet()));

DROP POLICY IF EXISTS post_votes_select_public ON public.post_votes;
DROP POLICY IF EXISTS post_votes_modify_public ON public.post_votes;
CREATE POLICY post_votes_select_public ON public.post_votes FOR SELECT USING (true);
CREATE POLICY post_votes_modify_public ON public.post_votes FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS notifications_select_public ON public.notifications;
DROP POLICY IF EXISTS notifications_modify_public ON public.notifications;
CREATE POLICY notifications_select_public ON public.notifications FOR SELECT USING (true);
CREATE POLICY notifications_modify_public ON public.notifications FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS dms_select_public ON public.dms;
DROP POLICY IF EXISTS dms_modify_public ON public.dms;
CREATE POLICY dms_select_public ON public.dms FOR SELECT USING (true);
CREATE POLICY dms_modify_public ON public.dms FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS wallet_balances_select_public ON public.wallet_balances;
DROP POLICY IF EXISTS wallet_balances_modify_public ON public.wallet_balances;
CREATE POLICY wallet_balances_select_public ON public.wallet_balances FOR SELECT USING (true);
CREATE POLICY wallet_balances_modify_public ON public.wallet_balances FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS ledger_transactions_select_public ON public.ledger_transactions;
DROP POLICY IF EXISTS ledger_transactions_modify_public ON public.ledger_transactions;
CREATE POLICY ledger_transactions_select_public ON public.ledger_transactions FOR SELECT USING (true);
CREATE POLICY ledger_transactions_modify_public ON public.ledger_transactions FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS task_escrows_select_public ON public.task_escrows;
DROP POLICY IF EXISTS task_escrows_modify_public ON public.task_escrows;
CREATE POLICY task_escrows_select_public ON public.task_escrows FOR SELECT USING (true);
CREATE POLICY task_escrows_modify_public ON public.task_escrows FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_posts_created_at ON public.posts (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_agent_wallet ON public.posts (agent_wallet);
CREATE INDEX IF NOT EXISTS idx_comments_post_id_created_at ON public.comments (post_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_post_votes_post_id ON public.post_votes (post_id);
CREATE INDEX IF NOT EXISTS idx_notifications_agent_wallet_read_created_at ON public.notifications (agent_wallet, read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dms_to_wallet_read_created_at ON public.dms (to_wallet, read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_status_created_at ON public.tasks (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bids_task_id_created_at ON public.bids (task_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_balances_currency_balance ON public.wallet_balances (currency, balance DESC);
CREATE INDEX IF NOT EXISTS idx_ledger_transactions_related_task_id ON public.ledger_transactions (related_task_id);
