import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Send, Hash, MoreHorizontal, FileText, ChevronDown, Share, Trash2, Loader, PlusCircle, Pencil } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useBins, useSessions, useCreateSession, useSession, useSessionMessages, useDeleteSession, useUpdateSessionBins, useUpdateSessionTitle, useChatStream } from "@/hooks/useChat";
import { useCreateSessionShare } from "@/hooks/useSharing";
import { MessageContent } from "@/components/MessageContent";
import { ThinkingPanel } from "@/components/ThinkingPanel";
import { CitationPanel } from "@/components/CitationPanel";
import { RetrievalModeBadge } from "@/components/RetrievalModeBadge";
import { useChatStore } from "@/store/chatStore";
import type { MessageRecord } from "@/types/chat";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SESSION_PLACEHOLDER_TITLE = "New Session";

function toTitleCase(value: string): string {
  return value.replace(/\w\S*/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());
}

function generateSessionTitleFromMessage(message: string): string {
  const cleaned = message
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return "Chat Session";
  }

  if (cleaned.includes("resume") && cleaned.includes("summary")) {
    return "Resume Summary";
  }
  if (cleaned.includes("cover letter")) {
    return "Cover Letter Draft";
  }
  if (cleaned.includes("interview") && cleaned.includes("question")) {
    return "Interview Questions";
  }

  const withoutLead = cleaned.replace(
    /^(please|can you|could you|would you|help me|i need|i want|give me|give|tell me|show me|what is|how to)\s+/,
    "",
  );
  const stopwords = new Set(["the", "a", "an", "for", "of", "to", "in", "on", "and", "or", "with", "from", "about"]);
  const keywords = withoutLead
    .split(" ")
    .filter((word) => word.length > 2 && !stopwords.has(word))
    .slice(0, 4);

  if (keywords.length === 0) {
    return "Chat Session";
  }

  return toTitleCase(keywords.join(" "));
}

