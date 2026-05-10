import { useEffect, useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Library, MessageSquare, Clock, Settings, LogOut, Plus } from "lucide-react";
import { useUser, useClerk } from "@clerk/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const navItems = [
  { path: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { path: "/app/bins", label: "Bins", icon: Library },
  { path: "/app/chat", label: "Chat", icon: MessageSquare },
  { path: "/app/history", label: "History", icon: Clock },
  { path: "/app/settings", label: "Settings", icon: Settings },
];

export default function Sidebar() {
  const { user } = useUser();
  const { signOut } = useClerk();
  const navigate = useNavigate();

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-[200px] lg:w-[260px] h-[100dvh] bg-brand-moss text-brand-cream shrink-0 border-r border-white/5 transition-all duration-300 relative z-40">
        
        {/* Brand */}
        <div className="h-20 flex items-center px-6">
          <span className="font-plus-jakarta font-bold text-xl tracking-tight text-white drop-shadow-sm">Self-RAG</span>
        </div>

        {/* Global Actions */}
        <div className="px-4 mb-6 space-y-2">
          <button 
            onClick={() => navigate("/app/chat")}
            className="w-full relative overflow-hidden bg-brand-clay text-white px-4 py-2.5 rounded-xl text-sm font-medium tracking-wide shadow-md transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-brand-clay/20 flex items-center justify-center gap-2 group"
          >
            <Plus className="w-4 h-4 transition-transform group-hover:rotate-90" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.exact}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl font-outfit text-sm transition-all duration-200 group",
                  isActive 
                    ? "bg-white/10 text-white font-medium shadow-inner shadow-white/5" 
                    : "text-brand-cream/70 hover:bg-white/5 hover:text-white"
                )
              }
            >
              <item.icon className="w-4 h-4 opacity-80 group-hover:opacity-100 transition-opacity" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Storage Bar (Skeleton/Mock for now) */}
        <div className="px-4 mb-4">
          <div className="bg-brand-charcoal/40 rounded-xl p-4 border border-white/5">
            <div className="flex justify-between items-end mb-2">
              <span className="font-outfit font-medium text-xs text-brand-cream/80">Storage</span>
              <span className="font-ibm-plex text-[10px] text-brand-cream/60">1.2GB/5GB</span>
            </div>
            <div className="h-1.5 w-full bg-brand-charcoal rounded-full overflow-hidden">
              <div className="h-full bg-brand-clay rounded-full" style={{ width: "24%" }} />
            </div>
          </div>
        </div>

        {/* User Profile */}
        <div className="p-4 border-t border-white/10 mt-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 truncate">
              <img 
                src={user?.imageUrl || `https://ui-avatars.com/api/?name=${user?.firstName || 'User'}&background=CC5833&color=fff`} 
                alt="Avatar" 
                className="w-9 h-9 rounded-full shrink-0 object-cover border border-white/20"
              />
              <div className="flex flex-col truncate">
                <span className="font-outfit text-sm font-medium text-white truncate">{user?.firstName || "Scientist"}</span>
                <span className="font-outfit text-xs text-brand-cream/50 truncate w-[130px]">{user?.emailAddresses[0]?.emailAddress}</span>
              </div>
            </div>
            
            <button 
              onClick={() => signOut({ redirectUrl: '/' })}
              className="p-1.5 text-brand-cream/50 hover:text-brand-clay hover:bg-brand-clay/10 rounded-lg transition-colors shrink-0"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

      </aside>

      {/* Mobile Bottom Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-[64px] bg-brand-moss border-t border-white/10 z-50 flex items-center justify-around px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,0.12)]">
        {navItems.filter(item => item.label !== "Settings").map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.exact}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center w-16 h-full gap-1 transition-colors",
                isActive ? "text-white" : "text-brand-cream/50"
              )
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="text-[9px] font-outfit uppercase tracking-wide">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </>
  );
}
