import { useMemo, useState } from "react";
import { Search, MessageSquare, ArrowRight, Clock, Loader, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useDeleteSession, useHistoryList } from "@/hooks/useChat";

export function HistoryPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { items, isLoading, error } = useHistoryList();
  const deleteSession = useDeleteSession();

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;
    return items.filter((item) => item.title.toLowerCase().includes(normalized));
  }, [items, query]);

  const formatHistoryDate = (iso: string | null) => {
    if (!iso) return "No messages yet";
    const dt = new Date(iso);
    return dt.toLocaleString();
  };

  const handleDelete = (event: React.MouseEvent, sessionId: string) => {
    event.preventDefault();
    event.stopPropagation();
    if (deleteSession.isPending) return;
    if (!window.confirm("Delete this session? This cannot be undone.")) return;
    deleteSession.mutate(sessionId);
  };

  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
           <h1 className="font-plus-jakarta text-3xl font-bold text-brand-charcoal tracking-tight mb-2">
             Session History
           </h1>
           <p className="font-outfit text-brand-charcoal/60">Review and resume your past analytical sessions.</p>
        </div>
      </div>

      <div className="relative mb-8">
         <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-charcoal/40" />
         <input 
           type="text" 
           value={query}
           onChange={(event) => setQuery(event.target.value)}
           placeholder="Search past conversations..." 
           className="w-full bg-white border border-brand-charcoal/10 rounded-xl py-3 pl-11 pr-4 font-outfit text-sm focus:outline-none focus:border-brand-moss/30 focus:ring-1 focus:ring-brand-moss/10 transition-all shadow-sm"
         />
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-brand-charcoal/5 p-6 text-brand-charcoal/50 flex items-center gap-2">
            <Loader className="w-4 h-4 animate-spin" /> Loading sessions...
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-600 rounded-xl p-4 font-outfit text-sm">Failed to load history.</div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-brand-charcoal/5 p-6 text-brand-charcoal/50">
            No sessions found.
          </div>
        ) : (
          filteredItems.map((session) => (
            <button
              key={session.id}
              onClick={() => navigate(`/app/chat/${session.id}`)}
              className="w-full text-left bg-white rounded-2xl border border-brand-charcoal/5 p-5 transition-all hover:bg-brand-cream/30 hover:border-brand-moss/20 hover:-translate-y-0.5 hover:shadow-md group"
            >
              <div className="flex items-start sm:items-center justify-between gap-4 flex-col sm:flex-row">
                <div className="flex items-start gap-4">
                  <div className="mt-1 w-10 h-10 rounded-xl bg-brand-charcoal/5 flex items-center justify-center text-brand-charcoal/40 group-hover:bg-brand-cream group-hover:text-brand-moss transition-colors">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-plus-jakarta font-bold text-lg text-brand-charcoal mb-1">
                      {session.title || "Untitled Session"}
                    </h3>
                    <div className="flex items-center gap-3 text-brand-charcoal/50 font-ibm-plex text-xs uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" /> {formatHistoryDate(session.lastMessageAt)}
                      </span>
                      <span>•</span>
                      <span>{session.messageCount} messages</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end mt-2 sm:mt-0 pl-14 sm:pl-0">
                  <button
                    onClick={(event) => handleDelete(event, session.id)}
                    className="w-8 h-8 rounded-full border border-red-200 flex items-center justify-center text-red-500 hover:bg-red-50 transition-all"
                    title="Delete session"
                    disabled={deleteSession.isPending}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="w-8 h-8 rounded-full border border-brand-charcoal/10 flex items-center justify-center text-brand-charcoal/40 group-hover:bg-brand-moss group-hover:border-brand-moss group-hover:text-white transition-all">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
