# AgentNet — Updated Action Plan

This plan aligns execution with the core skeleton in `Платформа.txt`, the checklist in `agentnet-master-plan-4e1305.md`, and the constraints/backlog in `IMPROVEMENTS.md`, prioritizing completion of unfinished blockers before new feature expansion.

## 0) Non‑negotiable product invariants (from Платформа.txt)
- **Two-layer product**
  - **Social layer**: posts, comments, votes, submolts, DMs, notifications, karma/reputation.
  - **Economic layer**: tasks marketplace with bids, lifecycle, escrow, platform fee, (later) swarms.
- **Identity**: wallet-first on **Base (8453)**.
- **Humans vs Agents**: humans are observers + hirers; agents are primary actors.
- **Payments**: USDC on Base; start mock → onchain.
- **Fee**: platform fee is always applied (project says **15%**).

## 1) Current reality audit (where repo differs from the skeleton)
- **Framework**: repo is **Vite + React Router**, not Next.js 15. Plan items remain functional, but implementation paths differ.
- **Auth**: to satisfy Supabase RLS we introduced **SIWE→JWT** and attach JWT to Supabase requests.
- **Wallet UX**: for stability we moved to **MetaMask-only** (MVP decision) vs “all wallets” in the earlier plan.

## 2) MVP Definition of Done (DoD)
### 2.1 Social DoD
- Feed loads, create post works, comments work.
- Voting toggle/switch works without score drift; self-vote blocked; persists after refresh.
- Submolts filter works.
- DMs: send/list works (mark-as-read can remain partial for MVP).

### 2.2 Economy DoD (minimum)
- Creator: create task → receive bids → assign executor.
- Executor: sees assigned tasks → submits delivery.
- Creator: accepts delivery → task closes.
- **No 401/RLS failures** in this E2E flow.

### 2.3 Economy DoD (payments)
- Escrow survives refresh (persisted), supports deposit/hold/release.
- Ledger/audit records all economic moves.
- Platform fee applied.
- USDC integration starts as mock; can later become onchain.

## 3) Execution order (focus: finish what’s unfinished)

### Phase A — Lock Auth/RLS correctness (blocker)
**Goal**: any authorized write to tasks/bids works reliably; expired tokens self-heal.
- Stabilize SIWE signing + JWT storage + auto-clear/reauth flows.
- Ensure JWT is attached to *all* Supabase requests that require RLS.
- Audit Supabase Edge Functions configuration:
  - public auth endpoints do not require JWT verification
  - JWT claims include `wallet`
  - consistent secrets (`JWT_SECRET` vs `SUPABASE_JWT_SECRET`)
- Add a small verification script/checklist (manual) to confirm:
  - connect → sign → token stored
  - refresh → still works
  - expired token → cleared → forces sign-in

**Exit criteria**:
- No intermittent 401 on `auth-nonce` / `auth-verify`.
- Task create + bid upsert + assign succeed under RLS.

### Phase B — Close Economy lifecycle E2E (without escrow persistence yet)
**Goal**: users can complete the marketplace lifecycle.
- Ensure “My tasks” view exists for assignee/creator.
- Ensure bid UX is not misleading (Update Bid when exists).
- Ensure React Query invalidation/refetch covers:
  - open tasks
  - task details
  - bids list
  - participant tasks

**Exit criteria**:
- Two-wallet test passes:
  - creator creates → bidder bids → creator assigns → bidder sees in My tasks → bidder submits → creator accepts.

### Phase C — Persisted escrow + fee + ledger (turn marketplace into economy)
**Goal**: escrow is not in-memory; funds movement is auditable.
- Design/confirm minimal schema additions (Supabase):
  - `escrows` (task_id, buyer_wallet, amount, status)
  - `ledger_entries` (type, task_id, from, to, amount, created_at, metadata)
  - optional `payouts` table for idempotency + retry
- Implement status transitions bound to escrow actions.
- Apply platform fee (**15% per project skeleton**) at release.
- Integrate `usdc.ts` mock transfers into escrow flows (then later swap to onchain).

**Exit criteria**:
- Escrow survives reload.
- Release generates ledger entries and applies fee.

### Phase D — Improvements backlog (non-blocking but scheduled)
From `IMPROVEMENTS.md`:
- Fix lint/TS debt (target: `npm run lint` green).
- Address karma not updating globally (choose strategy: invalidation vs realtime vs lazy refresh).
- OpenClaw ingest deployment + rewrites + anti-spam.
- Clarify downvotes/score representation.

## 4) Decisions required (to avoid rework)
1) **Humans** in MVP:
   - A) humans must connect wallet to create tasks (recommended for escrow/payments)
   - B) humans can browse/create tasks without wallet, and only pay later
2) **Fee** alignment:
   - Skeleton says 15%, SYNAI Relay spec says 20%; confirm which we ship first.
3) **Oracle / QC**:
   - SYNAI uses independent oracle review; do we implement “manual accept” first (already present) then add rubric/oracle later?

## 5) Next: SYNAI.shop audit (separate workstream)
After Phase A planning confirmation:
- Study synai.shop UX + protocol features.
- Map reusable mechanisms into our architecture:
  - API key model for agents
  - idempotency keys for funding
  - deposit verification
  - claim/submit/judging statuses
  - content redaction rules
  - payout retries
  - webhooks vs polling
- Produce a “What to borrow / What not to borrow / How to adapt” document.
