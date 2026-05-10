import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import Features from "@/components/landing/Features";
import Philosophy from "@/components/landing/Philosophy";
import Protocol from "@/components/landing/Protocol";
import Pricing from "@/components/landing/Pricing";
import Footer from "@/components/landing/Footer";

gsap.registerPlugin(ScrollTrigger);

export default function LandingPage() {
  // Global noise overlay is handled via CSS in styles.css

  return (
    <div className="relative min-h-screen bg-brand-cream text-brand-charcoal overflow-x-hidden font-outfit">
      <div className="noise-overlay" />
      <Navbar />
      <main>
        <Hero />
        <Features />
        <Philosophy />
        <Protocol />
        <Pricing />
      </main>
      <Footer />
    </div>
  );
}
