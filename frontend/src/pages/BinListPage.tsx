import { Search, FolderArchive, Users, Shield, Loader, Plus, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useMemo, useState } from "react";
import { useBins, useCreateBin } from "@/hooks/useChat";

type BinFilter = "all" | "owned" | "shared";

export function BinListPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [binName, setBinName] = useState("");
  const [binDesc, setBinDesc] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState<BinFilter>("all");

  const { data: bins, isLoading, isError } = useBins();
  const createBinMutation = useCreateBin();
  const filteredBins = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return (bins ?? []).filter((bin) => {
      const isOwned = bin.current_user_role === "owner";
      const passesFilter =
        activeFilter === "all" ? true : activeFilter === "owned" ? isOwned : !isOwned;
      if (!passesFilter) return false;

      if (!query) return true;
      const haystack = `${bin.title} ${bin.description ?? ""}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [activeFilter, bins, searchTerm]);

  const handleCreateBin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!binName.trim() || createBinMutation.isPending) return;
    
    createBinMutation.mutate(
      { title: binName, description: binDesc || undefined },
      {
        onSuccess: () => {
          setBinName("");
          setBinDesc("");
          setIsModalOpen(false);
        }
      }
    );
  };

  return (
    <div className="max-w-6xl mx-auto py-8 relative">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
           <h1 className="font-plus-jakarta text-3xl font-bold text-brand-charcoal tracking-tight mb-2">
             Your Knowledge Bins
           </h1>
           <p className="font-outfit text-brand-charcoal/60">Manage your collections, access controls, and indexing status.</p>
        </div>
        
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-brand-clay text-white px-5 py-2.5 rounded-full text-sm font-medium tracking-wide shadow-md shadow-brand-clay/20 transition-all duration-300 hover:scale-[1.03] hover:shadow-lg hover:shadow-brand-clay/30 flex items-center gap-2"
        >
           <Plus className="w-4 h-4" />
           <span>New Bin</span>
        </button>
      </div>

      {/* Controls (Search/Filter) */}
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <div className="relative flex-1 max-w-md">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-charcoal/40" />
           <input 
             type="text" 
             value={searchTerm}
             onChange={(e) => setSearchTerm(e.target.value)}
             placeholder="Search bins by name..." 
             className="w-full bg-white border border-brand-charcoal/10 rounded-xl py-3 pl-11 pr-4 font-outfit text-sm focus:outline-none focus:border-brand-moss/30 focus:ring-1 focus:ring-brand-moss/10 transition-all shadow-sm group-hover:shadow-md"
           />
        </div>
        <div className="flex items-center bg-white border border-brand-charcoal/10 rounded-xl p-1 shadow-sm">
           <button
             onClick={() => setActiveFilter("all")}
             className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
               activeFilter === "all"
                 ? "bg-brand-cream/80 text-brand-charcoal"
                 : "text-brand-charcoal/60 hover:text-brand-charcoal"
             }`}
           >
             All
           </button>
           <button
             onClick={() => setActiveFilter("owned")}
             className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
               activeFilter === "owned"
                 ? "bg-brand-cream/80 text-brand-charcoal"
                 : "text-brand-charcoal/60 hover:text-brand-charcoal"
             }`}
           >
             Owned
           </button>
           <button
             onClick={() => setActiveFilter("shared")}
             className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
               activeFilter === "shared"
                 ? "bg-brand-cream/80 text-brand-charcoal"
                 : "text-brand-charcoal/60 hover:text-brand-charcoal"
             }`}
           >
             Shared with me
           </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col flex-1 items-center justify-center py-20 text-brand-charcoal/40">
           <Loader className="w-8 h-8 animate-spin mb-4" />
           <p className="font-outfit text-sm">Loading bins...</p>
        </div>
      ) : isError ? (
        <div className="bg-red-50 text-red-600 rounded-xl p-4 font-outfit text-sm">Failed to load bins. Please try again.</div>
      ) : bins?.length === 0 ? (
        <div className="border border-dashed border-brand-charcoal/10 rounded-[2rem] p-12 text-center flex flex-col items-center">
           <FolderArchive className="w-12 h-12 text-brand-charcoal/20 mb-4" />
           <h3 className="font-plus-jakarta font-semibold text-lg text-brand-charcoal mb-2">No Bins Found</h3>
           <p className="font-outfit text-brand-charcoal/60 mb-6 max-w-sm">Bins store your documents to provide high context answers. Create your first bin to get started.</p>
           <button 
             onClick={() => setIsModalOpen(true)}
             className="bg-white border border-brand-charcoal/10 text-brand-charcoal px-5 py-2.5 rounded-full text-sm font-medium tracking-wide shadow-sm hover:bg-brand-cream transition-colors flex items-center gap-2"
           >
             <Plus className="w-4 h-4" />
             <span>Create Bin</span>
           </button>
        </div>
      ) : filteredBins.length === 0 ? (
        <div className="border border-dashed border-brand-charcoal/10 rounded-[2rem] p-12 text-center flex flex-col items-center">
          <FolderArchive className="w-12 h-12 text-brand-charcoal/20 mb-4" />
          <h3 className="font-plus-jakarta font-semibold text-lg text-brand-charcoal mb-2">No matching bins</h3>
          <p className="font-outfit text-brand-charcoal/60 mb-2 max-w-sm">
            Try a different search or switch filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBins.map((bin) => (
            <Link to={`/app/bins/${bin.id}`} key={bin.id} className="bg-white rounded-[2rem] border border-brand-charcoal/5 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1 flex flex-col overflow-hidden relative group cursor-pointer block">
              
              <div className="p-6 pb-0 flex items-start justify-between mb-4">
                <div 
                  className="w-12 h-12 rounded-[1rem] flex items-center justify-center transition-transform group-hover:scale-105"
                  style={{ 
                    backgroundColor: 'rgba(46, 64, 54, 0.1)', 
                    color: '#2E4036' 
                  }}
                >
                   <FolderArchive className="w-6 h-6" />
                </div>
                
                <div className="flex items-center gap-2 max-w-[120px] flex-wrap justify-end">
                  {/* Future: Sharing properties */}
                </div>
              </div>

              <div className="px-6 flex-1">
                 <h3 className="font-plus-jakarta font-bold text-xl mb-2 text-brand-charcoal truncate">{bin.title}</h3>
                 <p className="font-outfit text-sm text-brand-charcoal/60 line-clamp-2 leading-relaxed">{bin.description || "No description."}</p>
              </div>

              {/* Footer Row */}
              <div className="mt-6 border-t border-brand-charcoal/5 p-6 bg-brand-charcoal/[0.02] flex items-center justify-between">
                 
                 <div className="flex items-center gap-4">
                   <div className="flex flex-col">
                     <span className="font-ibm-plex text-[10px] text-brand-charcoal/40 uppercase tracking-widest mb-0.5">Docs</span>
                     <span className="font-ibm-plex text-sm font-medium text-brand-charcoal">{bin.documents_count || 0}</span>
                   </div>
                 </div>

                 <div className="flex flex-col items-end">
                     <span className="font-ibm-plex text-[10px] text-brand-charcoal/40 uppercase tracking-widest mb-1.5">Created</span>
                     <span className="font-ibm-plex text-[10px] font-medium uppercase tracking-wide text-brand-charcoal/60">
                       {bin.created_at ? new Date(bin.created_at).toLocaleDateString() : "Just now"}
                     </span>
                 </div>

              </div>
            </Link>
          ))}
        </div>
      )}

      {/* New Bin Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-charcoal/40 backdrop-blur-sm">
          <div className="bg-brand-cream border border-brand-charcoal/10 rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-brand-charcoal/5 flex items-center justify-between">
               <h2 className="font-plus-jakarta font-bold text-xl text-brand-charcoal tracking-tight">Create New Bin</h2>
               <button onClick={() => setIsModalOpen(false)} className="text-brand-charcoal/40 hover:text-brand-charcoal transition-colors">
                  <X className="w-5 h-5" />
               </button>
            </div>
            
            <form onSubmit={handleCreateBin} className="p-6 space-y-5">
               <div>
                  <label className="block text-[11px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1.5">Bin Name</label>
                  <input 
                    type="text" 
                    value={binName}
                    onChange={(e) => setBinName(e.target.value)}
                    placeholder="e.g. Q4_Strategy_Docs" 
                    className="w-full bg-white border border-brand-charcoal/10 rounded-xl px-4 py-2.5 font-outfit text-sm outline-none focus:border-brand-moss/50 focus:ring-1 focus:ring-brand-moss/30 transition-all shadow-sm" 
                    required autoFocus 
                  />
               </div>
               <div>
                  <label className="block text-[11px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1.5">Description (Optional)</label>
                  <textarea 
                    value={binDesc}
                    onChange={(e) => setBinDesc(e.target.value)}
                    placeholder="Describe the context of this bin." 
                    rows={3}
                    className="w-full bg-white border border-brand-charcoal/10 rounded-xl px-4 py-2.5 font-outfit text-sm outline-none focus:border-brand-moss/50 focus:ring-1 focus:ring-brand-moss/30 transition-all shadow-sm resize-none" 
                  />
               </div>
               <div className="pt-2 flex justify-end gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-5 py-2 rounded-xl text-sm font-medium text-brand-charcoal/60 hover:text-brand-charcoal transition-colors">Cancel</button>
                  <button type="submit" disabled={createBinMutation.isPending} className="bg-brand-clay text-white px-6 py-2 rounded-xl text-sm font-medium shadow-md hover:bg-brand-clay/90 transition-colors disabled:opacity-50">
                    {createBinMutation.isPending ? "Creating..." : "Create Bin"}
                  </button>
               </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}