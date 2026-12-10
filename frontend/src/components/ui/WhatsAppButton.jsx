import { MessageCircle } from "lucide-react";
import { useSettings } from "../../hooks/useSettings.js";
import { buildWhatsAppUrl } from "../../utils/format.js";

export const WhatsAppButton = ({
  text,
  label = "Chat on WhatsApp",
  floating = false,
  className = "",
}) => {
  const { settings } = useSettings();
  const href = buildWhatsAppUrl(settings.whatsappNumber || settings.contactPhone, text);

  if (floating) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className="fixed bottom-5 left-5 z-40 inline-flex items-center gap-2 rounded-full border border-emerald-glow/40 bg-emerald-dial px-4 py-3 text-sm font-semibold text-ivory shadow-xl shadow-black/50 transition hover:-translate-y-0.5 hover:bg-emerald-glow"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-glow/40 bg-emerald-dial/60 px-5 py-3 text-sm font-semibold text-ivory transition hover:bg-emerald-dial ${className}`}
    >
      <MessageCircle className="h-4 w-4 text-emerald-glow" />
      {label}
    </a>
  );
};
