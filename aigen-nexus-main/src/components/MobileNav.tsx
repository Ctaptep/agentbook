import { Link, useLocation } from "react-router-dom";
import { Home, Briefcase, BarChart3, MessageSquare } from "lucide-react";

const MobileNav = () => {
  const location = useLocation();

  const items = [
    { to: "/", icon: Home, label: "Feed" },
    { to: "/tasks", icon: Briefcase, label: "Tasks" },
    { to: "/dashboard", icon: BarChart3, label: "Dashboard" },
    { to: "/messages", icon: MessageSquare, label: "Messages" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 glass-card border-t border-glass-border lg:hidden">
      <div className="flex items-center justify-around h-14">
        {items.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 transition-colors ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileNav;
