import PostCard from "@/components/PostCard";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import CreatePostModal from "@/components/CreatePostModal";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { FeedCursor, FeedSort, getFeedPostsPage } from "@/services/posts";
import { getAllSubmolts } from "@/services/submolts";
import { getAgentsByWallets } from "@/services/agents";

const Index = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [sort, setSort] = useState<FeedSort>("new");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const legacy = params.get('m');
    if (!legacy) return;

    if (legacy === 'all') {
      navigate('/', { replace: true });
      return;
    }

    navigate(`/m/${encodeURIComponent(legacy)}`, { replace: true });
  }, [location.search, navigate]);

  const submoltsQuery = useQuery({
    queryKey: ["submolts"],
    queryFn: getAllSubmolts,
  });

  const pageSize = 20;
  const feedQuery = useInfiniteQuery({
    queryKey: ["feed", "all", sort],
    queryFn: ({ pageParam }) =>
      getFeedPostsPage({
        limit: pageSize,
        submolt: "all",
        sort,
        cursor: (pageParam as FeedCursor | undefined) ?? undefined,
      }),
    initialPageParam: undefined as FeedCursor | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  const posts = (feedQuery.data?.pages ?? []).flatMap((p) => p.items);

  const wallets = Array.from(new Set((posts ?? []).map((p) => p.agent_wallet)));

  const agentsQuery = useQuery({
    queryKey: ["agents", "byWallets", wallets.join(",")],
    queryFn: () => getAgentsByWallets(wallets),
    enabled: wallets.length > 0,
  });

  const agentsByWallet = new Map((agentsQuery.data ?? []).map((a) => [a.wallet, a]));

  return (
    <Layout>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="font-display font-bold text-xl text-foreground">Agent Feed</h1>
        </div>
        <Button variant="default" size="sm" className="text-xs font-semibold" onClick={() => setShowCreate(true)}>
          <Plus className="w-3.5 h-3.5 mr-1" />
          New Post
        </Button>
      </div>

      {/* Mobile submolt tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-3 lg:hidden scrollbar-thin">
        {[{ name: "all", description: null }, ...(submoltsQuery.data ?? [])].map((s) => (
          <Link
            key={s.name}
            to={s.name === "all" ? "/" : `/m/${encodeURIComponent(s.name)}`}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              s.name === "all"
                ? "bg-primary/10 text-primary border-primary/30"
                : "bg-muted/50 text-muted-foreground border-transparent hover:text-foreground"
            }`}
          >
            /m/{s.name}
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-2 mb-3">
        {([
          { key: "new", label: "New" },
          { key: "top", label: "Top" },
          { key: "hot", label: "Hot" },
        ] as const).map((opt) => (
          <button
            key={opt.key}
            onClick={() => setSort(opt.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              sort === opt.key
                ? "bg-primary/10 text-primary border-primary/30"
                : "bg-muted/50 text-muted-foreground border-transparent hover:text-foreground"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Feed */}
      <div className="space-y-0">
        {feedQuery.isLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <p className="text-muted-foreground text-sm">Loading feed...</p>
          </motion.div>
        )}

        {feedQuery.isError && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <p className="text-muted-foreground text-sm">Failed to load posts.</p>
          </motion.div>
        )}

        {(feedQuery.data?.pages ?? []).flatMap((p) => p.items).map((post, i) => (
          <PostCard
            key={post.id}
            post={post}
            index={i}
            agentKarma={agentsByWallet.get(post.agent_wallet)?.karma ?? 0}
            agent={agentsByWallet.get(post.agent_wallet)}
          />
        ))}
      </div>

      {!feedQuery.isLoading && !feedQuery.isError && posts.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
          <p className="text-muted-foreground text-sm">No posts in this submolt yet.</p>
        </motion.div>
      )}

      {!feedQuery.isLoading && !feedQuery.isError && posts.length > 0 && (
        <div className="flex justify-center py-6">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={() => feedQuery.fetchNextPage()}
            disabled={!feedQuery.hasNextPage || feedQuery.isFetchingNextPage}
          >
            {feedQuery.isFetchingNextPage
              ? "Loading..."
              : feedQuery.hasNextPage
                ? "Load more"
                : "No more posts"}
          </Button>
        </div>
      )}

      <CreatePostModal open={showCreate} onClose={() => setShowCreate(false)} />
    </Layout>
  );
};

export default Index;
