import { Link } from "react-router-dom";
import { Check } from "lucide-react";

export default function Pricing() {
  return (
    <section className="py-32 px-6 md:px-16 lg:px-24 bg-brand-cream" id="pricing">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-20 max-w-3xl mx-auto">
          <p className="font-ibm-plex text-xs uppercase tracking-[0.15em] text-brand-clay font-medium mb-4">Membership</p>
          <h2 className="font-plus-jakarta text-4xl md:text-5xl font-bold text-brand-charcoal mb-6">
            Transparent access.
          </h2>
          <p className="font-outfit text-brand-charcoal/70 text-lg">
            Start building your knowledge base today. Upgrade when you need more capacity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          
          {/* Starter Tier */}
          <PricingCard
            name="Starter"
            price="Free"
            description="Essential functionality for individuals building a personal archive."
            features={[
              "Up to 3 Bins",
              "50 Documents total",
              "Grounded chat responses",
              "Standard ingestion speed"
            ]}
          />

          {/* Pro Tier (Popped) */}
          <PricingCard
            name="Pro"
            price="$12"
            suffix="/mo"
            description="Expanded capacity for researchers, writers, and power users."
            features={[
              "Unlimited Bins",
              "1,000 Documents total",
              "High-priority ingestion",
              "Advanced parametric mixing",
              "Share Bins with viewers"
            ]}
            isHighlighted
          />

          {/* Team Tier */}
          <PricingCard
            name="Team"
            price="$39"
            suffix="/mo"
            description="Collaborative knowledge management for small groups."
            features={[
              "Everything in Pro",
              "Collaborative Bins (Edit access)",
              "Up to 5 Team Members",
              "5,000 Documents total",
              "Shared billing & storage"
            ]}
          />

        </div>
      </div>
    </section>
  );
}

function PricingCard({ 
  name, 
  price, 
  suffix = "", 
  description, 
  features, 
  isHighlighted = false 
}: { 
  name: string; 
  price: string; 
  suffix?: string; 
  description: string; 
  features: string[]; 
  isHighlighted?: boolean;
}) {
  return (
    <div 
      className={`relative p-10 rounded-[2.5rem] flex flex-col transition-all duration-300 ${
        isHighlighted 
          ? "bg-brand-moss text-white shadow-2xl shadow-brand-moss/20 scale-[1.02] md:scale-105 z-10" 
          : "bg-white text-brand-charcoal border border-brand-charcoal/5 shadow-sm"
      }`}
    >
      <div className="mb-8">
        <h3 className={`font-ibm-plex text-sm uppercase tracking-widest mb-4 ${isHighlighted ? "text-brand-clay" : "text-brand-charcoal/50"}`}>
          {name}
        </h3>
        <div className="flex items-baseline gap-1 mb-4">
          <span className="font-plus-jakarta text-5xl font-bold tracking-tight">{price}</span>
          {suffix && <span className={`font-outfit text-lg ${isHighlighted ? "text-brand-cream/60" : "text-brand-charcoal/40"}`}>{suffix}</span>}
        </div>
        <p className={`font-outfit text-sm leading-relaxed ${isHighlighted ? "text-brand-cream/80" : "text-brand-charcoal/70"}`}>
          {description}
        </p>
      </div>

      <ul className="flex-1 space-y-4 mb-10">
        {features.map((feature, i) => (
          <li key={i} className="flex items-start gap-4">
            <Check className={`w-5 h-5 shrink-0 ${isHighlighted ? "text-brand-clay" : "text-brand-moss"}`} />
            <span className={`font-outfit text-sm ${isHighlighted ? "text-brand-cream" : "text-brand-charcoal/80"}`}>
              {feature}
            </span>
          </li>
        ))}
      </ul>

      <Link
        to="/sign-up"
        className={`w-full py-4 text-center rounded-full font-plus-jakarta font-bold tracking-wide transition-transform hover:scale-[1.02] ${
          isHighlighted 
            ? "bg-brand-clay text-white shadow-lg shadow-brand-clay/20" 
            : "bg-brand-charcoal/5 text-brand-charcoal hover:bg-brand-charcoal/10"
        }`}
      >
        Select {name}
      </Link>
    </div>
  );
}
