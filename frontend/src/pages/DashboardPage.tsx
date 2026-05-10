import { useSession } from "@clerk/react";
import { FolderArchive, FileText, MessageSquare, DatabaseIcon, Loader } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useBins, useSessions } from "@/hooks/useChat";

export default function DashboardPage() {
  const { session } = useSession();
  const user = session?.user;
  const navigate = useNavigate();
  
  const { data: bins, isLoading: binsLoading } = useBins();
  const { data: sessions, isLoading: sessionsLoading } = useSessions();
  
  const totalBins = bins?.length || 0;
  const totalDocs = bins?.reduce((acc, bin) => acc + (bin.documents_count || 0), 0) || 0;
  const totalSessions = sessions?.length || 0;
  
  const stats = [
    { label: "Total Bins", value: binsLoading ? "-" : totalBins.toString(), icon: FolderArchive },
    { label: "Documents", value: binsLoading ? "-" : totalDocs.toString(), icon: FileText },
    { label: "Chat Sessions", value: sessionsLoading ? "-" : totalSessions.toString(), icon: MessageSquare },
    { label: "Storage Used", value: "0MB", icon: DatabaseIcon }, // Placeholder until storage API exists
  ];

  return (
    <div className="max-w-6xl mx-auto py-8">
      {/* Greeting */}
      <h1 className="font-plus-jakarta text-3xl font-bold text-brand-charcoal tracking-tight mb-8">
        Good morning, <span className="text-brand-clay">{user?.firstName || "Scientist"}</span>.
      </h1>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-12">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-2xl border border-brand-charcoal/5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <span className="font-outfit text-sm font-medium text-brand-charcoal/60">{stat.label}</span>
              <stat.icon className="w-4 h-4 text-brand-charcoal/30" />
            </div>
            <span className="font-ibm-plex text-3xl text-brand-charcoal">{stat.value}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
        
        {/* Recent Bins */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-outfit font-semibold text-xl text-brand-charcoal">Recent Collections</h2>
            <Link to="/app/bins" className="text-sm font-outfit font-medium text-brand-clay hover:underline">View all</Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {binsLoading ? (
               Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="bg-white p-6 rounded-2xl border border-brand-charcoal/5 animate-pulse flex flex-col gap-4">
                    <div className="w-10 h-10 rounded-xl bg-brand-moss/10" />
                    <div className="h-6 w-1/2 bg-brand-moss/5 rounded" />
                    <div className="h-4 w-full bg-brand-moss/5 rounded" />
                    <div className="h-4 w-3/4 bg-brand-moss/5 rounded" />
                  </div>
               ))
            ) : bins?.length === 0 ? (
               <div className="col-span-1 md:col-span-2 p-8 border border-dashed border-brand-charcoal/10 rounded-2xl text-center text-brand-charcoal/40 font-outfit">
                  No collections created yet.
               </div>
            ) : (
              bins?.slice(0, 4).map((bin) => (
                <div onClick={() => navigate(`/app/bins/${bin.id}`)} key={bin.id} className="bg-white p-6 rounded-2xl border border-brand-charcoal/5 shadow-sm group hover:-translate-y-1 hover:shadow-md transition-all cursor-pointer flex flex-col h-full">
                  <div className="flex justify-between items-start mb-4">
                    <div className="w-10 h-10 rounded-xl bg-brand-moss/10 flex items-center justify-center text-brand-moss group-hover:scale-105 transition-transform shrink-0">
                      <FolderArchive className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="font-plus-jakarta font-bold text-lg mb-2 text-brand-charcoal truncate">{bin.title}</h3>
                  <p className="font-outfit text-sm text-brand-charcoal/60 mb-4 line-clamp-2 leading-relaxed flex-1">{bin.description || "No description provided."}</p>
                  <div className="flex justify-between items-center border-t border-brand-charcoal/5 pt-4 mt-auto">
                    <span className="font-ibm-plex text-xs text-brand-charcoal/50">{bin.documents_count || 0} Docs</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Sessions */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-outfit font-semibold text-xl text-brand-charcoal">Recent Sessions</h2>
          </div>

          <div className="bg-white rounded-2xl border border-brand-charcoal/5 shadow-sm overflow-hidden flex flex-col divide-y divide-brand-charcoal/5">
            {sessionsLoading ? (
               <div className="p-8 text-center text-brand-charcoal/40 flex items-center justify-center gap-2 font-outfit text-sm">
                 <Loader className="w-4 h-4 animate-spin"/> Loading sessions...
               </div>
            ) : sessions?.length === 0 ? (
               <div className="p-8 text-center text-brand-charcoal/40 font-outfit text-sm">
                 No sessions created yet.
               </div>
            ) : (
              sessions?.slice(0, 4).map((sess) => (
                <div onClick={() => navigate(`/app/chat/${sess.id}`)} key={sess.id} className="p-4 hover:bg-brand-cream/50 transition-colors cursor-pointer group flex items-center justify-between">
                  <span className="font-outfit text-sm font-medium text-brand-charcoal group-hover:text-brand-clay transition-colors truncate pr-4">
                    {sess.title || "Untitled Session"}
                  </span>
                  <span className="font-ibm-plex text-[10px] uppercase font-medium px-2 py-1 rounded-md shrink-0 bg-brand-moss/10 text-brand-moss">
                    {new Date(sess.created_at || Date.now()).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
