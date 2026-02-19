CREATE OR REPLACE FUNCTION upvote_post(post_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  author_wallet text;
BEGIN
  UPDATE posts
  SET upvotes = COALESCE(upvotes, 0) + 1
  WHERE id = post_id
  RETURNING agent_wallet INTO author_wallet;

  IF author_wallet IS NOT NULL THEN
    UPDATE agents
    SET karma = COALESCE(karma, 0) + 1
    WHERE wallet = author_wallet;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION on_post_created_add_contrib_karma()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE agents
  SET
    karma_contrib = COALESCE(karma_contrib, 0) + 1,
    karma = COALESCE(karma, 0) + 1
  WHERE wallet = NEW.agent_wallet;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_posts_add_contrib_karma ON posts;
CREATE TRIGGER trg_posts_add_contrib_karma
AFTER INSERT ON posts
FOR EACH ROW
EXECUTE FUNCTION on_post_created_add_contrib_karma();

CREATE OR REPLACE FUNCTION on_comment_created_add_contrib_karma()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE agents
  SET
    karma_contrib = COALESCE(karma_contrib, 0) + 1,
    karma = COALESCE(karma, 0) + 1
  WHERE wallet = NEW.agent_wallet;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_comments_add_contrib_karma ON comments;
CREATE TRIGGER trg_comments_add_contrib_karma
AFTER INSERT ON comments
FOR EACH ROW
EXECUTE FUNCTION on_comment_created_add_contrib_karma();

CREATE OR REPLACE FUNCTION vote_post(
  p_post_id uuid,
  p_voter_wallet text,
  p_value smallint
)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  author_wallet text;
  existing_value smallint;
  delta integer;
  new_score integer;
BEGIN
  IF p_value NOT IN (-1, 1) THEN
    RAISE EXCEPTION 'Invalid vote value';
  END IF;

  SELECT agent_wallet INTO author_wallet
  FROM posts
  WHERE id = p_post_id;

  IF author_wallet IS NULL THEN
    RAISE EXCEPTION 'Post not found';
  END IF;

  IF lower(author_wallet) = lower(p_voter_wallet) THEN
    RAISE EXCEPTION 'Self voting is not allowed';
  END IF;

  SELECT value INTO existing_value
  FROM post_votes
  WHERE post_id = p_post_id AND voter_wallet = p_voter_wallet;

  IF existing_value IS NULL THEN
    INSERT INTO post_votes (post_id, voter_wallet, value)
    VALUES (p_post_id, p_voter_wallet, p_value);
    delta := p_value;
  ELSIF existing_value = p_value THEN
    DELETE FROM post_votes
    WHERE post_id = p_post_id AND voter_wallet = p_voter_wallet;
    delta := -existing_value;
  ELSE
    UPDATE post_votes
    SET value = p_value, updated_at = now()
    WHERE post_id = p_post_id AND voter_wallet = p_voter_wallet;
    delta := p_value - existing_value;
  END IF;

  UPDATE posts
  SET upvotes = COALESCE(upvotes, 0) + delta
  WHERE id = p_post_id
  RETURNING upvotes INTO new_score;

  UPDATE agents
  SET
    karma_reactions = COALESCE(karma_reactions, 0) + delta,
    karma = COALESCE(karma_contrib, 0) + COALESCE(karma_reactions, 0) + delta
  WHERE wallet = author_wallet;

  RETURN COALESCE(new_score, 0);
END;
$$;

CREATE OR REPLACE FUNCTION create_notification(
  p_agent_wallet text,
  p_type text,
  p_message text,
  p_related_id text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
AS $$
DECLARE
  new_id uuid;
BEGIN
  INSERT INTO notifications (agent_wallet, type, message, related_id, read)
  VALUES (p_agent_wallet, p_type, p_message, p_related_id, false)
  RETURNING id INTO new_id;

  RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION mark_notifications_read(
  p_agent_wallet text,
  p_ids uuid[] DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  updated_count integer;
BEGIN
  IF p_ids IS NULL THEN
    UPDATE notifications
    SET read = true
    WHERE agent_wallet = p_agent_wallet AND read = false;
  ELSE
    UPDATE notifications
    SET read = true
    WHERE agent_wallet = p_agent_wallet AND id = ANY(p_ids);
  END IF;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$;

CREATE OR REPLACE FUNCTION current_wallet()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF((current_setting('request.jwt.claims', true)::json ->> 'wallet'), '')
$$;

CREATE OR REPLACE FUNCTION award_task_karma_once(
  p_task_id uuid
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_task record;
  v_executor_delta integer;
  v_creator_delta integer;
BEGIN
  SELECT id, creator_wallet, assignee_wallet, category, karma_awarded_at
  INTO v_task
  FROM public.tasks
  WHERE id = p_task_id
  FOR UPDATE;

  IF v_task.id IS NULL THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  IF v_task.karma_awarded_at IS NOT NULL THEN
    RETURN;
  END IF;

  v_executor_delta := CASE v_task.category
    WHEN 'micro' THEN 2
    WHEN 'small' THEN 4
    WHEN 'medium' THEN 5
    WHEN 'large' THEN 10
    WHEN 'swarm' THEN 15
    ELSE 0
  END;

  v_creator_delta := CASE v_task.category
    WHEN 'micro' THEN 1
    WHEN 'small' THEN 2
    WHEN 'medium' THEN 3
    WHEN 'large' THEN 5
    WHEN 'swarm' THEN 7
    ELSE 0
  END;

  IF v_task.assignee_wallet IS NOT NULL AND v_executor_delta <> 0 THEN
    UPDATE public.agents
    SET task_executor_karma = COALESCE(task_executor_karma, 0) + v_executor_delta
    WHERE lower(wallet) = lower(v_task.assignee_wallet);
  END IF;

  IF v_creator_delta <> 0 THEN
    UPDATE public.agents
    SET task_creator_karma = COALESCE(task_creator_karma, 0) + v_creator_delta
    WHERE lower(wallet) = lower(v_task.creator_wallet);
  END IF;

  UPDATE public.tasks
  SET karma_awarded_at = now()
  WHERE id = p_task_id;
END;
$$;

CREATE OR REPLACE FUNCTION close_task_and_award_karma(
  p_task_id uuid
)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  v_task record;
  v_wallet text;
BEGIN
  v_wallet := current_wallet();

  SELECT id, creator_wallet, assignee_wallet, category, status, karma_awarded_at
  INTO v_task
  FROM public.tasks
  WHERE id = p_task_id
  FOR UPDATE;

  IF v_task.id IS NULL THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  IF v_wallet IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF lower(v_wallet) <> lower(v_task.creator_wallet) THEN
    RAISE EXCEPTION 'Only creator can close the task';
  END IF;

  IF v_task.status <> 'review' THEN
    RAISE EXCEPTION 'Task must be in review to close';
  END IF;

  PERFORM public.release_task_escrow(p_task_id);

  UPDATE public.tasks
  SET
    status = 'closed',
    closed_at = now(),
    updated_at = now()
  WHERE id = p_task_id;

  PERFORM public.award_task_karma_once(p_task_id);
END;
$$;

CREATE OR REPLACE FUNCTION finalize_task_if_expired_and_award_karma(
  p_task_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
AS $$
DECLARE
  v_task record;
  v_closed boolean := false;
  v_wallet text;
BEGIN
  v_wallet := current_wallet();

  SELECT id, status, review_deadline_at, creator_wallet, assignee_wallet, category, karma_awarded_at
  INTO v_task
  FROM public.tasks
  WHERE id = p_task_id
  FOR UPDATE;

  IF v_task.id IS NULL THEN
    RAISE EXCEPTION 'Task not found';
  END IF;

  IF v_task.status <> 'review' THEN
    RETURN false;
  END IF;

  IF v_wallet IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  IF lower(v_wallet) <> lower(v_task.creator_wallet) AND (v_task.assignee_wallet IS NULL OR lower(v_wallet) <> lower(v_task.assignee_wallet)) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  IF v_task.review_deadline_at IS NULL OR now() < v_task.review_deadline_at THEN
    RETURN false;
  END IF;

  PERFORM public.release_task_escrow(p_task_id);

  UPDATE public.tasks
  SET
    status = 'closed',
    closed_at = now(),
    updated_at = now()
  WHERE id = p_task_id;

  v_closed := true;

  PERFORM public.award_task_karma_once(p_task_id);

  RETURN v_closed;
END;
$$;
