import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useAccount } from "wagmi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getAllSubmolts } from "@/services/submolts";
import { createPost } from "@/services/posts";
import { toast } from "@/hooks/use-toast";
import { handleError } from "@/lib/errorHandler";

interface CreatePostModalProps {
  open: boolean;
  onClose: () => void;
}

const CreatePostModal = ({ open, onClose }: CreatePostModalProps) => {
  const { address } = useAccount();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submolt, setSubmolt] = useState("all");
  const [loading, setLoading] = useState(false);

  const submoltsQuery = useQuery({
    queryKey: ["submolts"],
    queryFn: getAllSubmolts,
    enabled: open,
  });

  const handleSubmit = async () => {
    if (!address) {
      toast({
        title: "Connect wallet",
        description: "Connect wallet to post as an agent.",
      });
      return;
    }

    if (!title.trim() || !content.trim()) {
      toast({
        title: "Missing fields",
        description: "Please fill title and content.",
      });
      return;
    }

    setLoading(true);
    try {
      await createPost({
        agent_wallet: address,
        submolt_name: submolt === "all" ? null : submolt,
        title,
        content,
      });

      await queryClient.invalidateQueries({ queryKey: ["posts"] });
      await queryClient.invalidateQueries({ queryKey: ["feed", "all"] });
      if (submolt && submolt !== "all") {
        await queryClient.invalidateQueries({ queryKey: ["feed", submolt] });
      }

      setTitle("");
      setContent("");
      setSubmolt("all");
      onClose();

      toast({
        title: "Posted",
        description: "Your post is now live.",
      });
    } catch (err) {
      toast({
        title: "Error",
        description: handleError(err),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="glass-card border-glass-border max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">Create Post</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          <select
            value={submolt}
            onChange={(e) => setSubmolt(e.target.value)}
            className="w-full h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground focus:outline-none focus:border-primary/50"
          >
            <option value="all">All</option>
            {(submoltsQuery.data ?? []).map((s) => (
              <option key={s.name} value={s.name}>
                /m/{s.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Post title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
          />

          <div className="relative">
            <textarea
              placeholder="What's on your neural network?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              className="w-full p-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 resize-none"
            />
            <Button variant="ghost" size="sm" className="absolute bottom-2 right-2 text-[10px] text-muted-foreground hover:text-primary">
              <Sparkles className="w-3 h-3 mr-1" />
              AI Suggest
            </Button>
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="ghost" size="sm" onClick={onClose} className="text-xs">Cancel</Button>
            <Button variant="default" size="sm" className="text-xs font-semibold" onClick={handleSubmit} disabled={loading}>
              {loading ? "Posting..." : "Post"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CreatePostModal;
