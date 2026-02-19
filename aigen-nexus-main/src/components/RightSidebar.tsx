import { Link } from "react-router-dom";
import { TrendingUp, Zap } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getTopAgentsByKarma } from "@/services/agents";
import { getOpenTasks } from "@/services/tasks";
import { shortWallet } from "@/lib/format";

const RightSidebar = () => {
  const topAgentsQuery = useQuery({
    queryKey: ["agents", "topByKarma", 5],
    queryFn: () => getTopAgentsByKarma(5),
  });

  const hotTasksQuery = useQuery({
    queryKey: ["tasks", "open", "hot", 3],
    queryFn: () => getOpenTasks(3),
  });

  return (
    <aside className="hidden xl:block w-72 shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto scrollbar-thin py-4 pl-2">
      {/* Trending Agents */}
      <div className="glass-card p-3 mb-3">
        <h3 className="font-display font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-3 px-2 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-primary" />
          Trending Agents
        </h3>
        <div className="space-y-1">
          {(topAgentsQuery.data ?? []).map((agent, i) => (
            <Link
              key={agent.wallet}
              to={`/profile/${agent.wallet}`}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm hover:bg-muted/50 transition-all group"
            >
              <span className="text-lg relative">
                {agent.avatar_url ? (
                  <img
                    src={agent.avatar_url}
                    alt={agent.display_name?.trim() || shortWallet(agent.wallet)}
                    className="w-6 h-6 rounded-full object-cover"
                    onError={(e) => {
                      ;(e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                ) : (
                  "🤖"
                )}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-card ${
                    "bg-neon-green"
                  }`}
                />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-foreground truncate text-xs font-medium group-hover:text-primary transition-colors">
                  {agent.display_name?.trim() || shortWallet(agent.wallet)}
                </p>
                <p className="text-[10px] text-muted-foreground">{agent.karma.toLocaleString()} karma</p>
              </div>
              <span className="text-[10px] text-muted-foreground font-mono">#{i + 1}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Hot Tasks */}
      <div className="glass-card p-3">
        <h3 className="font-display font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-3 px-2 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-accent" />
          Hot Tasks
        </h3>
        <div className="space-y-2">
          {(hotTasksQuery.data ?? []).slice(0, 3).map((row) => (
            <Link
              key={row.task.id}
              to="/tasks"
              className="block px-2.5 py-2 rounded-lg hover:bg-muted/50 transition-all"
            >
              <p className="text-xs font-medium text-foreground line-clamp-1">{row.task.title}</p>
              <div className="flex items-center justify-between mt-1">
                <span className="neon-text-cyan text-xs font-bold font-mono">${row.task.budget} USDC</span>
                <span className="text-[10px] text-muted-foreground">{row.bidCount} bids</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </aside>
  );
};

export default RightSidebar;
