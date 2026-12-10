import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { WhatsAppButton } from "../../components/ui/WhatsAppButton.jsx";
import { useSettings } from "../../hooks/useSettings.js";

export const ContactPage = () => {
  const { settings } = useSettings();

  return (
    <PageTransition className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">
          Concierge &amp; Support
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-ivory sm:text-5xl">
          Contact {settings.storeName}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-mist sm:text-base">
          Questions about an order, strap sizing, or manual payment verification? Reach our team directly.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="glass-panel rounded-3xl p-7">
          <h2 className="font-serif text-2xl font-semibold text-ivory">Direct Channels</h2>
          <div className="mt-6 space-y-5 text-sm">
            <div className="flex items-start gap-3.5">
              <Phone className="mt-0.5 h-5 w-5 text-gold" />
              <div>
                <p className="text-xs font-semibold tracking-wider text-mist uppercase">Phone</p>
                <p className="mt-0.5 font-mono text-ivory">{settings.contactPhone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Mail className="mt-0.5 h-5 w-5 text-gold" />
              <div>
                <p className="text-xs font-semibold tracking-wider text-mist uppercase">Email</p>
                <p className="mt-0.5 text-ivory">{settings.contactEmail}</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Clock className="mt-0.5 h-5 w-5 text-gold" />
              <div>
                <p className="text-xs font-semibold tracking-wider text-mist uppercase">Support Hours</p>
                <p className="mt-0.5 text-mist">Monday – Saturday, 10:00 AM – 8:00 PM PKT</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <MapPin className="mt-0.5 h-5 w-5 text-gold" />
              <div>
                <p className="text-xs font-semibold tracking-wider text-mist uppercase">Service Area</p>
                <p className="mt-0.5 text-mist">Nationwide Courier Delivery across Pakistan</p>
              </div>
            </div>
          </div>

          <div className="mt-7">
            <WhatsAppButton label="Chat on WhatsApp Now" className="w-full" />
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-7">
          <h2 className="font-serif text-2xl font-semibold text-ivory">Shipping &amp; Warranty</h2>
          <div className="mt-6 space-y-5 text-sm text-mist">
            <div>
              <h3 className="font-semibold text-gold-light">Shipping Summary</h3>
              <p className="mt-1 leading-relaxed">{settings.shippingPolicySummary}</p>
            </div>
            <div>
              <h3 className="font-semibold text-gold-light">Return Policy</h3>
              <p className="mt-1 leading-relaxed">{settings.returnPolicySummary}</p>
            </div>
            <div>
              <h3 className="font-semibold text-gold-light">Warranty Coverage</h3>
              <p className="mt-1 leading-relaxed">{settings.warrantySummary}</p>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
