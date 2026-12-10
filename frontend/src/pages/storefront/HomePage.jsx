import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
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
      className={`text-sm text-mist underline decoration-white/20 underline-offset-4 transition hover:text-gold-light hover:decoration-gold-light ${focusRing}`}
    >
      {linkLabel}
    </Link>
  </div>
);

const Grid = ({ items }) => (
  <div className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
    {items.map((product, i) => (
      <ProductCard key={product._id} product={product} index={i} />
    ))}
  </div>
);

const Empty = ({ children }) => (
  <p className="py-10 text-base text-mist">{children}</p>
);

const MINUTE_TICKS = Array.from({ length: 60 }, (_, i) => i * 6);
const HOUR_NUMERALS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

/**
 * Interactive CSS 3D Mechanical Watch Showcase.
 * Tilts in 3D space with pointer movement and renders real-time sweeping hands
 * stacked across multiple Z-planes.
 */
const Watch3DShowcase = ({ pointerNorm }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let frameId;
    const tick = () => {
      setNow(new Date());
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const ms = now.getMilliseconds();
  const seconds = now.getSeconds() + ms / 1000;
  const minutes = now.getMinutes() + seconds / 60;
  const hours = (now.getHours() % 12) + minutes / 60;

  const secondDeg = seconds * 6;
  const minuteDeg = minutes * 6;
  const hourDeg = hours * 30;

  // Smooth 3D tilt (max ~16deg) + subtle base angle so depth is visible even when idle
  const tiltX = -pointerNorm.y * 16 + 7;
  const tiltY = pointerNorm.x * 18 - 8;

  const timeString = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 flex w-full items-center justify-center overflow-hidden lg:w-[56%]"
      style={{ perspective: "1200px" }}
    >
      {/* Ambient gold halo behind the 3D case */}
      <div
        className="absolute h-[min(76vw,430px)] w-[min(76vw,430px)] rounded-full blur-3xl transition-transform duration-300"
        style={{
          background:
            "radial-gradient(circle, rgba(212,175,55,0.22) 0%, rgba(212,175,55,0.05) 55%, transparent 75%)",
          transform: `translate3d(${pointerNorm.x * 18}px, ${pointerNorm.y * 18}px, 0)`,
        }}
      />

      {/* 3D Watch Assembly */}
      <div
        className="relative flex aspect-square w-[min(74vw,410px)] items-center justify-center transition-transform duration-150 ease-out"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
        }}
      >
        {/* Bottom case shadow / depth */}
        <div
          className="absolute inset-1 rounded-full bg-black/70 blur-xl"
          style={{ transform: "translateZ(-28px)" }}
        />

        {/* Lower caseback / bezel wall */}
        <div
          className="absolute inset-0 rounded-full border border-amber-300/35 bg-gradient-to-br from-[#2a2417] via-[#12100c] to-[#080809] shadow-[0_25px_60px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(245,224,150,0.35)]"
          style={{ transform: "translateZ(-10px)" }}
        />

        {/* Knurled Winding Crown on 3 o'clock edge */}
        <div
          className="absolute top-1/2 -right-[18px] h-11 w-5 -translate-y-1/2 rounded-r-md border border-amber-200/45 bg-gradient-to-b from-amber-200/50 via-amber-500/30 to-amber-900/60 shadow-[4px_4px_14px_rgba(0,0,0,0.75)]"
          style={{
            transform: "translateZ(4px)",
            backgroundImage:
              "repeating-linear-gradient(to bottom, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1px, transparent 1px, transparent 3px)",
          }}
        />

        {/* Raised Metallic Bezel Ring */}
        <div
          className="absolute inset-[10px] rounded-full border-2 border-amber-300/45 bg-gradient-to-tr from-[#0b0b0c] via-[#17140e] to-[#262014] shadow-[inset_0_0_24px_rgba(0,0,0,0.9),0_0_20px_rgba(212,175,55,0.12)]"
          style={{ transform: "translateZ(6px)" }}
        />

        {/* Sunburst Dial Face */}
        <div
          className="relative flex h-[calc(100%-34px)] w-[calc(100%-34px)] items-center justify-center rounded-full border border-white/10"
          style={{
            transform: "translateZ(12px)",
            background:
              "radial-gradient(circle at 35% 30%, rgba(212,175,55,0.12) 0%, rgba(16,15,13,0.96) 58%, rgba(8,8,9,0.99) 100%)",
          }}
        >
          {/* 60 Minute Track */}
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
                  stroke={isHour ? "rgba(212, 175, 55, 0.8)" : "rgba(255, 255, 255, 0.18)"}
                  strokeWidth={isHour ? "1.6" : "0.8"}
                  strokeLinecap="round"
                  transform={`rotate(${deg} 100 100)`}
                />
              );
            })}
            <circle
              cx="100"
              cy="100"
              r="73"
              fill="none"
              stroke="rgba(212, 175, 55, 0.14)"
              strokeWidth="0.7"
            />
          </svg>

          {/* Floating Hour Indices at Z = 18px */}
          <div
            className="absolute inset-0"
            style={{ transform: "translateZ(18px)" }}
          >
            {HOUR_NUMERALS.map((num, i) => {
              const angle = i * 30;
              const rad = ((angle - 90) * Math.PI) / 180;
              const radiusPct = 36.5;
              const leftPct = 50 + radiusPct * Math.cos(rad);
              const topPct = 50 + radiusPct * Math.sin(rad);

              return (
                <span
                  key={num}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`-translate-x-1/2 -translate-y-1/2 font-serif select-none ${
                    num % 3 === 0
                      ? "text-sm font-semibold text-amber-200/95"
                      : "text-xs text-ivory/75"
                  } absolute`}
                >
                  {num}
                </span>
              );
            })}
          </div>

          {/* Subtle digital readout at 6 o'clock */}
          <span
            style={{ transform: "translateZ(15px)" }}
            className="absolute bottom-[23%] font-mono text-[10px] tracking-[0.2em] text-mist/75 uppercase"
          >
            {timeString}
          </span>

          {/* Hour Hand (Z = 22px) */}
          <div
            className="absolute inset-0"
            style={{
              transform: `translateZ(22px) rotate(${hourDeg}deg)`,
            }}
          >
            <div className="mx-auto mt-[25%] h-[25%] w-[3.5px] rounded-full bg-gradient-to-t from-amber-200/80 to-ivory shadow-[0_4px_8px_rgba(0,0,0,0.65)]" />
          </div>

          {/* Minute Hand (Z = 28px) */}
          <div
            className="absolute inset-0"
            style={{
              transform: `translateZ(28px) rotate(${minuteDeg}deg)`,
            }}
          >
            <div className="mx-auto mt-[15%] h-[35%] w-[2.2px] rounded-full bg-gradient-to-t from-amber-100/85 to-ivory shadow-[0_6px_12px_rgba(0,0,0,0.75)]" />
          </div>

          {/* Sweeping Second Hand (Z = 34px) */}
          <div
            className="absolute inset-0"
            style={{
              transform: `translateZ(34px) rotate(${secondDeg}deg)`,
            }}
          >
            <div className="mx-auto mt-[11%] h-[45%] w-[1.2px] rounded-full bg-gold shadow-[0_2px_6px_rgba(212,175,55,0.6)]" />
            <div className="mx-auto -mt-1 h-2.5 w-2.5 rounded-full bg-gold shadow-[0_2px_6px_rgba(0,0,0,0.7)]" />
          </div>

          {/* Center Pinion Cap (Z = 38px) */}
          <div
            className="relative h-3.5 w-3.5 rounded-full border border-amber-950 bg-gradient-to-br from-amber-200 to-amber-500 shadow-[0_3px_8px_rgba(0,0,0,0.85)]"
            style={{ transform: "translateZ(38px)" }}
          />
        </div>

        {/* Specular Sapphire Crystal Glare (Z = 44px) */}
        <div
          className="pointer-events-none absolute inset-[12px] rounded-full opacity-55"
          style={{
            transform: `translateZ(44px) translate3d(${-pointerNorm.x * 10}px, ${-pointerNorm.y * 10}px, 0)`,
            background:
              "linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 36%, transparent 60%)",
          }}
        />
      </div>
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
  const { settings, categories } = useSettings();
  const [featured, setFeatured] = useState([]);
  const [newest, setNewest] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [loading, setLoading] = useState(true);

  const pageRef = useRef(null);
  const [cursorPos, setCursorPos] = useState({ x: -999, y: -999 });
  const [cursorActive, setCursorActive] = useState(false);
  const [pointerNorm, setPointerNorm] = useState({ x: 0, y: 0 });

  const handlePointerMove = useCallback((e) => {
    if (e.pointerType && e.pointerType !== "mouse") return;
    const rect = pageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setCursorPos({ x, y });
    setCursorActive(true);

    // Normalized [-1, 1] coordinates for smooth 3D watch tilt
    const nx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
    setPointerNorm({ x: nx, y: ny });
  }, []);

  const handlePointerLeave = useCallback(() => {
    setCursorActive(false);
    setPointerNorm({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    let active = true;
    const loadHome = async () => {
      try {
        const [featRes, newRes, bestRes] = await Promise.all([
          api.getPublicProducts({ featured: "true", limit: 4 }),
          api.getPublicProducts({ sort: "newest", limit: 4 }),
          api.getPublicProducts({ sort: "bestselling", limit: 4 }),
        ]);
        if (!active) return;
        setFeatured(featRes.data || []);
        setNewest(newRes.data || []);
        setBestSellers((bestRes.data || []).filter((p) => (p.salesCount || 0) > 0));
      } catch {
        // Empty states below cover failures.
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHome();
    return () => {
      active = false;
    };
  }, []);

  const facts = [
    { title: "Cash on delivery", text: settings.shippingPolicySummary },
    { title: "Movement warranty", text: settings.warrantySummary },
    { title: "7-day returns", text: settings.returnPolicySummary },
  ];

  return (
    <div
      ref={pageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative overflow-x-clip"
    >
      {/* Subtle gold spotlight reveal across the page */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-300 motion-reduce:hidden"
        style={{
          opacity: cursorActive ? 1 : 0,
          background: `radial-gradient(520px circle at ${
            pageRef.current
              ? pageRef.current.getBoundingClientRect().left + cursorPos.x
              : cursorPos.x
          }px ${
            pageRef.current
              ? pageRef.current.getBoundingClientRect().top + cursorPos.y
              : cursorPos.y
          }px, rgba(212, 175, 55, 0.09), rgba(245, 224, 150, 0.03) 38%, transparent 70%)`,
        }}
      />

      <PageTransition className="relative z-10">
        {/* Hero: interactive 3D timepiece that tilts with cursor movement */}
        <section className="relative isolate min-h-[calc(100svh-4rem)] overflow-hidden border-b border-white/10">
          <Watch3DShowcase pointerNorm={pointerNorm} />

          <motion.div
            variants={heroParent}
            initial="hidden"
            animate="show"
            className="pointer-events-none relative z-10 mx-auto flex min-h-[inherit] max-w-7xl flex-col justify-start px-4 pt-16 sm:px-6 sm:pt-24 lg:justify-center lg:px-8 lg:pt-0"
          >
            <motion.h1
              variants={heroChild}
              className="max-w-[12ch] font-serif text-5xl leading-[1.02] font-medium tracking-tight text-ivory sm:text-7xl lg:text-8xl"
            >
              Watches worth wearing every day.
            </motion.h1>

            <motion.p
              variants={heroChild}
              className="mt-6 max-w-md text-lg leading-relaxed text-mist"
            >
              Dress watches, chronographs and automatics from {settings.storeName}. Every piece is
              inspected before dispatch, delivered across Pakistan, and paid for when it arrives.
            </motion.p>

            <motion.div
              variants={heroChild}
              className="pointer-events-auto mt-9 flex flex-wrap items-center gap-x-7 gap-y-4"
            >
              <Link
                to="/shop"
                className={`rounded-full bg-gold px-7 py-3.5 text-sm font-semibold text-obsidian transition hover:bg-gold-light ${focusRing}`}
              >
                Shop all watches
              </Link>
              <Link
                to="/shop?featured=true"
                className={`text-sm font-medium text-ivory underline decoration-white/30 underline-offset-[6px] transition hover:decoration-gold-light ${focusRing}`}
              >
                See featured
              </Link>
            </motion.div>
          </motion.div>
        </section>

        {/* Plain facts, set as a ruled row instead of cards */}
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

        {/* Categories as an index list */}
        {categories.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
            <SectionHead title="Browse by style" to="/shop" linkLabel="All watches" />
            <ul>
              {categories.map((cat) => (
                <li key={cat._id} className="border-b border-white/10">
                  <Link
                    to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                    className={`group flex items-center justify-between gap-6 py-6 transition hover:bg-white/[0.03] sm:px-3 ${focusRing}`}
                  >
                    <span className="font-serif text-2xl text-ivory transition duration-300 group-hover:translate-x-2 group-hover:text-gold-light sm:text-3xl">
                      {cat.name}
                    </span>
                    {cat.description && (
                      <span className="hidden max-w-sm flex-1 text-sm text-mist md:line-clamp-1">
                        {cat.description}
                      </span>
                    )}
                    <ArrowUpRight className="h-5 w-5 shrink-0 text-mist transition group-hover:text-gold-light" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
          <SectionHead title="Featured" to="/shop?featured=true" linkLabel="See all featured" />
          <div className="mt-8">
            {loading ? (
              <ProductGridSkeleton count={4} />
            ) : featured.length === 0 ? (
              <Empty>
                Nothing is featured right now.{" "}
                <Link to="/shop" className="text-gold-light underline underline-offset-4">
                  Browse the full catalog
                </Link>
                .
              </Empty>
            ) : (
              <Grid items={featured} />
            )}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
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
          <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
            <SectionHead title="Best sellers" to="/shop?sort=bestselling" linkLabel="See all" />
            <div className="mt-8">
              <Grid items={bestSellers} />
            </div>
          </section>
        )}

        {/* WhatsApp: a plain split, no gradient panel */}
        <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <div className="grid items-end gap-8 border-t border-white/10 pt-12 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 className="max-w-[18ch] font-serif text-4xl leading-tight font-medium text-ivory sm:text-5xl">
                Unsure about the size or strap?
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-mist">
                Message us on WhatsApp with your wrist measurement and we will suggest a case size
                and strap. We also confirm manual payments and send photos of the exact watch before
                it ships.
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