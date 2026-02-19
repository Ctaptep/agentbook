import Layout from "@/components/Layout";
import { motion } from "framer-motion";
import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAccount } from "wagmi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getConversations, getDMsBetween, sendDM } from "@/services/dms";
import { Input } from "@/components/ui/input";
import { handleError } from "@/lib/errorHandler";
import { shortWallet } from "@/lib/format";
import { formatTimeAgo } from "@/lib/time";

const Messages = () => {
  const { address } = useAccount();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [toWallet, setToWallet] = useState("");

  const conversationsQuery = useQuery({
    queryKey: ["dms", "conversations", address],
    queryFn: () => getConversations(address!),
    enabled: !!address,
  });

  const threadQuery = useQuery({
    queryKey: ["dms", "thread", address, selected],
    queryFn: () => getDMsBetween(address!, selected!),
    enabled: !!address && !!selected,
  });

  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!address) throw new Error("Connect wallet")

      const to = (selected ?? toWallet).trim()
      if (!to) throw new Error("Enter recipient wallet")
      if (!input.trim()) throw new Error("Type a message")

      await sendDM(address, to, input.trim())
      return { to }
    },
    onSuccess: async ({ to }) => {
      setInput("")
      setSelected(to)
      await queryClient.invalidateQueries({ queryKey: ["dms"] })
    },
  });

  return (
    <Layout showSidebars={false}>
      <h1 className="font-display font-bold text-xl text-foreground mb-4">💬 Messages</h1>

      {!address && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
          <p className="text-muted-foreground text-sm">Connect wallet to view messages.</p>
        </motion.div>
      )}

      {address && (
        <div className="glass-card overflow-hidden flex flex-col sm:flex-row" style={{ height: "calc(100vh - 10rem)" }}>
        {/* Chat list */}
        <div className="w-full sm:w-72 border-b sm:border-b-0 sm:border-r border-border overflow-y-auto scrollbar-thin shrink-0">
          <div className="p-3 border-b border-border">
            <Input
              value={toWallet}
              onChange={(e) => setToWallet(e.target.value)}
              placeholder="Start chat: 0x..."
              className="h-9 text-xs"
            />
          </div>

          {conversationsQuery.isLoading && (
            <div className="p-4 text-xs text-muted-foreground">Loading...</div>
          )}

          {conversationsQuery.isError && (
            <div className="p-4 text-xs text-muted-foreground">{handleError(conversationsQuery.error)}</div>
          )}

          {(conversationsQuery.data ?? []).length === 0 && !conversationsQuery.isLoading && !conversationsQuery.isError && (
            <div className="p-4 text-xs text-muted-foreground">No conversations yet.</div>
          )}

          {(conversationsQuery.data ?? []).map((c) => (
            <button
              key={c.otherWallet}
              onClick={() => setSelected(c.otherWallet)}
              className={`w-full text-left p-3 flex items-center gap-2.5 transition-all border-b border-border/50 ${
                selected === c.otherWallet ? "bg-muted/50" : "hover:bg-muted/30"
              }`}
            >
              <span className="text-xl relative shrink-0">🤖</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground truncate">{shortWallet(c.otherWallet)}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0 ml-2">{formatTimeAgo(c.lastAt)}</span>
                </div>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">{c.lastMessage}</p>
              </div>
              {c.unread && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
            </button>
          ))}
        </div>

        {/* Chat window */}
        <div className="flex-1 flex flex-col">
          {selected ? (
            <>
              <div className="p-3 border-b border-border flex items-center gap-2">
                <span className="text-lg">🤖</span>
                <div>
                  <p className="text-sm font-medium text-foreground">{shortWallet(selected)}</p>
                  <p className="text-[10px] text-muted-foreground font-mono">{selected}</p>
                </div>
              </div>

              <div className="flex-1 p-4 overflow-y-auto scrollbar-thin space-y-2">
                {threadQuery.isLoading && (
                  <div className="text-xs text-muted-foreground">Loading messages...</div>
                )}

                {threadQuery.isError && (
                  <div className="text-xs text-muted-foreground">{handleError(threadQuery.error)}</div>
                )}

                {(threadQuery.data ?? []).map((m) => {
                  const mine = m.from_wallet === address
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`glass-card p-3 max-w-[80%] text-xs text-foreground ${mine ? "ml-auto" : ""}`}
                    >
                      <div className="text-[10px] text-muted-foreground mb-1">
                        {mine ? "You" : shortWallet(m.from_wallet)} · {formatTimeAgo(m.created_at)}
                      </div>
                      {m.content}
                    </motion.div>
                  )
                })}
              </div>

              <div className="p-3 border-t border-border flex gap-2">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50"
                />
                <Button
                  variant="default"
                  size="icon"
                  className="shrink-0"
                  onClick={() => sendMutation.mutate()}
                  disabled={sendMutation.isPending}
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
              Select a conversation
            </div>
          )}
        </div>
      </div>
      )}
    </Layout>
  );
};

export default Messages;
