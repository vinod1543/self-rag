import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { MousePointer2 } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Features() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".feature-card",
        { y: 60, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 70%",
          },
        }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={containerRef} className="py-32 px-6 md:px-16 lg:px-24 bg-brand-cream" id="platform">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20 max-w-3xl mx-auto">
          <p className="font-ibm-plex text-xs uppercase tracking-[0.15em] text-brand-clay font-medium mb-4">Functional Artifacts</p>
          <h2 className="font-plus-jakarta text-4xl md:text-5xl font-bold text-brand-charcoal mb-6">
            Precision instrumentation for your knowledge.
          </h2>
          <p className="font-outfit text-brand-charcoal/70 text-lg">
            Every feature is designed to give you absolute control over what the AI knows, how it thinks, and where it sources its answers.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <DiagnosticShuffler />
          <TelemetryTypewriter />
          <CursorProtocolScheduler />
        </div>
      </div>
    </section>
  );
}

function DiagnosticShuffler() {
  const [docs, setDocs] = useState(["Research_Q3.pdf", "Clinical_Trials.docx", "Protocol_v2.md"]);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setDocs(prev => {
        const next = [...prev];
        const last = next.pop()!;
        next.unshift(last);
        return next;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="feature-card bg-white p-8 rounded-[2rem] shadow-sm border border-brand-charcoal/5 flex flex-col h-[420px] transition-all hover:-translate-y-1 hover:shadow-md">
      <div className="flex-1 relative flex items-center justify-center pointer-events-none">
        <div className="relative w-full max-w-[200px] h-[140px]">
          {docs.map((doc, idx) => (
            <div 
              key={doc}
              className="absolute w-full p-4 rounded-xl border border-brand-moss/10 bg-brand-cream/80 backdrop-blur-sm shadow-sm transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-center gap-3"
              style={{
                top: `${idx * 24}px`,
                transform: `scale(${1 - idx * 0.05})`,
                opacity: 1 - idx * 0.2,
                zIndex: 10 - idx
              }}
            >
              <div className="w-8 h-8 rounded-lg bg-brand-moss/10 flex items-center justify-center shrink-0">
                <span className="text-[10px] font-ibm-plex text-brand-moss font-medium">SYS</span>
              </div>
              <span className="font-ibm-plex text-xs text-brand-charcoal truncate">{doc}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h3 className="font-plus-jakarta font-bold text-xl mb-3 text-brand-charcoal">Your documents become your knowledge base</h3>
        <p className="font-outfit text-sm text-brand-charcoal/70 leading-relaxed">
          Upload PDFs, Word files, or paste text into named Bins. Everything is chunked, embedded, and instantly queryable.
        </p>
      </div>
    </div>
  );
}

function TelemetryTypewriter() {
  const text = "Source: Clinical_Trials.docx, Chunk #42.";
  const [displayed, setDisplayed] = useState("");
  
  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      setDisplayed(text.slice(0, i));
      i++;
      if (i > text.length) i = 0; // restart
    }, 100);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="feature-card bg-white p-8 rounded-[2rem] shadow-sm border border-brand-charcoal/5 flex flex-col h-[420px] transition-all hover:-translate-y-1 hover:shadow-md">
      <div className="flex-1 relative flex items-center justify-center p-4">
        <div className="w-full bg-brand-charcoal rounded-xl p-5 shadow-inner">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-2 h-2 rounded-full bg-brand-clay animate-pulse" />
            <span className="font-ibm-plex text-[10px] uppercase text-brand-cream/50 tracking-wider">Live Grounding</span>
          </div>
          <p className="font-ibm-plex text-sm text-brand-cream h-12 leading-relaxed">
            {displayed}<span className="inline-block w-2 h-4 bg-brand-clay align-middle ml-1 animate-pulse" />
          </p>
        </div>
      </div>
      <div>
        <h3 className="font-plus-jakarta font-bold text-xl mb-3 text-brand-charcoal">Every answer is grounded</h3>
        <p className="font-outfit text-sm text-brand-charcoal/70 leading-relaxed">
          The AI tells you exactly which document and chunk it pulled from, so you never wonder where an answer came from.
        </p>
      </div>
    </div>
  );
}

function CursorProtocolScheduler() {
  const containerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 1 });
      
      // Reset
      tl.set(".protocol-cursor", { x: 0, y: 0, scale: 1 });
      tl.set(".protocol-cell", { backgroundColor: "transparent" });
      tl.set(".protocol-save", { scale: 1 });

      // Move to Bin cell
      tl.to(".protocol-cursor", {
        x: 60,
        y: 45,
        duration: 1,
        ease: "power2.inOut"
      });
      // Click
      tl.to(".protocol-cursor", { scale: 0.9, duration: 0.1 });
      tl.to(".protocol-cell-target", { backgroundColor: "var(--color-brand-moss)", color: "white", duration: 0.1 }, "<");
      tl.to(".protocol-cursor", { scale: 1, duration: 0.1 });
      
      // Move to Save button
      tl.to(".protocol-cursor", {
        x: 140,
        y: 110,
        duration: 1,
        ease: "power2.inOut"
      });
      // Click
      tl.to(".protocol-cursor", { scale: 0.9, duration: 0.1 });
      tl.to(".protocol-save", { scale: 0.95, duration: 0.1 }, "<");
      tl.to(".protocol-cursor", { scale: 1, duration: 0.1 });
      tl.to(".protocol-save", { scale: 1, duration: 0.1 }, "<");
      
      // Fade out
      tl.to(".protocol-cursor", { opacity: 0, duration: 0.3 });
      
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="feature-card bg-white p-8 rounded-[2rem] shadow-sm border border-brand-charcoal/5 flex flex-col h-[420px] transition-all hover:-translate-y-1 hover:shadow-md">
      <div className="flex-1 relative flex items-center justify-center">
        <div className="w-full max-w-[200px] border border-brand-moss/10 rounded-xl p-4 bg-brand-cream/30 relative">
          <p className="font-ibm-plex text-[10px] text-brand-moss font-medium mb-3 uppercase tracking-wider">Active Context</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            <div className="protocol-cell h-8 rounded border border-brand-moss/20 flex items-center px-2 text-[10px] font-ibm-plex text-brand-charcoal/60">Genomics</div>
            <div className="protocol-cell protocol-cell-target h-8 rounded border border-brand-moss/20 flex items-center px-2 text-[10px] font-ibm-plex text-brand-charcoal/60 transition-colors">Lab_Notes</div>
            <div className="protocol-cell h-8 rounded border border-brand-moss/20 flex items-center px-2 text-[10px] font-ibm-plex text-brand-charcoal/60">Global</div>
          </div>
          <div className="flex justify-end">
            <div className="protocol-save bg-brand-clay text-white px-3 py-1.5 rounded text-[10px] font-plus-jakarta font-bold tracking-wide">Update</div>
          </div>
          <MousePointer2 className="protocol-cursor absolute top-0 left-0 w-5 h-5 text-brand-charcoal fill-brand-charcoal drop-shadow-md z-10" />
        </div>
      </div>
      <div>
        <h3 className="font-plus-jakarta font-bold text-xl mb-3 text-brand-charcoal">You control the context</h3>
        <p className="font-outfit text-sm text-brand-charcoal/70 leading-relaxed">
          Select which Bins to include in each chat session, switch bins mid-conversation, and mix parametric knowledge seamlessly.
        </p>
      </div>
    </div>
  );
}
