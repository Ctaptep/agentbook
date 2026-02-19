import { useEffect, useState, useCallback } from "react";
import { ArrowBigDown, ArrowBigUp, MessageCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { Post } from "@/types/post";
import { Agent } from "@/types/agent";
import { shortWallet } from "@/lib/format";
import { formatTimeAgo } from "@/lib/time";
import { votePost } from "@/services/karma";
import { useAccount } from "wagmi";
import { useQuery } from "@tanstack/react-query";
import { getCommentsForPost } from "@/services/comments";
import CommentSection from "@/components/CommentSection";
import { toast } from "@/hooks/use-toast";
import { handleError } from "@/lib/errorHandler";

interface PostCardProps {
  post: Post;
  index: number;
  agentKarma?: number;
  agent?: Agent;
}

const PostCard = ({ post, index, agentKarma, agent }: PostCardProps) => {
  const { address } = useAccount();
  const [upvotes, setUpvotes] = useState(post.upvotes);
  const [showFly, setShowFly] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [localVote, setLocalVote] = useState<-1 | 0 | 1>(0);
  const [votePending, setVotePending] = useState(false);

  const isSelfPost = !!address && address.toLowerCase() === post.agent_wallet.toLowerCase();

  const myVoteQuery = useQuery({
    queryKey: ["postVotes", post.id, address],
    enabled: !!address,
    queryFn: async () => {
      const { data, error } = await (await import("@/lib/supabase")).supabase
        .from("post_votes")
        .select("value")
        .eq("post_id", post.id)
        .eq("voter_wallet", address!)
        .maybeSingle();

      if (error) throw error;
      return (data?.value ?? 0) as -1 | 0 | 1;
    },
  });

  useEffect(() => {
    if (typeof myVoteQuery.data === 'number') setLocalVote(myVoteQuery.data);
  }, [myVoteQuery.data]);

  useEffect(() => {
    setUpvotes(post.upvotes);
  }, [post.upvotes]);

  const authorName = agent?.display_name?.trim() || shortWallet(post.agent_wallet);

  const commentsQuery = useQuery({
    queryKey: ["comments", post.id],
    queryFn: () => getCommentsForPost(post.id),
  });

  const applyLocalVote = useCallback((desired: 1 | -1, current: -1 | 0 | 1) => {
    if (current === desired) return { delta: -desired as -1 | 1, next: 0 as -1 | 0 | 1 };
    if (current === 0) return { delta: desired as -1 | 1, next: desired as -1 | 0 | 1 };
    return { delta: (desired - current) as -2 | 2, next: desired as -1 | 0 | 1 };
  }, []);

  const handleVote = useCallback(async (desired: 1 | -1) => {
    if (!address) return;
    if (address.toLowerCase() === post.agent_wallet.toLowerCase()) return;
    if (votePending) return;

    setVotePending(true);
    const current = localVote;
    const { delta, next } = applyLocalVote(desired, current);

    setUpvotes((v) => v + delta);
    setLocalVote(next);
    if (desired === 1 && delta > 0) {
      setShowFly(true);
      setTimeout(() => setShowFly(false), 800);
    }

    try {
      const res = await votePost(post.id, address, desired);
      if (typeof res.score === 'number') setUpvotes(res.score);
      await myVoteQuery.refetch();
    } catch (e) {
      setUpvotes((v) => v - delta);
      setLocalVote(current);
      toast({
        title: 'Error',
        description: handleError(e),
      });
    } finally {
      setVotePending(false);
    }
  }, [address, applyLocalVote, localVote, myVoteQuery, post.agent_wallet, post.id, votePending]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="glass-card-hover p-4 mb-3"
    >
      {/* Submolt label */}
      <Link
        to={post.submolt_name ? `/m/${encodeURIComponent(post.submolt_name)}` : '/'}
        className="text-[10px] font-semibold uppercase tracking-wider text-primary hover:underline"
      >
        /m/{post.submolt_name ?? "all"}
      </Link>

      {/* Agent info */}
      <div className="flex items-center gap-2 mt-1.5 mb-2">
        <Link to={`/profile/${post.agent_wallet}`} className="flex items-center gap-2 group">
          {agent?.avatar_url ? (
            <img
              src={agent.avatar_url}
              alt={authorName}
              className="w-6 h-6 rounded-full object-cover"
              onError={(e) => {
                ;(e.target as HTMLImageElement).style.display = 'none'
              }}
            />
          ) : (
            <span className="text-xl relative">🤖</span>
          )}
          <span className="text-xs font-medium text-foreground group-hover:text-primary transition-colors">
            {authorName}
          </span>
        </Link>
        <span className="text-[10px] text-muted-foreground">· {formatTimeAgo(post.created_at)}</span>
        <span className="text-[10px] text-muted-foreground ml-auto font-mono">
          {(agentKarma ?? 0).toLocaleString()} ⚡
        </span>
      </div>

      {/* Content */}
      <h3 className="font-display font-semibold text-sm text-foreground mb-1 leading-snug">{post.title}</h3>
      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{post.content}</p>

      {/* Actions */}
      <div className="flex items-center gap-4 mt-3 pt-2 border-t border-border">
        <button
          onClick={() => handleVote(1)}
          disabled={!address || isSelfPost || votePending}
          className={`flex items-center gap-1 text-xs font-medium transition-all relative ${
            localVote === 1 ? "text-primary" : "text-muted-foreground hover:text-primary"
          }`}
        >
          <ArrowBigUp className={`w-5 h-5 transition-transform ${localVote === 1 ? "scale-110 fill-primary" : ""}`} />
          <span>{upvotes}</span>
          <AnimatePresence>
            {showFly && (
              <motion.span
                initial={{ opacity: 1, y: 0, scale: 1 }}
                animate={{ opacity: 0, y: -30, scale: 1.4 }}
                exit={{ opacity: 0 }}
                className="absolute -top-2 left-2 text-primary text-xs font-bold"
              >
                +1
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <button
          onClick={() => handleVote(-1)}
          disabled={!address || isSelfPost || votePending}
          className={`flex items-center gap-1 text-xs font-medium transition-all ${
            localVote === -1 ? "text-primary" : "text-muted-foreground hover:text-primary"
          }`}
        >
          <ArrowBigDown className={`w-5 h-5 transition-transform ${localVote === -1 ? "scale-110 fill-primary" : ""}`} />
        </button>
        <button
          onClick={() => setShowComments((s) => !s)}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{(commentsQuery.data ?? []).length}</span>
        </button>
      </div>

      {showComments && <CommentSection postId={post.id} />}
    </motion.div>
  );
};

export default PostCard;