export function ChatPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  
  const [input, setInput] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [binsOpen, setBinsOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState<"idle" | "loading" | "copied" | "error">("idle");
  const [selectedBinIds, setSelectedBinIds] = useState<string[]>([]);
  const [visibleMessages, setVisibleMessages] = useState<MessageRecord[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Queries
  const { data: sessions, isLoading: sessionsLoading } = useSessions();
  const { data: bins, isLoading: binsLoading } = useBins();
  const { data: activeSession, isLoading: sessionLoading } = useSession(sessionId);
  const { data: messages, isLoading: messagesLoading } = useSessionMessages(sessionId);
  
  // Mutations
  const createSessionMutation = useCreateSession();
  const deleteSessionMutation = useDeleteSession();
  const updateSessionBinsMutation = useUpdateSessionBins();
  const updateSessionTitleMutation = useUpdateSessionTitle();
  const createShareMutation = useCreateSessionShare();
  const { sendMessage } = useChatStream();
  const streamStatus = useChatStore((state) => state.status);
  const draftAssistantText = useChatStore((state) => state.draftAssistantText);
  const thinkingSteps = useChatStore((state) => state.thinkingSteps);
  const liveCitations = useChatStore((state) => state.citations);
  const streamError = useChatStore((state) => state.lastError);
  const setActiveSession = useChatStore((state) => state.setActiveSession);
  const resetStreamState = useChatStore((state) => state.resetStreamState);

  const selectedBinsLabel = useMemo(() => {
    if (!bins?.length) return "Knowledge Bins";
    if (!selectedBinIds.length) return "Knowledge Bins";
    const names = bins
      .filter((bin) => selectedBinIds.includes(bin.id))
      .map((bin) => bin.title)
      .filter(Boolean);
    if (!names.length) return "Knowledge Bins";
    if (names.length <= 2) return names.join(", ");
    return `${names.slice(0, 2).join(", ")} +${names.length - 2}`;
  }, [bins, selectedBinIds]);

  const handleNewSession = () => {
     createSessionMutation.mutate({ title: "New Session", initial_bin_ids: [], last_active_bin_ids: [] }, {
        onSuccess: (newSession) => {
           navigate(`/app/chat/${newSession.id}`);
        }
     });
  };

  const handleDeleteSession = () => {
    if (!sessionId) return;
    deleteSessionMutation.mutate(sessionId, {
      onSuccess: () => {
         setMenuOpen(false);
         navigate("/app/chat");
      }
    });
  };

  const handleShareSession = async () => {
    if (!sessionId || createShareMutation.isPending) return;
    setShareStatus("loading");
    try {
      const share = await createShareMutation.mutateAsync(sessionId);
      const sharedLink = new URL(`/shared/${share.share_token}`, window.location.origin).toString();
      await navigator.clipboard.writeText(sharedLink);
      setShareStatus("copied");
    } catch (error) {
      setShareStatus("error");
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [visibleMessages, draftAssistantText, thinkingSteps.length]);

  useEffect(() => {
    // Hard reset message view on session switch to prevent cache bleed.
    setVisibleMessages([]);
    resetStreamState();
  }, [sessionId, resetStreamState]);

  useEffect(() => {
    setVisibleMessages(messages ?? []);
  }, [messages]);

  useEffect(() => {
    if (!activeSession) {
      setActiveSession(null);
      setSelectedBinIds([]);
      return;
    }
    setActiveSession(activeSession.id);
    setSelectedBinIds(activeSession.last_active_bin_ids ?? []);
  }, [activeSession?.id, activeSession?.last_active_bin_ids, setActiveSession]);

  const toggleBinSelection = (binId: string) => {
    if (!activeSession) return;
    setSelectedBinIds((prev) => {
      const next = prev.includes(binId) ? prev.filter((id) => id !== binId) : [...prev, binId];
      updateSessionBinsMutation.mutate({ sessionId: activeSession.id, binIds: next });
      return next;
    });
  };

  const handleSendMessage = async () => {
    if (!activeSession) return;
    const message = input.trim();
    if (!message) return;
    setInput("");
    if (activeSession.title.trim().toLowerCase() === SESSION_PLACEHOLDER_TITLE.toLowerCase()) {
      const autoTitle = generateSessionTitleFromMessage(message);
      if (autoTitle) {
        updateSessionTitleMutation.mutate({
          sessionId: activeSession.id,
          title: autoTitle.length > 80 ? autoTitle.slice(0, 80) : autoTitle,
        });
      }
    }
    await sendMessage({
      sessionId: activeSession.id,
      message,
      binIds: selectedBinIds,
    });
  };

  const handleRenameSession = () => {
    if (!activeSession || updateSessionTitleMutation.isPending) return;
    const nextTitle = window.prompt("Rename session", activeSession.title || "New Session");
    if (!nextTitle) return;
    const title = nextTitle.trim();
    if (!title || title === activeSession.title) return;
    updateSessionTitleMutation.mutate({ sessionId: activeSession.id, title });
    setMenuOpen(false);
  };

  return (
    <div className="h-full flex flex-col md:flex-row gap-4 max-w-[1400px] mx-auto w-full">
      {/* Sessions Sidebar (Desktop) */}
      <div className="hidden md:flex w-64 flex-col bg-white rounded-2xl border border-brand-charcoal/5 shadow-sm overflow-hidden shrink-0">
        <div className="p-4 border-b border-brand-charcoal/5">
           <button 
             onClick={handleNewSession}
             disabled={createSessionMutation.isPending}
             className="w-full bg-brand-charcoal/5 hover:bg-brand-charcoal/10 text-brand-charcoal py-2 px-4 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
           >
             {createSessionMutation.isPending ? <Loader className="w-4 h-4 animate-spin"/> : <PlusCircle className="w-4 h-4"/>}
             New Session
           </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
           <div className="text-[10px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/40 px-2 py-2">History</div>
           
           {sessionsLoading ? (
               <div className="text-sm px-3 py-2 text-brand-charcoal/40 flex items-center gap-2"><Loader className="w-3 h-3 animate-spin"/> Loading...</div>
           ) : sessions?.length === 0 ? (
               <div className="text-xs px-3 py-2 text-brand-charcoal/40 italic">No previous sessions.</div>
           ) : (
               sessions?.map((session) => (
                  <button 
                     key={session.id} 
                     onClick={() => navigate(`/app/chat/${session.id}`)}
                     className={cn(
                        "w-full text-left text-sm py-2.5 px-3 rounded-lg truncate transition-colors",
                        session.id === sessionId 
                          ? "bg-brand-cream/50 text-brand-charcoal font-medium border border-brand-moss/10" 
                          : "hover:bg-brand-cream/30 text-brand-charcoal/70"
                     )}
                  >
                     {session.title || "Untitled Session"}
                  </button>
               ))
           )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-white rounded-[2rem] border border-brand-charcoal/5 shadow-sm overflow-hidden relative">
        
        {/* Header */}
        <header className="h-16 shrink-0 border-b border-brand-charcoal/5 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
             <h2 className="font-plus-jakarta font-semibold text-brand-charcoal truncate max-w-[200px] md:max-w-md">
                {sessionLoading ? "Loading..." : activeSession?.title || "New Session"}
             </h2>
             
             {/* Bin Picker UI */}
             {activeSession && (
                <div className="relative">
                  <button
                    onClick={() => setBinsOpen((prev) => !prev)}
                    className="hidden md:flex items-center gap-2 bg-brand-cream/50 hover:bg-brand-cream border border-brand-charcoal/5 transition-colors px-2.5 py-1 rounded-md text-brand-charcoal/70 relative"
                  >
                    <Hash className="w-3 h-3 text-brand-charcoal/40" />
                    <span className="font-ibm-plex text-xs truncate max-w-[160px]">{selectedBinsLabel}</span>
                    <ChevronDown className="w-3 h-3 opacity-50 ml-1" />
                  </button>
                  {binsOpen && (
                    <div className="absolute top-10 left-0 w-64 bg-white border border-brand-charcoal/10 rounded-xl shadow-xl z-50 overflow-hidden py-2">
                      <div className="px-4 pb-2 text-[10px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/40">
                        Select bins
                      </div>
                      {binsLoading ? (
                        <div className="px-4 py-2 text-xs text-brand-charcoal/50 flex items-center gap-2">
                          <Loader className="w-3 h-3 animate-spin" /> Loading bins...
                        </div>
                      ) : bins?.length ? (
                        <div className="max-h-56 overflow-y-auto">
                          {bins.map((bin) => (
                            <label key={bin.id} className="flex items-center gap-2 px-4 py-2 hover:bg-brand-cream/40 text-sm text-brand-charcoal/80 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedBinIds.includes(bin.id)}
                                onChange={() => toggleBinSelection(bin.id)}
                              />
                              <span className="truncate">{bin.title}</span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="px-4 py-2 text-xs text-brand-charcoal/40">No bins available.</div>
                      )}
                    </div>
                  )}
                </div>
             )}
          </div>
          
          <div className="flex items-center gap-3 relative">
            <div className="shrink-0">
              {activeSession ? <RetrievalModeBadge mode={selectedBinIds.length ? "grounded" : "parametric"} /> : null}
            </div>
            {activeSession && (
               <>
                  <button onClick={() => setMenuOpen(!menuOpen)} className="p-1.5 text-brand-charcoal/40 hover:text-brand-charcoal transition-colors">
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
                  {menuOpen && (
                    <div className="absolute top-10 right-0 w-48 bg-white border border-brand-charcoal/10 rounded-xl shadow-xl z-50 overflow-hidden py-1 animate-in fade-in zoom-in-95 duration-100">
                      <button
                        onClick={handleRenameSession}
                        disabled={updateSessionTitleMutation.isPending}
                        className="w-full text-left px-4 py-2.5 text-sm font-outfit text-brand-charcoal/80 flex items-center gap-2 hover:bg-brand-cream/40 transition-colors disabled:opacity-60"
                      >
                        <Pencil className="w-4 h-4 text-brand-charcoal/50" />
                        {updateSessionTitleMutation.isPending ? "Renaming..." : "Rename Session"}
                      </button>
                      <button
                        onClick={handleShareSession}
                        disabled={createShareMutation.isPending}
                        className="w-full text-left px-4 py-2.5 text-sm font-outfit text-brand-charcoal/80 flex items-center gap-2 hover:bg-brand-cream/40 transition-colors disabled:opacity-60"
                      >
                        <Share className="w-4 h-4 text-brand-charcoal/50" />
                        {createShareMutation.isPending ? "Sharing..." : "Share Session"}
                      </button>
                      {shareStatus !== "idle" && (
                        <div className="px-4 pb-2 text-[10px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50">
                          {shareStatus === "loading" && "Creating link..."}
                          {shareStatus === "copied" && "Link copied"}
                          {shareStatus === "error" && "Unable to share"}
                        </div>
                      )}
                      <div className="h-px bg-brand-charcoal/5 w-full my-1" />
                      <button onClick={handleDeleteSession} className="w-full text-left px-4 py-2.5 text-sm font-outfit text-red-600 flex items-center gap-2 hover:bg-red-50 transition-colors">
                        <Trash2 className="w-4 h-4 opacity-70" />
                        Delete Session
                      </button>
                    </div>
                  )}
               </>
            )}
          </div>
        </header>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {!activeSession ? (
             <div className="flex-1 h-full flex flex-col items-center justify-center text-brand-charcoal/40">
                <FileText className="w-12 h-12 mb-4 opacity-20" />
                <p className="font-outfit text-lg">Select or create a chat session</p>
             </div>
          ) : messagesLoading ? (
             <div className="flex items-center justify-center py-12 text-brand-charcoal/40">
                <Loader className="w-6 h-6 animate-spin"/>
             </div>
          ) : visibleMessages.length === 0 ? (
             <div className="flex items-center justify-center h-full text-brand-charcoal/40 font-outfit text-sm">
                No messages yet. Send a query below.
             </div>
          ) : (
            visibleMessages.map((msg) => (
              <div key={msg.id} className={cn("flex w-full", msg.role === "user" ? "justify-end" : "justify-start")}>
              <div 
                className={cn(
                  "max-w-[85%] md:max-w-[75%] rounded-[1.5rem] px-5 py-4",
                  msg.role === "user" 
                    ? "bg-brand-cream text-brand-charcoal rounded-tr-sm" 
                    : "bg-white border border-brand-charcoal/5 shadow-sm rounded-tl-sm ring-1 ring-black/5"
                )}
              >
                <div className="font-outfit text-base leading-relaxed text-brand-charcoal text-pretty">
                  <MessageContent content={msg.content} />
                </div>
                
                {/* Citations Panel */}
                {msg.role === "assistant" && Array.isArray(msg.citations) && msg.citations.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-brand-charcoal/5">
                    <div className="flex items-center gap-2 mb-3">
                       <FileText className="w-4 h-4 text-brand-moss" />
                       <span className="font-ibm-plex text-xs font-medium text-brand-moss uppercase tracking-widest">Sources ({msg.citations.length})</span>
                    </div>
                    <div className="space-y-2">
                       {msg.citations.map((cite, j) => (
                         <div key={j} className="bg-brand-cream/30 border border-brand-moss/10 rounded-xl p-3 flex flex-col gap-1.5 transition-all hover:bg-brand-cream/50 cursor-pointer">
                            <div className="flex justify-between items-center text-xs font-ibm-plex">
                               <span className="text-brand-charcoal font-medium truncate pr-4">{cite.item_name}</span>
                               <span className="text-brand-moss/60 shrink-0">{typeof cite.score === "number" ? cite.score.toFixed(2) : ""}</span>
                            </div>
                            <p className="font-ibm-plex text-[11px] text-brand-charcoal/60 line-clamp-2 leading-relaxed tracking-tight">{cite.chunk_excerpt}</p>
                         </div>
                       ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            ))
          )}

          {activeSession && (streamStatus === "streaming" || streamStatus === "connecting" || streamStatus === "reconnecting" || draftAssistantText) && (
            <div className="flex w-full justify-start">
              <div className="max-w-[85%] md:max-w-[75%] rounded-[1.5rem] px-5 py-4 bg-white border border-brand-charcoal/5 shadow-sm rounded-tl-sm ring-1 ring-black/5">
                {thinkingSteps.length > 0 ? <ThinkingPanel steps={thinkingSteps} isStreaming={streamStatus !== "idle"} /> : null}
                <div className="font-outfit text-base leading-relaxed text-brand-charcoal text-pretty mt-2">
                  {draftAssistantText ? <MessageContent content={draftAssistantText} /> : <span className="text-brand-charcoal/40">Thinking...</span>}
                </div>
                {liveCitations.length > 0 ? <CitationPanel citations={liveCitations} /> : null}
              </div>
            </div>
          )}

          {streamStatus === "error" && streamError ? (
            <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
              {streamError.message}
            </div>
          ) : null}
          
          {/* Typing Indicator Demo */}
          {/* <div className="flex w-full justify-start mt-4">
             <div className="px-5 py-4 flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-brand-moss animate-pulse" />
                <div className="w-2 h-2 rounded-full bg-brand-moss animate-pulse" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 rounded-full bg-brand-moss animate-pulse" style={{ animationDelay: '300ms' }} />
             </div>
          </div> */}

          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* Input Area */}
        <div className="p-4 md:p-6 bg-white shrink-0 border-t border-brand-charcoal/5">
          <div className="relative max-w-4xl mx-auto flex items-end gap-2 bg-brand-cream/30 border border-brand-charcoal/10 rounded-[1.5rem] p-2 focus-within:bg-white focus-within:border-brand-moss/30 focus-within:shadow-sm transition-all duration-300">
            <textarea 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!activeSession}
              placeholder={activeSession ? "Message your knowledge base..." : "Create a session to start charting..."}
              className="flex-1 max-h-32 min-h-[44px] bg-transparent resize-none outline-none font-outfit text-brand-charcoal px-4 py-3 placeholder:text-brand-charcoal/30 flex items-center text-base disabled:text-brand-charcoal/20"
              rows={1}
            />
            <button 
              onClick={handleSendMessage}
              disabled={!input.trim() || !activeSession}
              className={cn(
                "p-3 rounded-xl shrink-0 transition-all duration-300 flex items-center justify-center h-11 w-11",
                input.trim() && activeSession
                  ? "bg-brand-clay text-white shadow-md shadow-brand-clay/20 hover:scale-105" 
                  : "bg-brand-charcoal/5 text-brand-charcoal/30 cursor-not-allowed"
              )}
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </div>
          <div className="text-center mt-4">
             <span className="font-ibm-plex text-[10px] text-brand-charcoal/30 uppercase tracking-widest">Responses are explicitly synthesized from selected Collections.</span>
          </div>
        </div>

      </div>
    </div>
  );
}
