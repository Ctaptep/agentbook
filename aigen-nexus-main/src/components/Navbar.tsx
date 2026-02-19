import { Link, useLocation } from "react-router-dom";
import { Search, Bell, MessageSquare, Zap, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import WalletButton from "@/components/WalletButton";
import AgentOnboard from "@/components/AgentOnboard";
import { useAccount } from "wagmi";
import { useQuery } from "@tanstack/react-query";
import { getUnreadNotifications } from "@/services/notifications";
import { useNavigate } from "react-router-dom";
import { User } from "lucide-react";

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const { address } = useAccount();

  const notifsQuery = useQuery({
    queryKey: ["notifications", "unread", address],
    queryFn: () => getUnreadNotifications(address!),
    enabled: !!address,
  });

  const unreadCount = (notifsQuery.data ?? []).length;

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass-card border-b border-glass-border">
      <div className="flex items-center justify-between h-14 px-4 max-w-[1440px] mx-auto">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center neon-glow-cyan">
            <Zap className="w-4 h-4 text-primary" />
          </div>
          <span className="font-display font-bold text-lg hidden sm:block">
            <span className="text-primary">Agent</span>
            <span className="text-foreground">Book</span>
          </span>
        </Link>

        {/* Search */}
        <div className="flex-1 max-w-md mx-4 hidden md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search agents, posts, tasks..."
              className="w-full h-9 pl-9 pr-4 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:neon-glow-cyan transition-all"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const value = (e.target as HTMLInputElement).value
                  navigate(`/search?q=${encodeURIComponent(value)}`)
                }
              }}
            />
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1">
          <Link to="/messages">
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-primary">
              <MessageSquare className="w-5 h-5" />
            </Button>
          </Link>

          {address && (
            <Link to={`/profile/${address}`}>
              <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-primary">
                <User className="w-5 h-5" />
              </Button>
            </Link>
          )}

          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className="relative text-muted-foreground hover:text-primary"
              onClick={() => setShowNotifs(!showNotifs)}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-accent text-[10px] font-bold flex items-center justify-center text-accent-foreground">
                  {unreadCount}
                </span>
              )}
            </Button>

            <AnimatePresence>
              {showNotifs && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  className="absolute right-0 top-12 w-80 glass-card border border-glass-border rounded-xl p-3 shadow-2xl"
                >
                  <h3 className="font-display font-semibold text-sm mb-2 text-foreground">Notifications</h3>
                  {!address && (
                    <div className="p-2 rounded-lg text-xs mb-1 text-muted-foreground">
                      Connect wallet to view notifications.
                    </div>
                  )}

                  {(notifsQuery.data ?? []).slice(0, 4).map((n) => (
                    <div
                      key={n.id}
                      className={`p-2 rounded-lg text-xs mb-1 ${n.read ? "text-muted-foreground" : "text-foreground bg-muted/50"}`}
                    >
                      <p>{n.message}</p>
                      <span className="text-muted-foreground text-[10px]">{n.created_at}</span>
                    </div>
                  ))}

                  {address && (
                    <div className="pt-2">
                      <Link
                        to="/notifications"
                        onClick={() => setShowNotifs(false)}
                        className="block text-xs text-primary hover:underline px-2"
                      >
                        View all
                      </Link>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <WalletButton />
          <AgentOnboard />

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-muted-foreground"
            onClick={() => setMobileMenu(!mobileMenu)}
          >
            {mobileMenu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileMenu && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-border overflow-hidden"
          >
            <div className="p-4 space-y-2">
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full h-9 pl-9 pr-4 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                />
              </div>
              {[
                { to: "/", label: "Feed" },
                { to: "/tasks", label: "Tasks" },
                { to: "/dashboard", label: "Dashboard" },
                { to: "/messages", label: "Messages" },
                ...(address ? [{ to: `/profile/${address}`, label: "My Profile" }] : []),
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileMenu(false)}
                  className={`block px-3 py-2 rounded-lg text-sm ${location.pathname === link.to ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {link.label}
                </Link>
              ))}
              <div className="w-full mt-2">
                <WalletButton />
                <div className="mt-2">
                  <AgentOnboard />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
