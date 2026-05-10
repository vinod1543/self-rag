import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useAuth } from "@clerk/react";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const { isSignedIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    if (window.location.pathname === "/") {
      e.preventDefault();
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <div className="fixed top-6 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
      <header
        ref={navRef}
        className={cn(
          "flex items-center justify-between px-6 py-3 transition-all duration-500 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] pointer-events-auto rounded-[2rem]",
          scrolled
            ? "bg-brand-cream/80 backdrop-blur-xl border border-brand-moss/10 shadow-lg shadow-brand-moss/5 w-full max-w-5xl text-brand-charcoal"
            : "bg-transparent border-transparent text-white w-full max-w-7xl"
        )}
      >
        <Link 
          to="/"
          onClick={(e) => {
             if (window.location.pathname === "/") {
               e.preventDefault();
               window.scrollTo({ top: 0, behavior: "smooth" });
             }
          }}
          className={cn(
            "text-lg font-plus-jakarta font-bold tracking-tight hover:-translate-y-[1px] transition-transform",
            scrolled ? "text-brand-charcoal" : "text-white"
          )}
        >
          Self-RAG
        </Link>
        
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          {["Platform", "Methodology", "Pricing"].map((item) => (
            <a 
              key={item} 
              href={`/#${item.toLowerCase()}`}
              onClick={(e) => handleNavClick(e, item.toLowerCase())}
              className={cn(
                "hover:-translate-y-[1px] transition-transform opacity-80 hover:opacity-100 cursor-pointer",
                scrolled ? "text-brand-charcoal" : "text-white"
              )}
            >
              {item}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          {isSignedIn ? (
             <Link
               to="/app"
               className="group relative overflow-hidden bg-brand-clay text-white px-5 py-2.5 rounded-full text-sm font-medium tracking-wide shadow-md transition-all duration-300 hover:scale-[1.03] hover:shadow-xl hover:shadow-brand-clay/20 flex items-center gap-2"
             >
               <span className="relative z-10">Dashboard</span>
               <ArrowRight className="w-4 h-4 relative z-10 group-hover:translate-x-0.5 transition-transform" />
             </Link>
          ) : (
             <>
                <Link 
                  to="/sign-in" 
                  className={cn(
                    "text-sm font-medium hover:-translate-y-[1px] transition-transform opacity-90 hover:opacity-100 hidden sm:block",
                    scrolled ? "text-brand-charcoal" : "text-white"
                  )}
                >
                  Sign in
                </Link>
                <Link
                  to="/sign-up"
                  className="group relative overflow-hidden bg-brand-clay text-white px-5 py-2.5 rounded-full text-sm font-medium tracking-wide shadow-md transition-all duration-300 hover:scale-[1.03] hover:shadow-xl hover:shadow-brand-clay/20 flex items-center gap-2"
                >
                  <span className="relative z-10">Get Started</span>
                  <ArrowRight className="w-4 h-4 relative z-10 group-hover:translate-x-0.5 transition-transform" />
                </Link>
             </>
          )}
        </div>
      </header>
    </div>
  );
}
