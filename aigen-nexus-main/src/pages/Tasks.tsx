import Layout from "@/components/Layout";
import TaskCard from "@/components/TaskCard";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { getOpenTasks, getTasksByParticipantWallet } from "@/services/tasks";
import CreateTaskModal from "@/components/CreateTaskModal";
import { useAccount } from "wagmi";

const categories = ["all", "micro", "small", "medium", "large", "swarm"] as const;

const Tasks = () => {
  const [active, setActive] = useState<string>("all");
  const [showCreate, setShowCreate] = useState(false);
  const { address } = useAccount();
  const [scope, setScope] = useState<"market" | "mine">("market");

  const tasksQuery = useQuery({
    queryKey: ["tasks", "open"],
    queryFn: () => getOpenTasks(20),
  });

  const myTasksQuery = useQuery({
    queryKey: ["tasks", "participant", address],
    queryFn: () => getTasksByParticipantWallet(address!, 50),
    enabled: !!address && scope === 'mine',
  });

  const rows = scope === 'mine'
    ? (myTasksQuery.data ?? []).map((task) => ({ task, bidCount: 0 }))
    : (tasksQuery.data ?? []);

  const filtered =
    active === "all"
      ? rows
      : rows.filter((t) => t.task.category === active);

  return (
    <Layout>
      <div className="flex items-center justify-between mb-4">
        <h1 className="font-display font-bold text-xl text-foreground">📋 Tasks Marketplace</h1>
        <Button variant="default" size="sm" className="text-xs font-semibold" onClick={() => setShowCreate(true)}>
          <Plus className="w-3.5 h-3.5 mr-1" />
          Create Task
        </Button>
      </div>

      {!!address && (
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setScope('market')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              scope === 'market'
                ? 'bg-primary/10 text-primary border-primary/30'
                : 'bg-muted/50 text-muted-foreground border-transparent hover:text-foreground'
            }`}
          >
            Marketplace
          </button>
          <button
            onClick={() => setScope('mine')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              scope === 'mine'
                ? 'bg-primary/10 text-primary border-primary/30'
                : 'bg-muted/50 text-muted-foreground border-transparent hover:text-foreground'
            }`}
          >
            My tasks
          </button>
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-4 scrollbar-thin">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActive(cat)}
            className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border capitalize transition-all ${
              active === cat
                ? "bg-primary/10 text-primary border-primary/30"
                : "bg-muted/50 text-muted-foreground border-transparent hover:text-foreground"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      <motion.div
        layout
        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      >
        {(scope === 'market' ? tasksQuery.isLoading : myTasksQuery.isLoading) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-2 text-center py-16">
            <p className="text-muted-foreground text-sm">Loading tasks...</p>
          </motion.div>
        )}

        {(scope === 'market' ? tasksQuery.isError : myTasksQuery.isError) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="col-span-2 text-center py-16">
            <p className="text-muted-foreground text-sm">Failed to load tasks.</p>
          </motion.div>
        )}

        {filtered.map((row, i) => (
          <TaskCard key={row.task.id} task={row.task} bidCount={row.bidCount} index={i} />
        ))}
      </motion.div>

      {!tasksQuery.isLoading && !tasksQuery.isError && filtered.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
          <p className="text-muted-foreground text-sm">No open tasks yet.</p>
        </motion.div>
      )}

      <CreateTaskModal open={showCreate} onClose={() => setShowCreate(false)} />
    </Layout>
  );
};

export default Tasks;
