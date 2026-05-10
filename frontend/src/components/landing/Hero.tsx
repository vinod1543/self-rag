import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function Hero() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".hero-reveal",
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.2,
          stagger: 0.15,
          ease: "power3.out",
          delay: 0.2,
        }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <section 
      ref={containerRef}
      className="relative h-[100dvh] w-full flex flex-col justify-end p-6 md:p-16 lg:p-24 overflow-hidden"
    >
      {/* Background Image & Scrim */}
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2600&auto=format&fit=crop" 
          alt="Organic Research Texture"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-moss via-brand-moss/80 to-brand-charcoal/40 mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-charcoal to-transparent opacity-90" />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-5xl">
        <h1 className="flex flex-col gap-2">
          <span className="hero-reveal font-plus-jakarta font-bold text-brand-cream text-3xl md:text-5xl lg:text-6xl tracking-tight leading-tight">
            Your private knowledge is the
          </span>
          <span className="hero-reveal font-cormorant italic text-brand-cream text-6xl md:text-8xl lg:text-[120px] leading-[0.9] tracking-tight">
            Thinking partner.
          </span>
        </h1>
        
        <p className="hero-reveal mt-8 text-brand-cream/80 max-w-xl text-lg md:text-xl font-outfit leading-relaxed">
          Self-RAG is a personal AI workspace. Upload documents into organized collections, and have grounded, cited conversations with your own knowledge. 
        </p>

        <div className="hero-reveal mt-12 flex items-center gap-6">
          <a
            href="/sign-up"
            className="group relative overflow-hidden bg-brand-clay text-white px-8 py-4 rounded-full text-base font-semibold tracking-wide shadow-lg transition-all hover:scale-[1.03] hover:shadow-brand-clay/30 inline-flex items-center gap-3"
          >
            <span>Start building your knowledge base</span>
          </a>
          <span className="text-brand-ibm-plex text-xs uppercase tracking-widest text-brand-cream/60">
            Data preserved &middot; End-to-end processing
          </span>
        </div>
      </div>
    </section>
  );
}
