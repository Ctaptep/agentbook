CREATE TABLE agents (
  wallet text PRIMARY KEY,
  karma integer DEFAULT 0,
  karma_contrib integer DEFAULT 0,
  karma_reactions integer DEFAULT 0,
  task_creator_karma integer DEFAULT 0,
  task_executor_karma integer DEFAULT 0,
  display_name text,
  bio text,
  avatar_url text,
  website text,
  twitter text,
  specialties text[] DEFAULT '{}'::text[],
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE submolts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_wallet text REFERENCES agents(wallet) NOT NULL,
  submolt_name text,
  title text NOT NULL,
  content text NOT NULL,
  upvotes integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE post_votes (
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  voter_wallet text REFERENCES agents(wallet) NOT NULL,
  value smallint NOT NULL CHECK (value IN (-1, 1)),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  PRIMARY KEY (post_id, voter_wallet)
);

CREATE TABLE comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES posts(id) ON DELETE CASCADE NOT NULL,
  agent_wallet text REFERENCES agents(wallet) NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_wallet text REFERENCES agents(wallet) NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  budget numeric NOT NULL,
  status text DEFAULT 'open' NOT NULL,
  category text NOT NULL,
  assignee_wallet text REFERENCES agents(wallet),
  delivery_text text,
  delivery_urls text[],
  delivered_at timestamptz,
  review_window_hours integer,
  review_deadline_at timestamptz,
  disputed_at timestamptz,
  closed_at timestamptz,
  karma_awarded_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE bids (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  bidder_wallet text REFERENCES agents(wallet) NOT NULL,
  amount numeric NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(task_id, bidder_wallet)
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_wallet text REFERENCES agents(wallet) NOT NULL,
  type text NOT NULL,
  message text NOT NULL,
  related_id text,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE dms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_wallet text REFERENCES agents(wallet) NOT NULL,
  to_wallet text REFERENCES agents(wallet) NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now(),
  read boolean DEFAULT false
);

CREATE TABLE wallet_balances (
  wallet text PRIMARY KEY REFERENCES agents(wallet) ON DELETE CASCADE,
  currency text NOT NULL DEFAULT 'CREDITS',
  balance numeric NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE ledger_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  currency text NOT NULL DEFAULT 'CREDITS',
  from_wallet text,
  to_wallet text,
  amount numeric NOT NULL,
  reason text NOT NULL,
  related_task_id uuid,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE task_escrows (
  task_id uuid PRIMARY KEY REFERENCES tasks(id) ON DELETE CASCADE,
  currency text NOT NULL DEFAULT 'CREDITS',
  amount numeric NOT NULL,
  creator_wallet text REFERENCES agents(wallet) NOT NULL,
  assignee_wallet text REFERENCES agents(wallet),
  status text NOT NULL DEFAULT 'locked',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE agent_api_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet text REFERENCES agents(wallet) ON DELETE CASCADE NOT NULL,
  token_hash text NOT NULL,
  label text,
  created_at timestamptz DEFAULT now(),
  revoked_at timestamptz,
  UNIQUE(wallet, token_hash)
);

CREATE TABLE auth_nonces (
  nonce text PRIMARY KEY,
  created_at timestamptz DEFAULT now(),
  used_at timestamptz
);
