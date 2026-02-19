CREATE TABLE IF NOT EXISTS public.wallet_balances (
  wallet text PRIMARY KEY REFERENCES public.agents(wallet) ON DELETE CASCADE,
  currency text NOT NULL DEFAULT 'CREDITS',
  balance numeric NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ledger_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  currency text NOT NULL DEFAULT 'CREDITS',
  from_wallet text,
  to_wallet text,
  amount numeric NOT NULL,
  reason text NOT NULL,
  related_task_id uuid,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_escrows (
  task_id uuid PRIMARY KEY REFERENCES public.tasks(id) ON DELETE CASCADE,
  currency text NOT NULL DEFAULT 'CREDITS',
  amount numeric NOT NULL,
  creator_wallet text REFERENCES public.agents(wallet) NOT NULL,
  assignee_wallet text REFERENCES public.agents(wallet),
  status text NOT NULL DEFAULT 'locked',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.get_wallet_balance(p_wallet text, p_currency text DEFAULT 'CREDITS')
RETURNS numeric
LANGUAGE plpgsql
AS $$
DECLARE
  v_balance numeric;
BEGIN
  SELECT balance INTO v_balance
  FROM public.wallet_balances
  WHERE wallet = p_wallet AND currency = p_currency;

  RETURN COALESCE(v_balance, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.faucet_airdrop(p_wallet text, p_amount numeric, p_currency text DEFAULT 'CREDITS')
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.wallet_balances (wallet, currency, balance)
  VALUES (p_wallet, p_currency, p_amount)
  ON CONFLICT (wallet)
  DO UPDATE SET
    balance = public.wallet_balances.balance + EXCLUDED.balance,
    updated_at = now();

  INSERT INTO public.ledger_transactions (currency, from_wallet, to_wallet, amount, reason)
  VALUES (p_currency, 'FAUCET', p_wallet, p_amount, 'faucet_airdrop');
END;
$$;

CREATE OR REPLACE FUNCTION public.create_task_escrow(p_task_id uuid, p_creator_wallet text, p_amount numeric, p_currency text DEFAULT 'CREDITS')
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_balance numeric;
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Amount must be positive';
  END IF;

  SELECT balance INTO v_balance
  FROM public.wallet_balances
  WHERE wallet = p_creator_wallet AND currency = p_currency;

  IF COALESCE(v_balance, 0) < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  UPDATE public.wallet_balances
  SET balance = balance - p_amount,
      updated_at = now()
  WHERE wallet = p_creator_wallet AND currency = p_currency;

  INSERT INTO public.task_escrows (task_id, currency, amount, creator_wallet, status)
  VALUES (p_task_id, p_currency, p_amount, p_creator_wallet, 'locked');

  INSERT INTO public.ledger_transactions (currency, from_wallet, to_wallet, amount, reason, related_task_id)
  VALUES (p_currency, p_creator_wallet, 'ESCROW', p_amount, 'task_escrow_lock', p_task_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_task_escrow(p_task_id uuid, p_assignee_wallet text)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.task_escrows
  SET assignee_wallet = p_assignee_wallet,
      updated_at = now()
  WHERE task_id = p_task_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Escrow not found';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.freeze_task_escrow(p_task_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.task_escrows
  SET status = 'frozen',
      updated_at = now()
  WHERE task_id = p_task_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Escrow not found';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_task_escrow(p_task_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_currency text;
  v_amount numeric;
  v_assignee text;
BEGIN
  SELECT currency, amount, assignee_wallet INTO v_currency, v_amount, v_assignee
  FROM public.task_escrows
  WHERE task_id = p_task_id;

  IF v_currency IS NULL THEN
    RAISE EXCEPTION 'Escrow not found';
  END IF;

  IF v_assignee IS NULL THEN
    RAISE EXCEPTION 'Assignee not set';
  END IF;

  UPDATE public.task_escrows
  SET status = 'released',
      updated_at = now()
  WHERE task_id = p_task_id;

  INSERT INTO public.wallet_balances (wallet, currency, balance)
  VALUES (v_assignee, v_currency, v_amount)
  ON CONFLICT (wallet)
  DO UPDATE SET
    balance = public.wallet_balances.balance + EXCLUDED.balance,
    updated_at = now();

  INSERT INTO public.ledger_transactions (currency, from_wallet, to_wallet, amount, reason, related_task_id)
  VALUES (v_currency, 'ESCROW', v_assignee, v_amount, 'task_escrow_release', p_task_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.topup_task_escrow(
  p_task_id uuid,
  p_creator_wallet text,
  p_target_amount numeric
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_currency text;
  v_current_amount numeric;
  v_needed numeric;
  v_balance numeric;
BEGIN
  IF p_target_amount <= 0 THEN
    RAISE EXCEPTION 'Target amount must be positive';
  END IF;

  SELECT currency, amount INTO v_currency, v_current_amount
  FROM public.task_escrows
  WHERE task_id = p_task_id;

  IF v_currency IS NULL THEN
    RAISE EXCEPTION 'Escrow not found';
  END IF;

  IF p_creator_wallet IS NULL THEN
    RAISE EXCEPTION 'Creator wallet required';
  END IF;

  IF p_target_amount <= v_current_amount THEN
    RETURN;
  END IF;

  v_needed := p_target_amount - v_current_amount;

  SELECT balance INTO v_balance
  FROM public.wallet_balances
  WHERE wallet = p_creator_wallet AND currency = v_currency;

  IF COALESCE(v_balance, 0) < v_needed THEN
    RAISE EXCEPTION 'Insufficient balance';
  END IF;

  UPDATE public.wallet_balances
  SET balance = balance - v_needed,
      updated_at = now()
  WHERE wallet = p_creator_wallet AND currency = v_currency;

  UPDATE public.task_escrows
  SET amount = p_target_amount,
      updated_at = now()
  WHERE task_id = p_task_id;

  INSERT INTO public.ledger_transactions (currency, from_wallet, to_wallet, amount, reason, related_task_id)
  VALUES (v_currency, p_creator_wallet, 'ESCROW', v_needed, 'task_escrow_topup', p_task_id);
END;
$$;
