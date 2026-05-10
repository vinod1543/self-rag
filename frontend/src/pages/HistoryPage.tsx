import { Search, Calendar, MessageSquare, ArrowRight, Clock } from "lucide-react";
import { Link } from "react-router-dom";

export function HistoryPage() {
  const sessions = [
    { id: "s1", title: "Genomic trial effects", date: "Today, 10:42 AM", messages: 14, tags: ["Clinical_Data"] },
    { id: "s2", title: "Safety protocol limits", date: "Yesterday, 4:15 PM", messages: 6, tags: ["Safety_Protocols"] },
    { id: "s3", title: "Literature review 2024", date: "Oct 12, 11:20 AM", messages: 42, tags: ["Literature_Review", "Clinical_Data"] },
    { id: "s4", title: "Initial baseline query", date: "Oct 10, 9:05 AM", messages: 3, tags: [] },
  ];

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
           placeholder="Search past conversations..." 
           className="w-full bg-white border border-brand-charcoal/10 rounded-xl py-3 pl-11 pr-4 font-outfit text-sm focus:outline-none focus:border-brand-moss/30 focus:ring-1 focus:ring-brand-moss/10 transition-all shadow-sm"
         />
      </div>

      <div className="space-y-4">
        {sessions.map(session => (
          <Link 
            key={session.id} 
            to={`/app/chat/${session.id}`}
            className="block bg-white rounded-2xl border border-brand-charcoal/5 p-5 transition-all hover:bg-brand-cream/30 hover:border-brand-moss/20 hover:-translate-y-0.5 hover:shadow-md group"
          >
            <div className="flex items-start sm:items-center justify-between gap-4 flex-col sm:flex-row">
               <div className="flex items-start gap-4">
                  <div className="mt-1 w-10 h-10 rounded-xl bg-brand-charcoal/5 flex items-center justify-center text-brand-charcoal/40 group-hover:bg-brand-cream group-hover:text-brand-moss transition-colors">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-plus-jakarta font-bold text-lg text-brand-charcoal mb-1">{session.title}</h3>
                    <div className="flex items-center gap-3 text-brand-charcoal/50 font-ibm-plex text-xs uppercase tracking-wider">
                       <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {session.date}</span>
                       <span>•</span>
                       <span>{session.messages} messages</span>
                    </div>
                  </div>
               </div>
               
               <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end mt-2 sm:mt-0 pl-14 sm:pl-0">
                  <div className="flex items-center gap-2">
                    {session.tags.map(tag => (
                      <span key={tag} className="px-2 py-1 bg-brand-charcoal/5 border border-brand-charcoal/10 rounded text-[10px] font-ibm-plex text-brand-charcoal/60 uppercase tracking-widest hidden sm:inline-block">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="w-8 h-8 rounded-full border border-brand-charcoal/10 flex items-center justify-center text-brand-charcoal/40 group-hover:bg-brand-moss group-hover:border-brand-moss group-hover:text-white transition-all">
                     <ArrowRight className="w-4 h-4" />
                  </div>
               </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
