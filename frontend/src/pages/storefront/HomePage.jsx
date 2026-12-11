import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ProductCard } from "../../components/products/ProductCard.jsx";
import { PageTransition } from "../../components/ui/PageTransition.jsx";
import { ProductGridSkeleton } from "../../components/ui/Skeletons.jsx";
import { WhatsAppButton } from "../../components/ui/WhatsAppButton.jsx";
import { useSettings } from "../../hooks/useSettings.js";
import { api } from "../../services/api.js";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-light";

const SectionHead = ({ title, to, linkLabel }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-4">
    <h2 className="font-serif text-3xl font-medium text-ivory sm:text-4xl">{title}</h2>
    <Link
      to={to}
      className={`shrink-0 text-sm text-mist underline decoration-white/20 underline-offset-4 transition hover:text-ivory hover:decoration-white ${focusRing}`}
    >
      {linkLabel}
    </Link>
  </div>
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
 * 3D watch. Tilts toward the mouse, and can be dragged sideways to spin a full
 * 360° to the engraved caseback. It coasts after release and settles back on
 * the dial. All animation writes straight to the DOM, so React never
 * re-renders per frame.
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
          // Settle on the nearest full turn so the dial faces forward again.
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
      {/* Soft halo */}
      <div
        className="pointer-events-none absolute h-[min(86vw,480px)] w-[min(86vw,480px)] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.02) 55%, transparent 75%)",
        }}
      />

      {/* Grab area: horizontal drags spin, vertical swipes still scroll on phones */}
      <div
        ref={stage}
        className="relative cursor-grab select-none"
        style={{ perspective: "1200px", touchAction: "pan-y" }}
      >
        <div
          ref={body}
          className="relative flex aspect-square w-[min(78vw,420px)] items-center justify-center"
          style={{ transformStyle: "preserve-3d", transform: "rotateX(7deg) rotateY(-8deg)" }}
        >
          <div className="absolute inset-1 rounded-full bg-black/80 blur-xl" style={{ transform: "translateZ(-28px)" }} />

          {/* Case wall */}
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

          {/* FRONT: bezel, dial, hands, crystal */}
          <div ref={front} className="absolute inset-0 flex items-center justify-center" style={{ transformStyle: "preserve-3d" }}>
            <div
              className="absolute inset-[10px] rounded-full border-2 border-white/35 bg-gradient-to-tr from-[#0a0a0a] via-[#161616] to-[#2a2a2a] shadow-[inset_0_0_24px_rgba(0,0,0,0.9),0_0_20px_rgba(255,255,255,0.06)]"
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
                      className={`absolute -translate-x-1/2 -translate-y-1/2 font-serif ${
                        num % 3 === 0 ? "text-sm font-semibold text-white sm:text-base" : "text-xs text-ivory/60"
                      }`}
                    >
                      {num}
                    </span>
                  );
                })}
              </div>

              {label && (
                <span
                  className="absolute top-[27%] font-serif text-sm font-semibold tracking-wide text-ivory/90 sm:text-base"
                  style={{ transform: "translateZ(15px)" }}
                >
                  {label}
                </span>
              )}

              <span
                ref={readout}
                className="absolute bottom-[23%] font-mono text-[10px] tracking-[0.2em] text-mist/80 tabular-nums"
                style={{ transform: "translateZ(15px)" }}
              />

              <div ref={hourHand} className="absolute inset-0">
                <div className="mx-auto mt-[25%] h-[25%] w-[3.5px] rounded-full bg-gradient-to-t from-neutral-300 to-white shadow-[0_4px_8px_rgba(0,0,0,0.65)]" />
              </div>
              <div ref={minuteHand} className="absolute inset-0">
                <div className="mx-auto mt-[15%] h-[35%] w-[2.2px] rounded-full bg-gradient-to-t from-neutral-300 to-white shadow-[0_6px_12px_rgba(0,0,0,0.75)]" />
              </div>
              <div ref={secondHand} className="absolute inset-0">
                <div className="mx-auto mt-[11%] h-[45%] w-[1.2px] rounded-full bg-white/90 shadow-[0_2px_6px_rgba(255,255,255,0.35)]" />
                <div className="mx-auto -mt-1 h-2.5 w-2.5 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.7)]" />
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

          {/* BACK: engraved caseback with a window onto the beating balance wheel */}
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
            <span className="absolute top-[15%] font-serif text-base font-semibold tracking-[0.2em] text-ivory/80">
              {label || "Anmol Watches"}
            </span>
            <div className="relative flex h-[42%] w-[42%] items-center justify-center rounded-full border-2 border-white/30 bg-black/70 shadow-[inset_0_0_20px_rgba(0,0,0,0.9)]">
              <svg ref={balance} viewBox="0 0 100 100" className="h-[72%] w-[72%]">
                <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="5" />
                {[0, 45, 90, 135].map((a) => (
                  <line key={a} x1="50" y1="12" x2="50" y2="88" stroke="rgba(255,255,255,0.55)" strokeWidth="3" transform={`rotate(${a} 50 50)`} />
                ))}
                <circle cx="50" cy="50" r="6" fill="#fff" />
              </svg>
            </div>
            <span className="absolute bottom-[15%] text-[10px] tracking-[0.18em] text-mist">
              Inspected before dispatch
            </span>
          </div>
        </div>
      </div>

      <p ref={hint} className="mt-5 text-xs text-mist/70 transition-opacity duration-700">
        Drag to turn it over
      </p>
    </div>
  );
};

