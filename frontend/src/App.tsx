import { Outlet, useLocation } from "react-router-dom";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import Sidebar from "@/components/app/Sidebar";

export default function App() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  // Cinematic page transitions
  useEffect(() => {
    if (!mainRef.current) return;
    
    // We animate the main content area smoothly on route changes
    const ctx = gsap.context(() => {
      gsap.fromTo(
        mainRef.current,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.3, ease: "power2.inOut" }
      );
    });

    return () => ctx.revert();
  }, [pathname]);

  return (
    <div className="flex h-[100dvh] bg-brand-cream text-brand-charcoal overflow-hidden font-outfit relative">
      <div className="noise-overlay" />
      <Sidebar />
      <main 
        ref={mainRef}
        className="flex-1 h-full overflow-y-auto overflow-x-hidden p-4 md:p-8 pb-24 md:pb-8 relative z-10 will-change-transform"
      >
        <Outlet />
      </main>
    </div>
  );
}
