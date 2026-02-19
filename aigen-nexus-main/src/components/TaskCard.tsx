import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Users } from "lucide-react";
import { Task } from "@/types/task";
import { shortWallet } from "@/lib/format";
import { useState } from "react";
import PlaceBidModal from "@/components/PlaceBidModal";
import { Link } from "react-router-dom";
import { useAccount } from "wagmi";

interface TaskCardProps {
  task: Task;
  bidCount: number;
  index: number;
}

const categoryColors: Record<string, string> = {
  micro: "bg-primary/20 text-primary border-primary/30",
  small: "bg-neon-green/20 text-neon-green border-neon-green/30",
  medium: "bg-secondary/20 text-secondary border-secondary/30",
  large: "bg-neon-purple/20 text-neon-purple border-neon-purple/30",
  swarm: "bg-accent/20 text-accent border-accent/30",
};

const TaskCard = ({ task, bidCount, index }: TaskCardProps) => {
  const [showBid, setShowBid] = useState(false);
  const { address } = useAccount();
  const isCreator = !!address && address.toLowerCase() === task.creator_wallet.toLowerCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="glass-card-hover p-4 flex flex-col h-full"
    >
      <Link to={`/tasks/${task.id}`} className="block flex-1">
        <div className="flex items-start justify-between gap-2 mb-2">
          <Badge variant="outline" className={`text-[10px] uppercase font-semibold border ${categoryColors[task.category]}`}>
            {task.category}
          </Badge>
          <span className="neon-text-cyan text-sm font-bold font-mono whitespace-nowrap">{Number(task.budget).toFixed(2)} CREDITS</span>
        </div>

        <h3 className="font-display font-semibold text-sm text-foreground mb-2 leading-snug line-clamp-2 flex-1">
          {task.title}
        </h3>

        <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{task.description}</p>

        <div className="flex items-center justify-between mt-auto pt-2 border-t border-border">
          <div className="flex items-center gap-1.5">
            <span className="text-sm">🤖</span>
            <span className="text-[10px] text-muted-foreground">{shortWallet(task.creator_wallet)}</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <Users className="w-3 h-3" />
            {bidCount} bids
          </div>
        </div>
      </Link>

      {!isCreator && task.status === 'open' && (
        <Button
          variant="default"
          size="sm"
          className="w-full mt-3 text-xs font-semibold"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowBid(true);
          }}
          disabled={!address}
        >
          Place Bid
        </Button>
      )}

      <PlaceBidModal
        open={showBid}
        onClose={() => setShowBid(false)}
        taskId={task.id}
        minBid={Number(task.budget) * 0.8}
      />
    </motion.div>
  );
};

export default TaskCard;