// One orchestrated entrance for the hero; nothing else on the page animates on load.
const heroParent = { hidden: {}, show: { transition: { staggerChildren: 0.11 } } };
const heroChild = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] } },
};

export const HomePage = () => {
  const { settings, categories = [] } = useSettings();
  const [featured, setFeatured] = useState([]);
  const [newest, setNewest] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const spotlight = useRef(null);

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
      // allSettled: one failing request no longer blanks the other sections.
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

  const facts = [
    { title: "Cash on delivery", text: settings.shippingPolicySummary },
    { title: "Movement warranty", text: settings.warrantySummary },
    { title: "7-day returns", text: settings.returnPolicySummary },
  ].filter((f) => f.text);

  return (
    <div className="relative overflow-x-clip">
      <div
        ref={spotlight}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-0 transition-opacity duration-300 motion-reduce:hidden"
        style={{
          background:
            "radial-gradient(520px circle at var(--sx, -999px) var(--sy, -999px), rgba(255,255,255,0.05), rgba(255,255,255,0.015) 38%, transparent 70%)",
        }}
      />

      <PageTransition className="relative z-10">
        {/* Hero: text first on phones, side by side on desktop */}
        <section className="relative isolate overflow-hidden border-b border-white/10">
          <div className="mx-auto grid max-w-7xl items-center gap-4 px-4 pt-12 pb-14 sm:px-6 sm:pt-20 lg:min-h-[calc(100svh-6.5rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8 lg:py-12">
            <motion.div variants={heroParent} initial="hidden" animate="show">
              <motion.h1
                variants={heroChild}
                className="max-w-[12ch] font-serif text-5xl leading-[1.02] font-medium tracking-tight text-ivory sm:text-7xl lg:text-8xl"
              >
                Watches worth wearing every day.
              </motion.h1>

              <motion.p variants={heroChild} className="mt-6 max-w-md text-base leading-relaxed text-mist sm:text-lg">
                Dress watches, chronographs and automatics from {settings.storeName || "Anmol Watches"}. Every
                piece is inspected before dispatch, delivered across Pakistan, and paid for when it arrives.
              </motion.p>

              <motion.div variants={heroChild} className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
                <Link
                  to="/shop"
                  className={`rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-gold-light ${focusRing}`}
                >
                  Shop all watches
                </Link>
                <Link
                  to="/shop?featured=true"
                  className={`text-sm font-medium text-ivory underline decoration-white/30 underline-offset-[6px] transition hover:decoration-white ${focusRing}`}
                >
                  See featured
                </Link>
              </motion.div>
            </motion.div>

            <Watch3D label={settings.storeName} />
          </div>
        </section>

        {facts.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <dl className="grid grid-cols-1 divide-y divide-white/10 border-b border-white/10 md:grid-cols-3 md:divide-x md:divide-y-0">
              {facts.map((f) => (
                <div key={f.title} className="py-7 md:px-8 md:first:pl-0 md:last:pr-0">
                  <dt className="font-serif text-xl text-ivory">{f.title}</dt>
                  <dd className="mt-2 max-w-xs text-sm leading-relaxed text-mist">{f.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {categories.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
            <SectionHead title="Browse by style" to="/shop" linkLabel="All watches" />
            <ul>
              {categories.map((cat) => (
                <li key={cat._id} className="border-b border-white/10">
                  <Link
                    to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                    className={`group flex items-center justify-between gap-6 py-5 transition hover:bg-white/[0.03] sm:px-3 sm:py-6 ${focusRing}`}
                  >
                    <span className="font-serif text-2xl text-ivory transition duration-300 group-hover:translate-x-2 sm:text-3xl">
                      {cat.name}
                    </span>
                    {cat.description && (
                      <span className="hidden max-w-sm flex-1 text-sm text-mist md:line-clamp-1">{cat.description}</span>
                    )}
                    <ArrowUpRight className="h-5 w-5 shrink-0 text-mist transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
          <SectionHead title="Featured" to="/shop?featured=true" linkLabel="See all featured" />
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

        <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
          <SectionHead title="New arrivals" to="/shop?sort=newest" linkLabel="See newest" />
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

        {bestSellers.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 sm:pt-20 lg:px-8">
            <SectionHead title="Best sellers" to="/shop?sort=bestselling" linkLabel="See all" />
            <div className="mt-8">
              <Grid items={bestSellers} />
            </div>
          </section>
        )}

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-end gap-8 border-t border-white/10 pt-12 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="max-w-[18ch] font-serif text-4xl leading-tight font-medium text-ivory sm:text-5xl">
                Unsure about the size or strap?
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-mist">
                Message us on WhatsApp with your wrist measurement and we will suggest a case size and strap. We
                also confirm manual payments and send photos of the exact watch before it ships.
              </p>
            </div>
            <div className="lg:justify-self-end">
              <WhatsAppButton label="Chat on WhatsApp" className="px-7 py-3.5" />
            </div>
          </div>
        </section>
      </PageTransition>
    </div>
  );
};