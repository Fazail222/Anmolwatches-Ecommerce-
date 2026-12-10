import { Mail, Phone, ShieldCheck, Watch } from "lucide-react";
import { Link } from "react-router-dom";
import { useSettings } from "../../hooks/useSettings.js";
import { WhatsAppButton } from "../ui/WhatsAppButton.jsx";

export const SiteFooter = () => {
  const { settings } = useSettings();

  return (
    <footer className="mt-20 border-t gold-hairline bg-charcoal/80">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div>
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/40 bg-gold/10 text-gold">
              <Watch className="h-5 w-5" />
            </span>
            <span className="font-serif text-xl font-semibold text-ivory">
              {settings.storeName || "Anmol Watches"}
            </span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-mist">
            Curated mechanical, chronograph, and dress timepieces crafted for discerning collectors across Pakistan.
          </p>
          <div className="mt-5">
            <WhatsAppButton label="WhatsApp Concierge" />
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-mist">
            <li><Link to="/shop" className="hover:text-gold-light">All Watches</Link></li>
            <li><Link to="/shop?featured=true" className="hover:text-gold-light">Featured Collection</Link></li>
            <li><Link to="/about" className="hover:text-gold-light">Our Story</Link></li>
            <li><Link to="/faq" className="hover:text-gold-light">FAQs</Link></li>
            <li><Link to="/contact" className="hover:text-gold-light">Contact Us</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Policies</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-mist">
            <li><Link to="/policies/shipping" className="hover:text-gold-light">Shipping Policy</Link></li>
            <li><Link to="/policies/returns" className="hover:text-gold-light">Returns &amp; Refunds</Link></li>
            <li><Link to="/policies/privacy" className="hover:text-gold-light">Privacy Policy</Link></li>
            <li><Link to="/policies/terms" className="hover:text-gold-light">Terms &amp; Conditions</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Customer Care</h3>
          <ul className="mt-4 space-y-3 text-sm text-mist">
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-gold" />
              <span className="font-mono">{settings.contactPhone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-gold" />
              <span>{settings.contactEmail}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-glow" />
              <span className="text-xs leading-relaxed text-mist/85">
                {settings.warrantySummary}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/5 px-4 py-5 text-center text-xs text-mist/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row sm:px-4">
          <span>© {new Date().getFullYear()} {settings.storeName}. All rights reserved.</span>
          <Link to="/admin/login" className="text-mist/50 transition hover:text-gold">
            Admin Portal
          </Link>
        </div>
      </div>
    </footer>
  );
};
