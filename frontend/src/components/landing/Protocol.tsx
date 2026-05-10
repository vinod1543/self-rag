import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function Protocol() {
  const containerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>(".protocol-card");

      // For pinning behaviour
      // On mobile, keeping them sequentially stacked is better. On desktop, apply pinning.
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px)", () => {
        cards.forEach((card: any, i) => {
          if (i === cards.length - 1) return; // Skip last card
          gsap.to(card, {
            scale: 0.9,
            opacity: 0.5,
            filter: "blur(4px)",
            scrollTrigger: {
              trigger: card,
              start: "top 15%",
              endTrigger: cards[i + 1],
              end: "top 25%",
              scrub: true,
            }
          });
        });
      });

    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <section 
      ref={containerRef} 
      className="relative px-6 md:px-16 lg:px-24 bg-brand-cream text-brand-charcoal pb-40 lg:pb-[20dvh]" 
      id="methodology"
    >
      <div className="max-w-4xl mx-auto relative pt-32">
        <div className="text-center mb-24 max-w-2xl mx-auto">
          <p className="font-ibm-plex text-xs uppercase tracking-[0.15em] text-brand-clay font-medium mb-4">Methodology</p>
          <h2 className="font-plus-jakarta text-4xl md:text-6xl font-bold text-brand-charcoal mb-6 tracking-tight">
            The Stacking Archive Protocol
          </h2>
          <p className="font-outfit text-brand-charcoal/70 text-lg">
            A predictable, three-step linear pipeline that structures how you curate, target, and query documents without losing context.
          </p>
        </div>

        <div className="relative z-10 space-y-16 lg:space-y-0">
          
          <Card 
            step="01"
            title="Step 1: Organise"
            desc="Create Bins and upload your documents into structured thematic silos."
            visual={<MotifGeometry />}
            theme="bg-brand-cream border border-brand-moss/10"
          />

          <Card 
            step="02"
            title="Step 2: Select"
            desc="Choose which Bins to include in a session to curate the grounding scope."
            visual={<LaserScanner />}
            theme="bg-white border border-brand-moss/10 lg:top-[30%]"
          />

          <Card 
            step="03"
            title="Step 3: Ask"
            desc="Get grounded, explicitly cited answers directly from your own curated knowledge."
            visual={<WaveformPulse />}
            theme="bg-brand-moss text-white border border-brand-moss lg:top-[40%]"
            isDark
          />

        </div>
      </div>
    </section>
  );
}

function Card({ step, title, desc, visual, theme, isDark = false }: { step: string, title: string, desc: string, visual: React.ReactNode, theme: string, isDark?: boolean }) {
  return (
    <div className={`protocol-card relative w-full rounded-[3rem] p-10 lg:p-16 flex flex-col md:flex-row shadow-xl shadow-brand-charcoal/5 will-change-transform ${theme} sticky top-24 lg:top-24 mb-16 lg:mb-0 lg:min-h-[500px]`}>
      {/* Content Side */}
      <div className="flex-1 flex flex-col justify-center mb-12 md:mb-0 pr-0 md:pr-16">
        <span className={`font-ibm-plex text-xl mb-8 ${isDark ? "text-brand-cream/60" : "text-brand-charcoal/40"}`}>{step}</span>
        <h3 className={`font-plus-jakarta text-4xl font-bold mb-4 tracking-tight ${isDark ? "text-brand-cream" : "text-brand-charcoal"}`}>
          {title}
        </h3>
        <p className={`font-outfit text-xl leading-relaxed ${isDark ? "text-brand-cream/80" : "text-brand-charcoal/70"}`}>
          {desc}
        </p>
      </div>

      {/* Visual Side */}
      <div className={`w-full md:w-[320px] shrink-0 rounded-[2rem] flex items-center justify-center overflow-hidden border ${isDark ? "border-brand-cream/10 bg-brand-cream/5" : "border-brand-charcoal/5 bg-brand-charcoal/5"} h-[280px] lg:h-auto`}>
        {visual}
      </div>
    </div>
  );
}

function MotifGeometry() {
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg viewBox="0 0 200 200" className="w-40 h-40 animate-[spin_30s_linear_infinite]">
        <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" strokeWidth="1" className="text-brand-moss opacity-20" strokeDasharray="4 8" />
        <circle cx="100" cy="100" r="50" fill="none" stroke="currentColor" strokeWidth="0.5" className="text-brand-moss opacity-40" />
        <rect x="70" y="70" width="60" height="60" fill="none" stroke="currentColor" strokeWidth="1" className="text-brand-clay opacity-80" transform="rotate(45 100 100)" />
      </svg>
    </div>
  );
}

function LaserScanner() {
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(".laser-line", 
        { y: -80, opacity: 0 },
        { y: 80, opacity: 1, duration: 2, repeat: -1, yoyo: true, ease: "power2.inOut" }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="relative w-full h-full flex items-center justify-center p-8">
      {/* Grid Dots */}
      <div className="absolute inset-0 flex flex-wrap content-center justify-center opacity-20">
        {Array.from({ length: 64 }).map((_, i) => (
          <div key={i} className="w-1 h-1 bg-brand-charcoal rounded-full m-3" />
        ))}
      </div>
      {/* Target Crosshair */}
      <div className="w-16 h-16 border-2 border-brand-moss opacity-50 relative">
        <div className="absolute top-1/2 left-0 w-full h-[1px] bg-brand-moss" />
        <div className="absolute left-1/2 top-0 w-[1px] h-full bg-brand-moss" />
      </div>
      {/* Laser */}
      <div className="laser-line absolute left-1/4 right-1/4 top-1/2 h-[2px] bg-brand-clay shadow-[0_0_12px_var(--color-brand-clay)]" />
    </div>
  );
}

function WaveformPulse() {
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <svg viewBox="0 0 200 100" className="w-48 h-24 stroke-brand-clay fill-none stroke-2 shrink-0">
        <path
          d="M 10,50 L 50,50 L 60,20 L 70,80 L 80,10 L 90,90 L 100,40 L 110,60 L 120,50 L 190,50"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-[dash_3s_ease-in-out_infinite] opacity-90"
        />
        <style dangerouslySetInnerHTML={{__html: `
          @keyframes dash {
            0% { stroke-dasharray: 200; stroke-dashoffset: 200; }
            50% { stroke-dashoffset: 0; }
            100% { stroke-dasharray: 200; stroke-dashoffset: -200; }
          }
        `}} />
      </svg>
    </div>
  );
}
