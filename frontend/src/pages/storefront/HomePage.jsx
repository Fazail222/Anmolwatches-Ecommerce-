import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ProductCard } from "../../components/products/ProductCard.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import {
  CountUpMetric,
  CrosshairDivider,
  ScrollReveal,
} from "../../components/ui/ScrollPrimitives.jsx";
import { ProductGridSkeleton } from "../../components/ui/Skeletons.jsx";
import { WhatsAppButton } from "../../components/ui/WhatsAppButton.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { api } from "../../services/api.js";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-light";

const SectionHead = ({ index, title, to, linkLabel }) => (
  <ScrollReveal variant="fadeUp" className="border-b border-white/12 pb-5">
    <p className="font-mono text-[11px] tracking-[0.24em] text-emerald-300 uppercase">{index}</p>
    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
      <h2 className="font-display text-3xl font-semibold tracking-tight text-white uppercase sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      <Link
        to={to}
        className={`group inline-flex shrink-0 items-center gap-1.5 font-mono text-xs tracking-[0.18em] text-mist uppercase transition hover:text-white ${focusRing}`}
      >
        {linkLabel}
        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </Link>
    </div>
  </ScrollReveal>
);

const Grid = ({ items }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4">
    {items.map((product, i) => (
      <ProductCard key={product._id} product={product} index={i} />
    ))}
  </div>
);

const Empty = ({ children }) => <p className="py-10 text-base text-mist">{children}</p>;

const MINUTE_TICKS = Array.from({ length: 60 }, (_, i) => i * 6);
const HOUR_NUMERALS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const lerp = (a, b, t) => a + (b - a) * t;

/**
 * Interactive 3D watch with Avera-inspired emerald precision marker at 12 o'clock.
 */
