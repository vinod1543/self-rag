import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function Philosophy() {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Parallax Image
      gsap.to(imageRef.current, {
        y: "20%",
        ease: "none",
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });

      // Text Reveal
      gsap.fromTo(
        ".manifesto-line",
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 1.2,
          stagger: 0.2,
          ease: "power3.out",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 60%",
          },
        }
      );
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={containerRef} className="relative py-40 md:py-60 px-6 md:px-16 lg:px-24 bg-brand-charcoal overflow-hidden flex items-center justify-center">
      {/* Background Texture */}
      <div className="absolute inset-0 z-0">
        <img
          ref={imageRef}
          src="https://images.unsplash.com/photo-1507413245164-6160d8298b31?q=80&w=2600&auto=format&fit=crop"
          alt="Science aesthetic"
          className="w-full h-[120%] object-cover opacity-10 mix-blend-screen scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-charcoal via-transparent to-brand-charcoal opacity-90" />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-5xl text-center">
        <p className="manifesto-line font-outfit text-brand-cream/60 text-lg md:text-2xl mb-6 md:mb-10 max-w-2xl mx-auto">
          Most generic platforms focus on generating answers from vast, unknown lakes of data.
        </p>
        <h2 className="manifesto-line font-cormorant italic text-brand-cream text-4xl md:text-6xl lg:text-7xl leading-tight">
          We focus on providing absolute precision rooted <span className="text-brand-clay font-bold">solely in your curated knowledge</span>.
        </h2>
      </div>
    </section>
  );
}
