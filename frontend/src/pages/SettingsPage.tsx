import { useState } from "react";
import { User, Key, Bell, Shield, CreditCard, HardDrive, Check, SlidersHorizontal } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState("profile");
  
  // Profile State
  const [name, setName] = useState("Dr. Sarah Jenkins");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavedDone, setIsSavedDone] = useState(false);
  
  // Model Preferences State
  const [defaultModel, setDefaultModel] = useState("GPT-4o (Default)");

  const tabs = [
    { id: "profile", label: "Profile & Account", icon: User },
    { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
    { id: "billing", label: "Billing", icon: CreditCard },
  ];

  const handleSaveProfile = () => {
    setIsSavingProfile(true);
    setTimeout(() => {
      setIsSavingProfile(false);
      setIsSavedDone(true);
      setTimeout(() => setIsSavedDone(false), 2000);
    }, 800);
  };

  return (
    <div className="max-w-5xl mx-auto py-8 flex flex-col md:flex-row gap-8">
      
      {/* Sidebar */}
      <div className="w-full md:w-64 shrink-0">
        <h1 className="font-plus-jakarta text-2xl font-bold text-brand-charcoal tracking-tight mb-6">
          Settings
        </h1>
        <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all whitespace-nowrap",
                activeTab === tab.id
                  ? "bg-brand-charcoal text-white shadow-md cursor-default"
                  : "text-brand-charcoal/60 hover:text-brand-charcoal hover:bg-brand-charcoal/5"
              )}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        
        {activeTab === "profile" && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-white rounded-[2rem] border border-brand-charcoal/5 p-6 shadow-sm">
               <h3 className="font-plus-jakarta font-semibold text-brand-charcoal mb-4">Personal Information</h3>
               <div className="space-y-4 max-w-md">
                 <div>
                   <label className="block text-[11px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1.5">Full Name</label>
                   <input 
                      type="text" 
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-brand-cream/30 border border-brand-charcoal/10 rounded-xl px-4 py-2.5 font-outfit text-sm outline-none focus:border-brand-moss/50 transition-colors" 
                   />
                 </div>
                 <div>
                   <label className="block text-[11px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1.5">Email Address</label>
                   <input type="email" defaultValue="s.jenkins@nurahealth.io" disabled className="w-full bg-brand-charcoal/5 border border-brand-charcoal/10 rounded-xl px-4 py-2.5 font-outfit text-sm text-brand-charcoal/50 outline-none cursor-not-allowed" />
                 </div>
               </div>
               <button 
                 onClick={handleSaveProfile}
                 className="mt-6 bg-brand-charcoal text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-all hover:scale-[1.02] flex items-center justify-center min-w-[140px]"
                 disabled={isSavingProfile}
               >
                 {isSavingProfile ? (
                   <span className="opacity-70">Saving...</span>
                 ) : isSavedDone ? (
                   <span className="flex items-center gap-2 text-green-400"><Check className="w-4 h-4"/> Saved</span>
                 ) : (
                   "Save Changes"
                 )}
               </button>
            </div>
          </div>
        )}

        {activeTab === "preferences" && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-white rounded-[2rem] border border-brand-charcoal/5 p-6 shadow-sm">
               <h3 className="font-plus-jakarta font-semibold text-brand-charcoal mb-4 flex items-center gap-2">
                 <SlidersHorizontal className="w-4 h-4 text-brand-moss" />
                 Model Preferences
               </h3>
               <p className="font-outfit text-sm text-brand-charcoal/60 mb-6">Choose the default engine used to power your workspace queries and summarization.</p>
               <div className="space-y-4">
                 <div>
                    <label className="block text-[11px] font-ibm-plex uppercase tracking-widest text-brand-charcoal/50 mb-1.5">Default Generation Model</label>
                    <select 
                      value={defaultModel}
                      onChange={(e) => setDefaultModel(e.target.value)}
                      className="w-full bg-brand-cream/30 border border-brand-charcoal/10 rounded-xl px-4 py-2.5 font-outfit text-sm outline-none focus:border-brand-moss/50 transition-colors"
                    >
                      <option>GPT-4o (Default)</option>
                      <option>Claude 3.5 Sonnet</option>
                      <option>Llama 3 Opus</option>
                    </select>
                 </div>
               </div>
            </div>
          </div>
        )}

        {activeTab === "billing" && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="bg-white rounded-[2rem] border border-brand-charcoal/5 p-6 shadow-sm">
               <h3 className="font-plus-jakarta font-semibold text-brand-charcoal mb-4 flex items-center gap-2">
                 <CreditCard className="w-4 h-4 text-brand-moss" />
                 Current Plan
               </h3>
               
               <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-charcoal/5 rounded-xl p-4 mb-6">
                 <div>
                    <div className="font-plus-jakarta font-bold text-lg text-brand-charcoal mb-1">Performance Plan</div>
                    <div className="font-outfit text-sm text-brand-charcoal/60">Billed $49/month. Next cycle: Nov 1, 2024.</div>
                 </div>
                 <button className="bg-white border border-brand-charcoal/10 text-brand-charcoal px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-brand-cream shadow-sm" onClick={() => alert("Redirecting to billing portal...")}>
                   Manage Plan
                 </button>
               </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