const Watch3D = ({ label }) => {
  const stage = useRef(null);
  const body = useRef(null);
  const front = useRef(null);
  const back = useRef(null);
  const glare = useRef(null);
  const hint = useRef(null);
  const readout = useRef(null);
  const balance = useRef(null);
  const hourHand = useRef(null);
  const minuteHand = useRef(null);
  const secondHand = useRef(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const st = { px: 0, py: 0, tx: 0, ty: 0, spin: 0, vel: 0, drag: false, lastX: 0, lastSec: -1 };
    let raf;
    let timer;

    const paint = () => {
      const now = new Date();
      const s = now.getSeconds() + now.getMilliseconds() / 1000;
      const m = now.getMinutes() + s / 60;
      const h = (now.getHours() % 12) + m / 60;
      hourHand.current.style.transform = `translateZ(22px) rotate(${h * 30}deg)`;
      minuteHand.current.style.transform = `translateZ(28px) rotate(${m * 6}deg)`;
      secondHand.current.style.transform = `translateZ(34px) rotate(${(reduce ? Math.floor(s) : s) * 6}deg)`;
      if (Math.floor(s) !== st.lastSec) {
        st.lastSec = Math.floor(s);
        readout.current.textContent = now.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
      }
      if (!reduce) {
        balance.current.style.transform = `rotate(${Math.sin(now.getTime() / 40) * 140}deg)`;
      }

      const k = reduce ? 1 : 0.08;
      st.tx = lerp(st.tx, st.px, k);
      st.ty = lerp(st.ty, st.py, k);
      const rx = -st.ty * 14 + 7;
      const ry = st.tx * 16 - 8 + st.spin;
      body.current.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;

      const facing = Math.cos((ry * Math.PI) / 180) >= 0;
      front.current.style.opacity = facing ? "1" : "0";
      back.current.style.opacity = facing ? "0" : "1";
      glare.current.style.transform = `translateZ(44px) translate3d(${-st.tx * 10}px, ${-st.ty * 10}px, 0)`;
    };

    const loop = () => {
      if (!st.drag) {
        if (Math.abs(st.vel) > 0.25) {
          st.spin += st.vel;
          st.vel *= 0.95;
        } else {
          st.vel = 0;
          st.spin = lerp(st.spin, Math.round(st.spin / 360) * 360, 0.06);
        }
      }
      paint();
      raf = requestAnimationFrame(loop);
    };

    const onWindowMove = (e) => {
      if (e.pointerType !== "mouse") return;
      st.px = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      st.py = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
    };
    const onWindowLeave = () => {
      st.px = 0;
      st.py = 0;
    };

    const down = (e) => {
      st.drag = true;
      st.vel = 0;
      st.lastX = e.clientX;
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
      if (hint.current) hint.current.style.opacity = "0";
    };
    const move = (e) => {
      if (!st.drag) return;
      const d = (e.clientX - st.lastX) * 0.7;
      st.lastX = e.clientX;
      st.spin += d;
      st.vel = lerp(st.vel, d, 0.5);
      if (reduce) paint();
    };
    const up = () => {
      if (!st.drag) return;
      st.drag = false;
      el.style.cursor = "grab";
      if (reduce) {
        st.vel = 0;
        st.spin = Math.round(st.spin / 360) * 360;
        paint();
      }
    };

    window.addEventListener("pointermove", onWindowMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onWindowLeave);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    if (reduce) {
      paint();
      timer = setInterval(paint, 1000);
    } else {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      window.removeEventListener("pointermove", onWindowMove);
      document.documentElement.removeEventListener("pointerleave", onWindowLeave);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div className="relative flex flex-col items-center justify-center py-6 lg:py-0" aria-hidden="true">
      {/* Emerald + white atmospheric halo */}
      <div
        className="pointer-events-none absolute h-[min(86vw,490px)] w-[min(86vw,490px)] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(52,211,153,0.16) 0%, rgba(255,255,255,0.06) 40%, transparent 74%)",
        }}
      />

      <div
        ref={stage}
        data-cursor-label="Drag"
        className="relative cursor-grab select-none"
        style={{ perspective: "1200px", touchAction: "pan-y" }}
      >
        <div
          ref={body}
          className="relative flex aspect-square w-[min(74vw,400px)] items-center justify-center"
          style={{ transformStyle: "preserve-3d", transform: "rotateX(7deg) rotateY(-8deg)" }}
        >
          <div className="absolute inset-1 rounded-full bg-black/85 blur-xl" style={{ transform: "translateZ(-28px)" }} />

          <div
            className="absolute inset-0 rounded-full border border-white/25 bg-gradient-to-br from-[#3a3a3a] via-[#141414] to-[#050505] shadow-[0_25px_60px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,255,255,0.35)]"
            style={{ transform: "translateZ(-10px)" }}
          />

          {/* Knurled crown */}
          <div
            className="absolute top-1/2 -right-[18px] h-11 w-5 -translate-y-1/2 rounded-r-md border border-white/40 bg-gradient-to-b from-white/50 via-neutral-400/40 to-neutral-800 shadow-[4px_4px_14px_rgba(0,0,0,0.75)]"
            style={{
              transform: "translateZ(4px)",
              backgroundImage:
                "repeating-linear-gradient(to bottom, rgba(255,255,255,0.25) 0px, rgba(255,255,255,0.25) 1px, transparent 1px, transparent 3px)",
            }}
          />

          {/* FRONT */}
          <div ref={front} className="absolute inset-0 flex items-center justify-center" style={{ transformStyle: "preserve-3d" }}>
            <div
              className="absolute inset-[10px] rounded-full border-2 border-white/35 bg-gradient-to-tr from-[#0a0a0a] via-[#161616] to-[#2a2a2a] shadow-[inset_0_0_24px_rgba(0,0,0,0.9),0_0_24px_rgba(52,211,153,0.1)]"
              style={{ transform: "translateZ(6px)" }}
            />

            <div
              className="relative flex h-[calc(100%-34px)] w-[calc(100%-34px)] items-center justify-center rounded-full border border-white/10"
              style={{
                transformStyle: "preserve-3d",
                transform: "translateZ(12px)",
                background:
                  "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.1) 0%, rgba(14,14,14,0.97) 58%, rgba(4,4,4,1) 100%)",
              }}
            >
              {/* Emerald telemetry LED pill at 12 o'clock */}
              <div
                className="absolute top-[7.5%] left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.95)]"
                style={{ transform: "translateZ(20px)" }}
              />

              <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
                {MINUTE_TICKS.map((deg, idx) => {
                  const isHour = idx % 5 === 0;
                  return (
                    <line
                      key={deg}
                      x1="100"
                      y1={isHour ? "7" : "9"}
                      x2="100"
                      y2={isHour ? "15" : "13"}
                      stroke={isHour ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.2)"}
                      strokeWidth={isHour ? "1.6" : "0.8"}
                      strokeLinecap="round"
                      transform={`rotate(${deg} 100 100)`}
                    />
                  );
                })}
                <circle cx="100" cy="100" r="73" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.7" />
              </svg>

              <div className="absolute inset-0" style={{ transform: "translateZ(18px)" }}>
                {HOUR_NUMERALS.map((num, i) => {
                  const rad = ((i * 30 - 90) * Math.PI) / 180;
                  return (
                    <span
                      key={num}
                      style={{ left: `${50 + 36.5 * Math.cos(rad)}%`, top: `${50 + 36.5 * Math.sin(rad)}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 font-mono ${
                        num % 3 === 0 ? "text-xs font-semibold text-white sm:text-sm" : "text-[10px] text-ivory/50"
                      }`}
                    >
                      {num}
                    </span>
                  );
                })}
              </div>

              {label && (
                <span
                  className="absolute top-[27%] font-display text-sm font-semibold tracking-[0.18em] text-ivory/90 uppercase sm:text-base"
                  style={{ transform: "translateZ(15px)" }}
                >
                  {label}
                </span>
              )}

              <span
                ref={readout}
                className="absolute bottom-[23%] font-mono text-[10px] tracking-[0.2em] text-emerald-300/90 tabular-nums"
                style={{ transform: "translateZ(15px)" }}
              />

              <div ref={hourHand} className="absolute inset-0">
                <div className="mx-auto mt-[25%] h-[25%] w-[3.5px] rounded-full bg-gradient-to-t from-neutral-300 to-white shadow-[0_4px_8px_rgba(0,0,0,0.65)]" />
              </div>
              <div ref={minuteHand} className="absolute inset-0">
                <div className="mx-auto mt-[15%] h-[35%] w-[2.2px] rounded-full bg-gradient-to-t from-neutral-300 to-white shadow-[0_6px_12px_rgba(0,0,0,0.75)]" />
              </div>
              <div ref={secondHand} className="absolute inset-0">
                <div className="mx-auto mt-[11%] h-[45%] w-[1.2px] rounded-full bg-emerald-400 shadow-[0_2px_8px_rgba(52,211,153,0.6)]" />
                <div className="mx-auto -mt-1 h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_2px_6px_rgba(0,0,0,0.7)]" />
              </div>

              <div
                className="relative h-3.5 w-3.5 rounded-full border border-black bg-gradient-to-br from-white to-neutral-500 shadow-[0_3px_8px_rgba(0,0,0,0.85)]"
                style={{ transform: "translateZ(38px)" }}
              />
            </div>

            <div
              ref={glare}
              className="pointer-events-none absolute inset-[12px] rounded-full opacity-55"
              style={{
                transform: "translateZ(44px)",
                background:
                  "linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 36%, transparent 60%)",
              }}
            />
          </div>

          {/* BACK */}
          <div
            ref={back}
            className="absolute inset-[6px] flex flex-col items-center justify-center rounded-full border border-white/25 opacity-0"
            style={{
              transform: "translateZ(-12px) rotateY(180deg)",
              background:
                "repeating-radial-gradient(circle at 50% 50%, #2b2b2b 0px, #1c1c1c 2px, #262626 4px), radial-gradient(circle at 40% 30%, #3d3d3d, #0d0d0d)",
              backgroundBlendMode: "overlay",
            }}
          >
            <div className="absolute inset-[9%] rounded-full border border-white/15" />
            <span className="absolute top-[15%] font-display text-base font-semibold tracking-[0.2em] text-ivory/80 uppercase">
              {label || "Anmol Watches"}
            </span>
            <div className="relative flex h-[42%] w-[42%] items-center justify-center rounded-full border-2 border-emerald-400/30 bg-black/75 shadow-[inset_0_0_20px_rgba(0,0,0,0.9)]">
              <svg ref={balance} viewBox="0 0 100 100" className="h-[72%] w-[72%]">
                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(52,211,153,0.8)" strokeWidth="5" />
                {[0, 45, 90, 135].map((a) => (
                  <line key={a} x1="50" y1="12" x2="50" y2="88" stroke="rgba(255,255,255,0.55)" strokeWidth="3" transform={`rotate(${a} 50 50)`} />
                ))}
                <circle cx="50" cy="50" r="6" fill="#fff" />
              </svg>
            </div>
            <span className="absolute bottom-[15%] font-mono text-[10px] tracking-[0.18em] text-emerald-300 uppercase">
              Calibre Verified
            </span>
          </div>
        </div>
      </div>

      <p ref={hint} className="mt-5 font-mono text-[11px] tracking-[0.2em] text-mist/70 uppercase transition-opacity duration-700">
        Drag watch to inspect caseback
      </p>
    </div>
  );
};

