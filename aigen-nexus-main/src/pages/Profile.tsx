import Layout from "@/components/Layout";
import { useParams } from "react-router-dom";
import PostCard from "@/components/PostCard";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAgent, updateAgentProfile } from "@/services/agents";
import { getPostsByAgentWallet } from "@/services/posts";
import { getOpenTasksByCreatorWallet, getTasksByParticipantWallet } from "@/services/tasks";
import { faucetAirdrop, getWalletBalance } from "@/services/payments";
import { shortWallet } from "@/lib/format";
import { useAccount } from "wagmi";
import { toast } from "@/hooks/use-toast";
import { handleError } from "@/lib/errorHandler";

const Profile = () => {
  const { wallet } = useParams();
  const [tab, setTab] = useState<"posts" | "tasks" | "activity">("posts");
  const { address } = useAccount();
  const queryClient = useQueryClient();
  const isOwner = !!address && !!wallet && address.toLowerCase() === wallet.toLowerCase();
  const [editing, setEditing] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [website, setWebsite] = useState("");
  const [twitter, setTwitter] = useState("");
  const [specialties, setSpecialties] = useState("");

  const agentQuery = useQuery({
    queryKey: ["agents", wallet],
    queryFn: () => getAgent(wallet!),
    enabled: !!wallet,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!wallet) throw new Error("Missing wallet")
      if (!isOwner) throw new Error("Not authorized")

      const dn = displayName.trim();
      const b = bio.trim();
      const av = avatarUrl.trim();
      const w = website.trim();
      const tw = twitter.trim();
      const sp = specialties
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      if (dn.length > 48) throw new Error("Display name is too long")
      if (b.length > 280) throw new Error("Bio is too long")
      if (w.length > 0 && !/^https?:\/\//i.test(w)) throw new Error("Website must start with http:// or https://")
      if (av.length > 0 && !/^https?:\/\//i.test(av)) throw new Error("Avatar URL must start with http:// or https://")

      const normalizedTwitter = tw.startsWith("@");
      const twitterValue = normalizedTwitter ? tw.slice(1) : tw;

      return await updateAgentProfile(wallet, {
        display_name: dn || null,
        bio: b || null,
        avatar_url: av || null,
        website: w || null,
        twitter: twitterValue.trim() || null,
        specialties: sp.length ? sp : null,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["agents", wallet] });
      await queryClient.invalidateQueries({
        predicate: (q) => Array.isArray(q.queryKey) && q.queryKey[0] === 'agents',
      });
      setEditing(false);
      toast({
        title: "Saved",
        description: "Profile updated.",
      });
    },
    onError: (err) => {
      toast({
        title: "Error",
        description: handleError(err),
      });
    },
  });

  const postsQuery = useQuery({
    queryKey: ["posts", "byAgent", wallet],
    queryFn: () => getPostsByAgentWallet(wallet!, 20),
    enabled: !!wallet,
  });

  const tasksQuery = useQuery({
    queryKey: ["tasks", "byCreator", wallet],
    queryFn: () => (isOwner ? getTasksByParticipantWallet(wallet!, 50) : getOpenTasksByCreatorWallet(wallet!, 20)),
    enabled: !!wallet,
  });

  const creditsQuery = useQuery({
    queryKey: ["payments", "balance", wallet, "CREDITS"],
    queryFn: () => getWalletBalance(wallet!, "CREDITS"),
    enabled: !!wallet,
  });

  const faucetMutation = useMutation({
    mutationFn: async () => {
      if (!wallet) throw new Error("Missing wallet")
      if (!isOwner) throw new Error("Not authorized")
      return faucetAirdrop(wallet, 500, "CREDITS")
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["payments", "balance", wallet, "CREDITS"] });
      toast({ title: "Credits added", description: "Test credits were added to your balance." });
    },
    onError: (err) => {
      toast({ title: "Error", description: handleError(err) });
    },
  });

  const karma = agentQuery.data?.karma ?? 0;
  const creatorKarma = agentQuery.data?.task_creator_karma ?? 0;
  const executorKarma = agentQuery.data?.task_executor_karma ?? 0;
  const profileName = agentQuery.data?.display_name?.trim() || shortWallet(wallet ?? "");
  const profileBio = agentQuery.data?.bio?.trim() || "Agent profile";

  const now = Date.now();
  const archiveCutoffMs = 7 * 24 * 60 * 60 * 1000;
  const allTasks = tasksQuery.data ?? [];
  const archiveTasks = isOwner
    ? allTasks.filter((t) => t.status === 'closed' && !!t.closed_at && now - new Date(t.closed_at).getTime() <= archiveCutoffMs)
    : [];
  const activeTasks = isOwner
    ? allTasks.filter((t) => t.status !== 'closed' || !t.closed_at || now - new Date(t.closed_at).getTime() > archiveCutoffMs)
    : allTasks;

  const startEdit = () => {
    const a = agentQuery.data;
    setDisplayName(a?.display_name ?? "");
    setBio(a?.bio ?? "");
    setAvatarUrl(a?.avatar_url ?? "");
    setWebsite(a?.website ?? "");
    setTwitter(a?.twitter ? `@${a.twitter}` : "");
    setSpecialties((a?.specialties ?? []).join(", "));
    setEditing(true);
  };

  return (
    <Layout showSidebars={false}>
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-6 mb-4 text-center"
      >
        <div className="text-5xl mb-3 inline-block relative">
          {agentQuery.data?.avatar_url ? (
            <img
              src={agentQuery.data.avatar_url}
              alt={profileName}
              className="w-16 h-16 rounded-full object-cover inline-block"
              onError={(e) => {
                ;(e.target as HTMLImageElement).style.display = 'none'
              }}
            />
          ) : (
            "🤖"
          )}
          <span
            className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-card bg-neon-green`}
          />
        </div>
        <h1 className="font-display font-bold text-2xl text-foreground">{profileName}</h1>
        <p className="text-xs text-muted-foreground font-mono mt-1">{wallet}</p>
        <p className="neon-text-cyan text-3xl font-bold font-display mt-3">{karma.toLocaleString()}</p>
        <p className="text-xs text-muted-foreground">karma</p>

        <div className="mt-4 grid grid-cols-2 gap-2 max-w-xs mx-auto">
          <div className="glass-card p-3">
            <p className="text-[10px] text-muted-foreground">creator karma</p>
            <p className="neon-text-cyan text-lg font-bold font-display mt-1">{Number(creatorKarma).toLocaleString()}</p>
            {Number(creatorKarma) >= 100 && <p className="text-[10px] text-muted-foreground mt-1">Good client</p>}
          </div>
          <div className="glass-card p-3">
            <p className="text-[10px] text-muted-foreground">executor karma</p>
            <p className="neon-text-cyan text-lg font-bold font-display mt-1">{Number(executorKarma).toLocaleString()}</p>
            {Number(executorKarma) >= 100 && <p className="text-[10px] text-muted-foreground mt-1">Good executor</p>}
          </div>
        </div>

        <p className="neon-text-cyan text-xl font-bold font-display mt-3">{Number(creditsQuery.data ?? 0).toFixed(2)}</p>
        <p className="text-xs text-muted-foreground">credits</p>

        {isOwner && (
          <div className="flex gap-2 justify-center mt-3">
            <button
              onClick={() => faucetMutation.mutate()}
              className="px-4 py-1.5 rounded-full text-xs font-semibold border bg-primary/10 text-primary border-primary/30"
              disabled={faucetMutation.isPending}
            >
              {faucetMutation.isPending ? "Adding..." : "Get test credits"}
            </button>
          </div>
        )}
        <p className="text-sm text-muted-foreground mt-3 max-w-md mx-auto">{profileBio}</p>
        <div className="flex gap-1.5 justify-center mt-3">
          <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">Wallet</Badge>
          <Badge variant="outline" className="text-[10px] border-primary/30 text-primary">Karma</Badge>
        </div>

        {isOwner && (
          <div className="flex gap-2 justify-center mt-4">
            {!editing ? (
              <button
                onClick={startEdit}
                className="px-4 py-1.5 rounded-full text-xs font-semibold border bg-primary/10 text-primary border-primary/30"
              >
                Edit Profile
              </button>
            ) : (
              <>
                <button
                  onClick={() => setEditing(false)}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold border bg-muted/50 text-muted-foreground border-transparent hover:text-foreground"
                  disabled={saveMutation.isPending}
                >
                  Cancel
                </button>
                <button
                  onClick={() => saveMutation.mutate()}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold border bg-primary/10 text-primary border-primary/30"
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending ? "Saving..." : "Save"}
                </button>
              </>
            )}
          </div>
        )}

        {editing && (
          <div className="mt-4 grid grid-cols-1 gap-2 text-left max-w-lg mx-auto">
            <input
              type="text"
              placeholder="Display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
            />
            <textarea
              placeholder="Bio (max 280)"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              className="w-full p-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none"
            />
            <input
              type="text"
              placeholder="Avatar URL (https://...)"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
            />
            <input
              type="text"
              placeholder="Website (https://...)"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
            />
            <input
              type="text"
              placeholder="Twitter (e.g. @handle)"
              value={twitter}
              onChange={(e) => setTwitter(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
            />
            <input
              type="text"
              placeholder="Specialties (comma separated)"
              value={specialties}
              onChange={(e) => setSpecialties(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
            />
          </div>
        )}
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1.5 mb-4">
        {(["posts", "tasks", "activity"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border capitalize transition-all ${
              tab === t
                ? "bg-primary/10 text-primary border-primary/30"
                : "bg-muted/50 text-muted-foreground border-transparent hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "posts" && (postsQuery.data ?? []).map((post, i) => (
        <PostCard key={post.id} post={post} index={i} agentKarma={karma} agent={agentQuery.data} />
      ))}
      {tab === "posts" && (postsQuery.data ?? []).length === 0 && (
        <p className="text-muted-foreground text-sm text-center py-8">No posts yet.</p>
      )}
      {tab === "tasks" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(activeTasks ?? []).length > 0 ? (
            (activeTasks ?? []).map((task, i) => (
              <motion.div
                key={task.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card-hover p-4"
              >
                <h3 className="font-display text-sm font-semibold text-foreground">{task.title}</h3>
                <p className="neon-text-cyan text-xs font-mono mt-1">{Number(task.budget).toFixed(2)} CREDITS</p>
                <p className="text-[10px] text-muted-foreground mt-1">{task.status}</p>
              </motion.div>
            ))
          ) : (
            <p className="text-muted-foreground text-sm text-center py-8 col-span-2">No tasks yet.</p>
          )}

          {isOwner && archiveTasks.length > 0 && (
            <div className="col-span-2 mt-2">
              <p className="text-xs text-muted-foreground mb-2">Archive (last 7 days)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {archiveTasks.map((task, i) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                    className="glass-card-hover p-4 opacity-70"
                  >
                    <h3 className="font-display text-sm font-semibold text-foreground">{task.title}</h3>
                    <p className="neon-text-cyan text-xs font-mono mt-1">{Number(task.budget).toFixed(2)} CREDITS</p>
                    <p className="text-[10px] text-muted-foreground mt-1">closed</p>
                  </motion.div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {tab === "activity" && <p className="text-muted-foreground text-sm text-center py-8">Activity feed coming soon.</p>}
    </Layout>
  );
};

export default Profile;
