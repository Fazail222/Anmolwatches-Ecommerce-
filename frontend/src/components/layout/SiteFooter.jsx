import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";
import { useSettings } from "../../hooks/useSettings.js";
import { BrandLogo } from "../ui/BrandLogo.jsx";
import { WhatsAppButton } from "../ui/WhatsAppButton.jsx";
import { ScriptText, Underline } from "../../components/ui/AnimatedText.jsx";
const LINKS = [
  ["Shop", "/shop"],
  ["Featured", "/shop?featured=true"],
  ["Heritage", "/about"],
  ["FAQ", "/faq"],
  ["Contact", "/contact"],
  ["Shipping", "/policies/shipping"],
  ["Returns", "/policies/returns"],
  ["Privacy", "/policies/privacy"],
  ["Terms", "/policies/terms"],
  ["Admin", "/admin/login"],
];

export const SiteFooter = () => {
  const { settings } = useSettings();
  const footerRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: footerRef, offset: ["start end", "end end"] });
  const wordmarkY = useTransform(scrollYProgress, [0, 1], [36, 0]);
  const storeName = settings.storeName || "Anmol Watches";

  return (
    <footer
      ref={footerRef}
      className="relative mt-14 overflow-x-clip border-t border-white/10 bg-[#050505] pt-12 sm:mt-20 sm:pt-20 lg:pt-24"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-8 pb-10 text-center sm:pb-12">
          <div className="flex min-w-0 flex-col items-center">
            <BrandLogo variant="stacked" markClassName="h-12 w-12 sm:h-14 sm:w-14" className="mb-5 items-center text-center sm:mb-7" />

            <h2 className="max-w-[12ch] font-display text-3xl leading-[0.98] font-bold text-white uppercase sm:text-5xl md:text-6xl lg:text-7xl">
              Find your next <Underline delay={1.6}>
  <ScriptText delay={0.5} className="text-emerald-300">Watch</ScriptText>
</Underline>
            </h2>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-mist sm:mt-5 sm:text-base">
              Every piece is checked before dispatch and delivered across Pakistan with cash on delivery.
            </p>

            <div className="mt-6 flex w-full flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
              <Link
                to="/shop"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold text-neutral-950 uppercase transition hover:bg-neutral-200 sm:w-auto"
              >
                Shop collection <ArrowUpRight className="h-4 w-4 shrink-0" />
              </Link>
              <WhatsAppButton
                label="Chat on WhatsApp"
                className="w-full justify-center rounded-full px-5 py-3 text-xs sm:w-auto"
              />
            </div>
          </div>

          <div className="flex w-full min-w-0 flex-col items-center gap-3 border-t border-white/10 pt-5 text-xs text-mist sm:pt-6 sm:text-sm">
            {settings.contactPhone && (
              <a
                href={`tel:${settings.contactPhone}`}
                className="flex max-w-full min-w-0 items-center justify-center gap-3 py-0.5 transition hover:text-white"
              >
                <Phone className="h-4 w-4 shrink-0 text-emerald-300" />
                <span className="truncate">{settings.contactPhone}</span>
              </a>
            )}
            {settings.contactEmail && (
              <a
                href={`mailto:${settings.contactEmail}`}
                className="flex max-w-full min-w-0 items-center justify-center gap-3 py-0.5 transition hover:text-white"
              >
                <Mail className="h-4 w-4 shrink-0 text-emerald-300" />
                <span className="break-all sm:truncate">{settings.contactEmail}</span>
              </a>
            )}
            {settings.warrantySummary && (
              <p className="leading-relaxed text-mist/90">{settings.warrantySummary}</p>
            )}
          </div>
        </div>

        <nav
          aria-label="Footer"
          className="flex flex-col items-center gap-4 border-t border-white/10 py-5 text-center text-xs text-mist sm:py-6 sm:text-sm"
        >
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-2.5 sm:gap-x-6 sm:gap-y-3">
            {LINKS.map(([text, to]) => (
              <Link key={to} to={to} className="py-0.5 transition hover:text-white">
                {text}
              </Link>
            ))}
          </div>
          <span className="text-mist/80">
            © {new Date().getFullYear()} {storeName}
          </span>
        </nav>
      </div>

      <motion.p
        aria-hidden="true"
        style={reduceMotion ? undefined : { y: wordmarkY }}
        className="pointer-events-none -mb-[0.16em] overflow-hidden text-center text-[21vw] leading-[0.82] font-bold tracking-[-0.04em] text-white select-none sm:text-[23vw] sm:leading-[0.8]"
      >
        {storeName.split(" ")[0]}
      </motion.p>
    </footer>
  );
};