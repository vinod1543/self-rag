import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

import { MessageContent } from "@/components/MessageContent";
import { apiFetch } from "@/lib/api/client";

type SharedMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

type SharedSessionResponse = {
  id: string;
  title: string;
  messages: SharedMessage[];
};

export function SharedSessionPage() {
  const { token } = useParams<{ token: string }>();
  const sessionQuery = useQuery({
    queryKey: ["shared-session", token],
    enabled: Boolean(token),
    queryFn: () => apiFetch<SharedSessionResponse>(`/api/v1/shared/${token}`),
    retry: false,
  });

  if (sessionQuery.isLoading) {
    return (
      <section className="max-w-3xl mx-auto mt-16 bg-white border border-brand-charcoal/5 rounded-2xl p-6 text-sm text-brand-charcoal/60">
        Loading shared session...
      </section>
    );
  }

  if (sessionQuery.error || !sessionQuery.data) {
    return (
      <section className="max-w-3xl mx-auto mt-16 bg-white border border-brand-charcoal/5 rounded-2xl p-6 text-sm text-brand-charcoal/60">
        Share link is invalid or has expired.
      </section>
    );
  }

  return (
    <section className="max-w-4xl mx-auto py-10 px-4">
      <header className="mb-6">
        <p className="text-[10px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/40">
          Read-only shared session
        </p>
        <h2 className="font-plus-jakarta text-2xl font-bold text-brand-charcoal mt-2">
          {sessionQuery.data.title}
        </h2>
      </header>

      <div className="space-y-4">
        {sessionQuery.data.messages.length === 0 && (
          <div className="bg-white border border-brand-charcoal/5 rounded-2xl p-6 text-sm text-brand-charcoal/50">
            No messages shared yet.
          </div>
        )}
        {sessionQuery.data.messages.map((message) => (
          <article
            key={message.id}
            className={
              message.role === "assistant"
                ? "bg-white border border-brand-charcoal/5 rounded-2xl p-5 shadow-sm"
                : "bg-brand-cream rounded-2xl p-5 text-brand-charcoal"
            }
          >
            <header className="mb-2 text-[10px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50">
              {message.role === "assistant" ? "Assistant" : "User"}
            </header>
            <div className="font-outfit text-sm leading-relaxed text-brand-charcoal">
              <MessageContent content={message.content} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
