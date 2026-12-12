import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck, Watch } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import {
  CountUpMetric,
  CrosshairDivider,
  MiniWatch,
  ScrollReveal,
} from "../../components/ui/ScrollPrimitives.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { api } from "../../services/api.js";
import {
  buildFallback,
  enrichPage,
  parseSections,
  useTimelineScroll,
} from "../../utils/contentPages.js";

const PILLARS = [
  {
    code: "01",
    title: "Dress Precision",
    desc: "Slim cases, balanced lugs, and clean sunray dials designed for formal milestones and effortless daily wear.",
  },
  {
    code: "02",
    title: "Chronograph Tactility",
    desc: "Multi-register subdials, crisp pusher actuation, and legible tachymeter scales calibrated for utility.",
  },
  {
    code: "03",
    title: "Pre-Dispatch Protocol",
    desc: "Every hand alignment, crown thread, clasp tension, and date jump is checked manually prior to dispatch.",
  },
];

export const HeritagePage = () => {
  const { settings } = useSettings();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const reduceMotion = useReducedMotion();

  const heroRef = useRef(null);
  const trackRef = useRef(null);
  const progress = useTimelineScroll(trackRef);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const dialRotate = useTransform(heroScroll, [0, 1], [0, 48]);
  const dialScale = useTransform(heroScroll, [0, 1], [1, 0.9]);

  useEffect(() => {
    let active = true;
    api
      .getContentPage("about")
      .then((res) => {
        if (active) setPage(enrichPage(res?.data, "about", settings));
      })
      .catch(() => {
        if (active) setPage(buildFallback("about", settings));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [settings]);

  const sections = useMemo(() => parseSections(page?.content || ""), [page?.content]);

  return (
    <PageTransition className="overflow-x-clip">
      {/* 01 HERO: Architectural Heritage Banner */}
      <section
        ref={heroRef}
        className="arch-grid relative isolate overflow-hidden border-b border-white/10 bg-[#050505]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-[500px] w-[500px] rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(52,211,153,0.14) 0%, rgba(255,255,255,0.03) 45%, transparent 72%)",
          }}
        />

        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <h1 className="max-w-[12ch] font-display text-[2.75rem] leading-[0.9] font-bold tracking-tight text-white uppercase sm:text-7xl lg:text-8xl">
              Crafted For Every Hour.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-mist sm:text-lg">
              {page?.intro ||
                "Who we are, how we curate our calibres, how every piece is inspected before dispatch, and how we stand behind each watch across Pakistan."}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-xs font-bold tracking-[0.16em] text-neutral-950 uppercase transition hover:bg-neutral-200"
              >
                Explore Collection <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.03] px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition hover:border-white/50"
              >
                Speak With Concierge
              </Link>
            </div>
          </div>

          {/* Right: Scroll-driven rotating architectural calibre emblem */}
          <div className="flex justify-center lg:col-span-5">
            <motion.div
              style={reduceMotion ? undefined : { rotate: dialRotate, scale: dialScale }}
              className="relative flex h-64 w-64 items-center justify-center rounded-full border border-white/15 bg-gradient-to-b from-[#151515] to-[#060606] shadow-[0_30px_80px_rgba(0,0,0,0.85)] sm:h-80 sm:w-80"
            >
              <div className="absolute inset-4 rounded-full border border-white/10" />
              <div className="absolute inset-10 rounded-full border border-dashed border-emerald-400/25" />
              {[0, 90, 180, 270].map((deg) => (
                <span
                  key={deg}
                  aria-hidden="true"
                  style={{ transform: `rotate(${deg}deg)` }}
                  className="absolute inset-2 flex justify-center"
                >
                  <span className="h-2.5 w-0.5 rounded-full bg-emerald-400" />
                </span>
              ))}
              <div className="text-center">
                <Watch className="mx-auto h-8 w-8 text-emerald-300" />
                <p className="mt-2 font-display text-3xl font-bold tracking-tight text-white uppercase">
                  Calibre PK
                </p>
                <p className="font-mono text-[10px] tracking-[0.24em] text-mist uppercase">
                  Inspected • Verified
                </p>
              </div>
            </motion.div>
          </div>
        </div>

        <CrosshairDivider leftLabel="01 HERITAGE" rightLabel="EST. PAKISTAN" className="pb-6" />
      </section>

      {/* 02 STARK WHITE EDITORIAL MANIFESTO + PROOF METRICS */}
      <section className="border-b border-white/10 bg-[#070707] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <ScrollReveal variant="clipReveal" className="lg:col-span-5">
              <div className="h-full border border-white bg-white p-8 text-neutral-950 sm:p-10">
                <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-neutral-500 uppercase">
                  02 / Our Standard
                </p>
                <h2 className="mt-3 font-display text-4xl leading-[0.94] font-bold tracking-tight uppercase sm:text-5xl">
                  Built To Endure
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
                  Buying a watch online should feel as reassuring as inspecting it across a master
                  watchmaker&apos;s counter—transparent specs, real photographs, and personal
                  accountability.
                </p>
                <div className="mt-6 flex items-center gap-2 font-mono text-xs font-semibold text-neutral-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Verified Before Every Dispatch</span>
                </div>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
              <ScrollReveal
                variant="fadeUp"
                delay={0.05}
                className="flex flex-col justify-between border border-white/12 bg-white/[0.02] p-6"
              >
                <span className="font-mono text-[10px] tracking-[0.2em] text-emerald-300 uppercase">
                  + Inspection
                </span>
                <div className="mt-8">
                  <p className="font-display text-5xl font-bold text-white">
                    <CountUpMetric to={100} suffix="%" />
                  </p>
                  <p className="mt-1 text-xs text-mist">Hands, crown &amp; clasp checked</p>
                </div>
              </ScrollReveal>

              <ScrollReveal
                variant="fadeUp"
                delay={0.12}
                className="flex flex-col justify-between border border-white/12 bg-white/[0.02] p-6"
              >
                <span className="font-mono text-[10px] tracking-[0.2em] text-orange-400 uppercase">
                  + Transit Window
                </span>
                <div className="mt-8">
                  <p className="font-display text-5xl font-bold text-white">
                    2–<CountUpMetric to={5} />D
                  </p>
                  <p className="mt-1 text-xs text-mist">Tracked delivery nationwide</p>
                </div>
              </ScrollReveal>

              <ScrollReveal
                variant="fadeUp"
                delay={0.18}
                className="flex flex-col justify-between border border-white/12 bg-white/[0.02] p-6"
              >
                <span className="font-mono text-[10px] tracking-[0.2em] text-blue-400 uppercase">
                  + Warranty
                </span>
                <div className="mt-8">
                  <p className="font-display text-5xl font-bold text-white">
                    <CountUpMetric to={12} suffix="MO" />
                  </p>
                  <p className="mt-1 text-xs text-mist">Movement warranty support</p>
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* 03 LIGHT-SURFACE CORE PILLARS (Avera Light Variant) */}
      <section className="arch-grid-light border-b border-neutral-900/10 bg-[#f4f4f4] py-16 text-neutral-950 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="fadeUp" className="border-b border-neutral-900/15 pb-6">
            <p className="font-mono text-[11px] tracking-[0.24em] text-neutral-500 uppercase">
              03 / Curation Pillars
            </p>
            <h2 className="mt-2 font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl lg:text-6xl">
              How We Select Every Piece
            </h2>
          </ScrollReveal>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {PILLARS.map((pillar, idx) => (
              <ScrollReveal
                key={pillar.code}
                variant="fadeUp"
                delay={idx * 0.08}
                className="border border-neutral-900/12 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-neutral-950"
              >
                <span className="font-mono text-xs font-bold text-emerald-700">{pillar.code}</span>
                <h3 className="mt-3 font-display text-3xl font-bold tracking-tight uppercase">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-neutral-600">{pillar.desc}</p>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 04 SCROLL-TRACKED HERITAGE CHAPTER TIMELINE */}
      <section className="arch-grid py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal variant="fadeUp" className="mb-12">
            <p className="font-mono text-[11px] tracking-[0.24em] text-emerald-300 uppercase">
              04 / Full Chronicle
            </p>
            <h2 className="mt-2 font-display text-4xl font-bold tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
              {page?.title || "About Anmol Watches"}
            </h2>
          </ScrollReveal>

          {loading ? (
            <div className="space-y-4">
              <div className="skeleton-shimmer h-36 rounded-3xl" />
              <div className="skeleton-shimmer h-36 rounded-3xl" />
            </div>
          ) : (
            <div ref={trackRef} className="relative pl-12 sm:pl-24">
              <div
                aria-hidden="true"
                className="absolute top-2 bottom-4 left-5 w-px bg-white/15 sm:left-10"
              />
              <div
                aria-hidden="true"
                className="absolute top-2 left-5 w-px origin-top bg-emerald-400 sm:left-10"
                style={{ height: "calc(100% - 1.5rem)", transform: `scaleY(${progress})` }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-5 z-20 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 ease-out sm:left-10"
                style={{ top: `${Math.min(98, Math.max(2, progress * 100))}%` }}
              >
                <MiniWatch progress={progress} />
              </div>

              <div className="space-y-10">
                {sections.map((section, idx) => (
                  <ScrollReveal key={section.id} variant="fadeUp" amount={0.12}>
                    <article className="glass-panel relative rounded-3xl p-5 sm:p-9">
                      <span
                        aria-hidden="true"
                        className="absolute top-8 -left-[2.15rem] h-2.5 w-2.5 rounded-full border border-emerald-400 bg-obsidian shadow-[0_0_12px_rgba(52,211,153,0.6)] sm:-left-[3.85rem]"
                      />
                      {section.titleHtml && (
                        <div className="mb-4 flex items-baseline justify-between gap-2 border-b border-white/10 pb-3.5">
                          <h3
                            className="font-display text-3xl font-semibold tracking-tight text-white uppercase"
                            dangerouslySetInnerHTML={{ __html: section.titleHtml }}
                          />
                          <span className="font-mono text-xs text-emerald-300">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                        </div>
                      )}
                      <div
                        className="prose-horology text-sm leading-relaxed text-mist sm:text-base"
                        dangerouslySetInnerHTML={{ __html: section.bodyHtml }}
                      />
                    </article>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          )}

          <ScrollReveal
            variant="fadeUp"
            className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-emerald-400/25 bg-emerald-950/20 p-7 sm:p-9"
          >
            <div className="flex items-start gap-4">
              <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-emerald-300" />
              <div>
                <h3 className="font-display text-3xl font-semibold text-white uppercase">
                  Ready To Find Your Next Piece?
                </h3>
                <p className="mt-1 text-sm text-mist">
                  Browse our inspected collection with Cash on Delivery across Pakistan.
                </p>
              </div>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold tracking-[0.16em] text-neutral-950 uppercase transition hover:bg-neutral-200"
            >
              Shop Watches <ArrowUpRight className="h-4 w-4" />
            </Link>
          </ScrollReveal>
        </div>
      </section>
    </PageTransition>
  );
};
