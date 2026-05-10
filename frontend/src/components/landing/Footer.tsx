import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-brand-charcoal text-brand-cream rounded-t-[4rem] px-6 md:px-16 lg:px-24 pt-24 pb-12 overflow-hidden mt-0 relative z-20 shadow-2xl">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start gap-16 mb-24">
        
        {/* Brand & Status */}
        <div className="max-w-sm">
          <Link to="/" className="text-2xl font-plus-jakarta font-bold tracking-tight inline-block mb-6">
            Self-RAG
          </Link>
          <p className="font-outfit text-brand-cream/60 leading-relaxed mb-8 text-sm">
            A personal AI workspace. Your private knowledge, made conversational and explicitly cited.
          </p>
          
          <div className="inline-flex items-center gap-3 bg-white/5 border border-white/10 rounded-full px-4 py-2">
            <div className="w-2 h-2 rounded-full bg-brand-moss animate-pulse" />
            <span className="font-ibm-plex text-xs text-brand-cream/80 uppercase tracking-widest">
              System Operational
            </span>
          </div>
        </div>

        {/* Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-12 lg:gap-20">
          <div>
            <h4 className="font-ibm-plex text-[10px] text-brand-cream/40 uppercase tracking-widest mb-6">Platform</h4>
            <ul className="space-y-4 font-outfit text-sm text-brand-cream/80">
              <li><a href="#platform" className="hover:text-white transition-colors">Features</a></li>
              <li><a href="#methodology" className="hover:text-white transition-colors">Methodology</a></li>
              <li><a href="#pricing" className="hover:text-white transition-colors">Pricing</a></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-ibm-plex text-[10px] text-brand-cream/40 uppercase tracking-widest mb-6">Company</h4>
            <ul className="space-y-4 font-outfit text-sm text-brand-cream/80">
              <li><a href="#" className="hover:text-white transition-colors">About</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
            </ul>
          </div>

          <div className="col-span-2 md:col-span-1">
            <h4 className="font-ibm-plex text-[10px] text-brand-cream/40 uppercase tracking-widest mb-6">Legal</h4>
            <ul className="space-y-4 font-outfit text-sm text-brand-cream/80">
              <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-white transition-colors">Data Security</a></li>
            </ul>
          </div>
        </div>

      </div>

      <div className="border-t border-white/10 pt-8 max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-outfit text-brand-cream/40">
        <p>&copy; {new Date().getFullYear()} Self-RAG Atlas. All rights reserved.</p>
        <p className="font-ibm-plex">v1.2.0-stable</p>
      </div>
    </footer>
  );
}
