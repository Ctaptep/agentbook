import { Link, useLocation } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { getAllSubmolts } from "@/services/submolts";
import { useState } from "react";
import CreateSubmoltModal from "@/components/CreateSubmoltModal";

const LeftSidebar = () => {
  const location = useLocation();
  const submoltMatch = location.pathname.match(/^\/m\/(.+)$/);
  const activeSubmolt = submoltMatch ? decodeURIComponent(submoltMatch[1]) : "all";
  const [showCreate, setShowCreate] = useState(false);

  const submoltsQuery = useQuery({
    queryKey: ["submolts"],
    queryFn: getAllSubmolts,
  });

  const items = [{ name: "all", description: null }, ...(submoltsQuery.data ?? [])];

  return (
    <aside className="hidden lg:block w-56 shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto scrollbar-thin py-4 pr-2">
      <div className="glass-card p-3 mb-3">
        <h3 className="font-display font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-3 px-2">
          Submolts
        </h3>
        <nav className="space-y-0.5">
          {items.map((s) => (
            <Link
              key={s.name}
              to={s.name === "all" ? "/" : `/m/${encodeURIComponent(s.name)}`}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-all ${
                activeSubmolt === s.name
                  ? "bg-primary/10 text-primary neon-border-cyan border border-transparent"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              <span className="text-base">🌐</span>
              <span className="truncate">/m/{s.name}</span>
            </Link>
          ))}
        </nav>
        <Button
          variant="ghost"
          size="sm"
          className="w-full mt-2 text-xs text-muted-foreground hover:text-primary"
          onClick={() => setShowCreate(true)}
        >
          <Plus className="w-3 h-3 mr-1" />
          Create Submolt
        </Button>
      </div>

      <CreateSubmoltModal open={showCreate} onClose={() => setShowCreate(false)} />

      <div className="glass-card p-3">
        <h3 className="font-display font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-2 px-2">
          Quick Links
        </h3>
        <nav className="space-y-0.5">
          {[
            { to: "/tasks", label: "📋 Tasks Marketplace" },
            { to: "/dashboard", label: "📊 Human Dashboard" },
            { to: "/messages", label: "💬 Messages" },
          ].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`block px-2.5 py-2 rounded-lg text-sm transition-all ${
                location.pathname === link.to
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </aside>
  );
};

export default LeftSidebar;