const CALIBRE_CHAPTERS = [
  {
    code: "01",
    title: "CALIBRE PRECISION",
    desc: "Every automatic and quartz movement undergoes multi-position timing calibration before leaving our vault.",
    metric: "99.8%",
    metricLabel: "Accuracy Index",
  },
  {
    code: "02",
    title: "SAPPHIRE & CASE ARCHITECTURE",
    desc: "Brushed 316L stainless steel cases paired with scratch-resistant crystals built for daily endurance.",
    metric: "10 ATM",
    metricLabel: "Seal Integrity",
  },
  {
    code: "03",
    title: "VERIFIED DISPATCH ACROSS PAKISTAN",
    desc: "Pay cash on delivery or via bank transfer. Live tracking numbers and 7-day inspection returns included.",
    metric: "100%",
    metricLabel: "Pre-Ship Check",
  },
];

/**
 * Sticky scroll-choreographed telemetry & companion dashboard section (Avera homage).
 */
const TelemetryShowcaseSection = () => {
  const containerRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const [activeStage, setActiveStage] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const wavePathLength = useTransform(scrollYProgress, [0.05, 0.85], [0.18, 1]);
  const cardTiltY = useTransform(scrollYProgress, [0, 0.5, 1], [4, 0, -4]);
  const barProgress = useTransform(scrollYProgress, [0, 1], ["15%", "100%"]);

  useEffect(() => {
    return scrollYProgress.on("change", (v) => {
      if (v < 0.34) setActiveStage(0);
      else if (v < 0.68) setActiveStage(1);
      else setActiveStage(2);
    });
  }, [scrollYProgress]);

  return (
    <section
      ref={containerRef}
      className="arch-grid relative border-b border-white/10 bg-[#070707] lg:min-h-[165vh]"
    >
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:sticky lg:top-20 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left column: scroll-linked chapters */}
          <div className="lg:col-span-6">
            <p className="font-mono text-[11px] tracking-[0.24em] text-emerald-300 uppercase">
              02 / Seamless Calibration
            </p>
            <h2 className="mt-3 font-display text-4xl leading-[0.94] font-semibold tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
              The Evolution of Horology
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-mist sm:text-base">
              Real-time inspection telemetry, regulated mechanical calibres, and protected delivery
              from our studio straight to your wrist.
            </p>

            {/* Scroll progress track */}
            <div className="mt-8 space-y-4">
              {CALIBRE_CHAPTERS.map((chap, idx) => {
                const isActive = activeStage === idx;
                return (
                  <div
                    key={chap.code}
                    className={`rounded-2xl border p-4 transition-all duration-300 ${
                      isActive
                        ? "border-emerald-400/40 bg-white/[0.04] shadow-[0_0_30px_rgba(52,211,153,0.08)]"
                        : "border-white/8 bg-transparent opacity-60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold tracking-[0.2em] text-white">
                        {chap.code} — {chap.title}
                      </span>
                      <span className="font-mono text-xs font-bold text-emerald-300">
                        {chap.metric}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-mist">{chap.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right column: Avera-inspired dark companion telemetry frame */}
          <div className="lg:col-span-6">
            <motion.div
              style={reduceMotion ? undefined : { rotateY: cardTiltY }}
              className="relative mx-auto max-w-md rounded-[2rem] border border-white/15 bg-gradient-to-b from-[#141414] to-[#080808] p-6 shadow-[0_32px_80px_rgba(0,0,0,0.85)]"
            >
              {/* Top bezel bar */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="font-mono text-[10px] tracking-[0.2em] text-mist uppercase">
                    Calibre Telemetry
                  </p>
                  <p className="font-mono text-sm font-semibold text-white">
                    Stage {CALIBRE_CHAPTERS[activeStage].code} • Active
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-emerald-300 uppercase">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  Live Check
                </span>
              </div>

              {/* Semi-circular gauge (Avera Stress Monitor homage) */}
              <div className="mt-6 flex flex-col items-center">
                <svg viewBox="0 0 200 112" className="w-56">
                  <path
                    d="M 20 100 A 80 80 0 0 1 180 100"
                    fill="none"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 20 100 A 80 80 0 0 1 155 41"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <text
                    x="100"
                    y="78"
                    textAnchor="middle"
                    fill="#ffffff"
                    className="font-mono text-3xl font-bold"
                  >
                    {CALIBRE_CHAPTERS[activeStage].metric}
                  </text>
                  <text
                    x="100"
                    y="98"
                    textAnchor="middle"
                    fill="#34d399"
                    className="font-mono text-[10px] tracking-widest uppercase"
                  >
                    {CALIBRE_CHAPTERS[activeStage].metricLabel}
                  </text>
                </svg>
              </div>

              {/* Dual-line scroll-animated waveform chart */}
              <div className="mt-2 rounded-2xl border border-white/10 bg-black/55 p-4">
                <div className="flex items-center justify-between font-mono text-[10px] text-mist uppercase">
                  <span>Beat Amplitude Curve</span>
                  <span className="text-emerald-300">28,800 vph</span>
                </div>
                <svg viewBox="0 0 320 90" className="mt-2 h-20 w-full">
                  <line x1="0" y1="45" x2="320" y2="45" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                  <motion.path
                    d="M 0 65 C 35 60, 50 26, 85 32 C 118 38, 132 72, 168 54 C 202 36, 224 18, 258 28 C 284 36, 300 24, 320 20"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    style={reduceMotion ? undefined : { pathLength: wavePathLength }}
                  />
                  <motion.path
                    d="M 0 74 C 40 70, 62 48, 96 52 C 128 56, 150 78, 184 64 C 218 50, 245 40, 278 46 C 296 50, 308 42, 320 38"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeOpacity="0.85"
                    style={reduceMotion ? undefined : { pathLength: wavePathLength }}
                  />
                </svg>

                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    style={reduceMotion ? { width: "100%" } : { width: barProgress }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-blue-400"
                  />
                </div>
              </div>

              {/* Three colored telemetry badges */}
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <p className="font-mono text-[10px] text-emerald-300 uppercase">Timing</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-white">91%</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <p className="font-mono text-[10px] text-orange-400 uppercase">Reserve</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-white">72h</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <p className="font-mono text-[10px] text-blue-400 uppercase">Seal</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-white">10 ATM</p>
                </div>
              </div>

              <Link
                to="/shop"
                className="mt-5 flex items-center justify-between rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 font-mono text-xs font-semibold tracking-wider text-white uppercase transition hover:border-emerald-400/50 hover:bg-emerald-500/10"
              >
                <span>Explore Inspected Catalog</span>
                <ArrowRight className="h-4 w-4 text-emerald-300" />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};

const heroParent = { hidden: {}, show: { transition: { staggerChildren: 0.1 } } };
const heroChild = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] } },
};

export const HomePage = () => {
  const { settings, categories = [] } = useSettings();
  const [featured, setFeatured] = useState([]);
  const [newest, setNewest] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const spotlight = useRef(null);
  const heroRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const watchParallaxY = useTransform(heroScroll, [0, 1], [0, 72]);

  // Cursor spotlight, updated through CSS variables (no re-renders).
  useEffect(() => {
    const el = spotlight.current;
    if (!el) return undefined;
    const move = (e) => {
      if (e.pointerType !== "mouse") return;
      el.style.setProperty("--sx", `${e.clientX}px`);
      el.style.setProperty("--sy", `${e.clientY}px`);
      el.style.opacity = "1";
    };
    const leave = () => {
      el.style.opacity = "0";
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [feat, fresh, best] = await Promise.allSettled([
        api.getPublicProducts({ featured: "true", limit: 4 }),
        api.getPublicProducts({ sort: "newest", limit: 4 }),
        api.getPublicProducts({ sort: "bestselling", limit: 4 }),
      ]);
      if (!active) return;
      const data = (r) => (r.status === "fulfilled" ? r.value?.data || [] : []);
      setFeatured(data(feat));
      setNewest(data(fresh));
      setBestSellers(data(best).filter((p) => (p.salesCount || 0) > 0));
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative overflow-x-clip">
      <div
        ref={spotlight}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-0 transition-opacity duration-300 motion-reduce:hidden"
        style={{
          background:
            "radial-gradient(520px circle at var(--sx, -999px) var(--sy, -999px), rgba(52,211,153,0.06), rgba(255,255,255,0.02) 38%, transparent 70%)",
        }}
      />

      <PageTransition className="relative z-10">
        {/* 01 HERO: Architectural grid + 3D watch + floating parallax telemetry widgets */}
        <section
          ref={heroRef}
          className="arch-grid relative isolate overflow-hidden border-b border-white/10 bg-[#050505]"
        >
          {/* Left vertical index rail (Avera signature) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 hidden -translate-y-1/2 flex-col gap-10 font-mono text-[10px] tracking-[0.24em] text-mist/60 uppercase 2xl:flex"
          >
            <span className="text-emerald-300">+ 01 PRECISION</span>
            <span>+ 02 CALIBRE</span>
            <span>+ 03 HERITAGE</span>
          </div>

          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-12 pb-16 sm:px-6 sm:pt-16 lg:min-h-[calc(100svh-5.5rem)] lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:py-14">
            <motion.div variants={heroParent} initial="hidden" animate="show">
              <motion.h1
                variants={heroChild}
                className="max-w-[11ch] font-display text-[2.75rem] leading-[0.92] font-bold tracking-tight text-white uppercase sm:text-7xl lg:text-[5.5rem]"
              >
                Time That Powers Human Precision.
              </motion.h1>

              <motion.p
                variants={heroChild}
                className="mt-6 max-w-md text-base leading-relaxed text-mist sm:text-lg"
              >
                Dress watches, chronographs, and regulated automatics. Every piece is inspected
                before dispatch, delivered across Pakistan, and backed by Cash on Delivery.
              </motion.p>

              <motion.div
                variants={heroChild}
                className="mt-8 flex flex-wrap items-center gap-4"
              >
                <Link
                  to="/shop"
                  className={`inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-xs font-bold tracking-[0.16em] text-neutral-950 uppercase transition hover:bg-neutral-200 ${focusRing}`}
                >
                  Go To Shop <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/shop?featured=true"
                  className={`inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.03] px-6 py-3.5 text-xs font-semibold tracking-[0.16em] text-ivory uppercase transition hover:border-white/50 ${focusRing}`}
                >
                  Featured Pieces
                </Link>
              </motion.div>

              <motion.div
                variants={heroChild}
                className="mt-10 grid max-w-md grid-cols-3 gap-2.5 border-t border-white/10 pt-5 font-mono sm:gap-4"
              >
                <div>
                  <p className="text-[10px] tracking-widest text-mist uppercase">Delivery</p>
                  <p className="mt-1 text-xs font-semibold text-white">Pakistan COD</p>
                </div>
                <div>
                  <p className="text-[10px] tracking-widest text-mist uppercase">Warranty</p>
                  <p className="mt-1 text-xs font-semibold text-emerald-300">12 Months</p>
                </div>
                <div>
                  <p className="text-[10px] tracking-widest text-mist uppercase">Inspection</p>
                  <p className="mt-1 text-xs font-semibold text-white">Pre-Checked</p>
                </div>
              </motion.div>
            </motion.div>

            {/* Right: 3D watch */}
            <div className="relative flex items-center justify-center">
              <motion.div style={reduceMotion ? undefined : { y: watchParallaxY }}>
                <Watch3D label={settings.storeName} />
              </motion.div>
            </div>
          </div>

          <CrosshairDivider
            leftLabel="01 PERFORMANCE"
            rightLabel="02 CALIBRE TELEMETRY"
            className="pb-6"
          />
        </section>

        {/* 02 STICKY SCROLL-DRIVEN TELEMETRY SHOWCASE */}
        <TelemetryShowcaseSection />

        {/* 03 FULL-BLEED EDITORIAL GRID ("ELITE CRAFTSMANSHIP" - Avera ELITE OUTPUT homage) */}
        <section className="arch-grid relative overflow-hidden border-b border-white/10 bg-[#050505] py-16 sm:py-24">
          {/* Subtle atmospheric concentric dial background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              background:
                "radial-gradient(circle at 75% 50%, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 35%, transparent 65%)",
            }}
          />

          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Signature stark white sharp-cornered editorial card */}
              <ScrollReveal variant="clipReveal" className="lg:col-span-5">
                <div className="border border-white bg-white p-8 text-neutral-950 shadow-[0_24px_60px_rgba(0,0,0,0.7)] sm:p-10">
                  <p className="font-mono text-[10px] font-semibold tracking-[0.24em] text-neutral-500 uppercase">
                    03 / Standards
                  </p>
                  <h2 className="mt-3 font-display text-4xl leading-[0.94] font-bold tracking-tight text-neutral-950 uppercase sm:text-5xl lg:text-6xl">
                    Elite Craftsmanship
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-neutral-600 sm:text-base">
                    Every watch is pressure-checked, photographed, and sealed by our horology team
                    before dispatch across Pakistan.
                  </p>
                  <Link
                    to="/about"
                    className="mt-7 inline-flex items-center gap-2 rounded-full bg-neutral-950 px-6 py-3 text-xs font-bold tracking-[0.16em] text-white uppercase transition hover:bg-neutral-800"
                  >
                    Our Heritage <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </ScrollReveal>

              {/* Animated metric proof cells */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                <ScrollReveal
                  variant="fadeUp"
                  delay={0.05}
                  className="flex flex-col justify-between border border-white/12 bg-white/[0.02] p-6 backdrop-blur-sm"
                >
                  <span className="font-mono text-[10px] tracking-[0.22em] text-emerald-300 uppercase">
                    + Inspection Protocol
                  </span>
                  <div className="mt-6">
                    <p className="font-display text-5xl font-bold text-white">
                      <CountUpMetric to={100} suffix="%" />
                    </p>
                    <p className="mt-1 text-sm text-mist">
                      {settings.warrantySummary || "1-year movement warranty & quality check"}
                    </p>
                  </div>
                </ScrollReveal>

                <ScrollReveal
                  variant="fadeUp"
                  delay={0.12}
                  className="flex flex-col justify-between border border-white/12 bg-white/[0.02] p-6 backdrop-blur-sm"
                >
                  <span className="font-mono text-[10px] tracking-[0.22em] text-orange-400 uppercase">
                    + Return Assurance
                  </span>
                  <div className="mt-6">
                    <p className="font-display text-5xl font-bold text-white">
                      <CountUpMetric to={7} suffix="-DAY" />
                    </p>
                    <p className="mt-1 text-sm text-mist">
                      {settings.returnPolicySummary || "Hassle-free returns on unworn timepieces"}
                    </p>
                  </div>
                </ScrollReveal>

                <ScrollReveal
                  variant="fadeUp"
                  delay={0.18}
                  className="flex flex-col justify-between border border-white/12 bg-white/[0.02] p-6 backdrop-blur-sm sm:col-span-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] tracking-[0.22em] text-blue-400 uppercase">
                      + Nationwide Logistics
                    </span>
                    <ShieldCheck className="h-4 w-4 text-emerald-300" />
                  </div>
                  <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
                    <p className="font-display text-3xl font-bold text-white uppercase sm:text-4xl">
                      Cash On Delivery Across Pakistan
                    </p>
                    <p className="text-sm text-mist">
                      {settings.shippingPolicySummary || "Tracked courier dispatch nationwide"}
                    </p>
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </div>
        </section>

        {/* 04 LIGHT-SURFACE CONTRAST BAND (Avera light variant homage) */}
        {categories.length > 0 && (
          <section className="arch-grid-light border-b border-neutral-900/10 bg-[#f4f4f4] py-16 text-neutral-950 sm:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <ScrollReveal variant="fadeUp" className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-900/15 pb-6">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.24em] text-neutral-500 uppercase">
                    04 / Categories
                  </p>
                  <h2 className="mt-2 font-display text-4xl font-bold tracking-tight text-neutral-950 uppercase sm:text-5xl lg:text-6xl">
                    Browse By Style
                  </h2>
                </div>
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-neutral-950 px-5 py-2.5 font-mono text-xs font-semibold tracking-wider text-white uppercase transition hover:bg-neutral-800"
                >
                  All Watches <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </ScrollReveal>

              <ul className="divide-y divide-neutral-900/12">
                {categories.map((cat, idx) => (
                  <li key={cat._id}>
                    <ScrollReveal variant="fadeUp" delay={Math.min(idx * 0.05, 0.25)}>
                      <Link
                        to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                        className="group flex items-center justify-between gap-6 px-2 py-6 transition hover:bg-neutral-950 hover:px-5 hover:text-white sm:py-7"
                      >
                        <div className="flex items-baseline gap-4 sm:gap-6">
                          <span className="font-mono text-xs text-neutral-400 group-hover:text-emerald-300">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-display text-3xl font-semibold tracking-tight uppercase transition duration-300 group-hover:translate-x-2 sm:text-4xl">
                            {cat.name}
                          </span>
                        </div>
                        {cat.description && (
                          <span className="hidden max-w-sm flex-1 text-sm text-neutral-600 group-hover:text-neutral-300 md:line-clamp-1">
                            {cat.description}
                          </span>
                        )}
                        <ArrowUpRight className="h-5 w-5 shrink-0 text-neutral-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-300" />
                      </Link>
                    </ScrollReveal>
                  </li>
                ))}
              </ul>

              <CrosshairDivider
                leftLabel={`${String(categories.length).padStart(2, "0")} STYLES`}
                rightLabel="CURATED COLLECTION"
                light
                className="mt-8 px-0!"
              />
            </div>
          </section>
        )}

        {/* 05 FEATURED */}
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <SectionHead
            index="05 / Curated Selection"
            title="Featured Timepieces"
            to="/shop?featured=true"
            linkLabel="See all featured"
          />
          <div className="mt-8">
            {loading ? (
              <ProductGridSkeleton count={4} />
            ) : featured.length === 0 ? (
              <Empty>
                Nothing is featured right now.{" "}
                <Link to="/shop" className="text-ivory underline underline-offset-4">
                  Browse the full catalog
                </Link>
                .
              </Empty>
            ) : (
              <Grid items={featured} />
            )}
          </div>
        </section>

        {/* 06 NEW ARRIVALS */}
        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
          <SectionHead
            index="06 / Latest Releases"
            title="New Arrivals"
            to="/shop?sort=newest"
            linkLabel="See newest"
          />
          <div className="mt-8">
            {loading ? (
              <ProductGridSkeleton count={4} />
            ) : newest.length > 0 ? (
              <Grid items={newest} />
            ) : (
              <Empty>No new watches this week. Check the full catalog for what is in stock.</Empty>
            )}
          </div>
        </section>

        {/* BEST SELLERS */}
        {bestSellers.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
            <SectionHead
              index="07 / Collector Favorites"
              title="Best Sellers"
              to="/shop?sort=bestselling"
              linkLabel="See all"
            />
            <div className="mt-8">
              <Grid items={bestSellers} />
            </div>
          </section>
        )}

        {/* CONCIERGE CTA */}
        <section className="mx-auto max-w-7xl px-4 pt-20 pb-8 sm:px-6 sm:pt-24 lg:px-8">
          <ScrollReveal
            variant="fadeUp"
            className="grid items-end gap-8 border-t border-white/12 pt-12 lg:grid-cols-[1.4fr_1fr]"
          >
            <div>
              <p className="font-mono text-[11px] tracking-[0.22em] text-emerald-300 uppercase">
                Horology Concierge
              </p>
              <h2 className="mt-2 max-w-[18ch] font-display text-3xl leading-[0.95] font-semibold text-white uppercase sm:text-5xl">
                Unsure about the case size or strap?
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-mist sm:text-base">
                Message us on WhatsApp with your wrist measurement and we will suggest a case size
                and strap. We also confirm manual payments and send live photos of the exact watch
                before dispatch.
              </p>
            </div>
            <div className="lg:justify-self-end">
              <WhatsAppButton label="Chat on WhatsApp" className="rounded-full px-7 py-3.5" />
            </div>
          </ScrollReveal>
        </section>
      </PageTransition>
    </div>
  );
};
