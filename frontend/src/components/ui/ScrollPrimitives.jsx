import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1];

/**
 * Top hairline scroll progress bar with spring smoothing.
 */
export const ScrollProgressBar = () => {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  if (reduceMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed top-0 right-0 left-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-emerald-400 via-white to-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.65)]"
    />
  );
};

const REVEAL_VARIANTS = {
  fadeUp: { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0 } },
  slideLeft: { hidden: { opacity: 0, x: -32 }, show: { opacity: 1, x: 0 } },
  slideRight: { hidden: { opacity: 0, x: 32 }, show: { opacity: 1, x: 0 } },
  scale: { hidden: { opacity: 0, scale: 0.94 }, show: { opacity: 1, scale: 1 } },
  clipReveal: {
    hidden: { opacity: 0, clipPath: "inset(0 0 18% 0)", y: 20 },
    show: { opacity: 1, clipPath: "inset(0 0 0% 0)", y: 0 },
  },
};

/**
 * Viewport-triggered scroll reveal wrapper that respects reduced motion.
 */
export const ScrollReveal = ({
  children,
  variant = "fadeUp",
  delay = 0,
  duration = 0.65,
  amount = 0.14,
  className = "",
}) => {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  const chosen = REVEAL_VARIANTS[variant] || REVEAL_VARIANTS.fadeUp;

  return (
    <motion.div
      initial={chosen.hidden}
      whileInView={chosen.show}
      viewport={{ once: true, amount }}
      transition={{ duration, delay, ease: EASE_OUT_EXPO }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Scroll-linked vertical/scale parallax container.
 */
export const ParallaxLayer = ({
  children,
  offsetY = [-24, 24],
  scaleRange = null,
  className = "",
}) => {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], offsetY);
  const scale = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    scaleRange || [1, 1, 1]
  );

  if (reduceMotion) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div ref={ref} style={{ y, scale }} className={className}>
      {children}
    </motion.div>
  );
};

/**
 * Avera-style architectural seam divider with "+" crosshairs and technical labels.
 */
export const CrosshairDivider = ({
  leftLabel = "01 PERFORMANCE",
  rightLabel = "02 PRECISION",
  light = false,
  className = "",
}) => {
  const line = light ? "bg-neutral-900/15" : "bg-white/15";
  const text = light ? "text-neutral-600" : "text-mist/80";
  const cross = light ? "text-neutral-900/45" : "text-white/45";

  return (
    <div className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>
      <div className="flex items-end justify-between pb-2.5 font-mono text-[10px] tracking-[0.22em] uppercase">
        <span className={text}>{leftLabel}</span>
        <span className={text}>{rightLabel}</span>
      </div>
      <div className="relative flex items-center">
        <span aria-hidden="true" className={`pr-2 font-mono text-xs leading-none ${cross}`}>
          +
        </span>
        <div className={`h-px flex-1 ${line}`} />
        <span aria-hidden="true" className={`px-2 font-mono text-xs leading-none ${cross}`}>
          +
        </span>
        <div className={`hidden h-px flex-1 sm:block ${line}`} />
        <span aria-hidden="true" className={`hidden pl-2 font-mono text-xs leading-none sm:inline ${cross}`}>
          +
        </span>
      </div>
    </div>
  );
};

/**
 * Animated numeric metric that counts up smoothly when scrolled into view.
 */
export const CountUpMetric = ({ to, suffix = "", prefix = "", decimals = 0, duration = 1.4 }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView || reduceMotion) return undefined;
    const controls = animate(0, to, {
      duration,
      ease: EASE_OUT_EXPO,
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [inView, to, duration, reduceMotion]);

  const activeValue = reduceMotion ? to : display;
  const formatted =
    decimals > 0
      ? Number(activeValue).toFixed(decimals)
      : Math.round(Number(activeValue)).toLocaleString();

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

/**
 * Scroll-driven miniature watch indicator for editorial timelines.
 */
export const MiniWatch = ({ progress }) => {
  const minuteDeg = progress * 720;
  const hourDeg = progress * 60;

  return (
    <div
      aria-hidden="true"
      className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/70 bg-[#0a0a0a] shadow-[0_0_24px_rgba(255,255,255,0.18)]"
    >
      <span className="absolute -top-1.5 h-2 w-4 rounded-t-sm border-x border-t border-white/60 bg-[#141414]" />
      <span className="absolute -bottom-1.5 h-2 w-4 rounded-b-sm border-x border-b border-white/60 bg-[#141414]" />
      <span className="absolute -right-1.5 h-2.5 w-1 rounded-r-sm bg-white" />

      <svg viewBox="0 0 44 44" className="h-10 w-10">
        <circle cx="22" cy="22" r="19" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
        <circle cx="22" cy="22" r="15.5" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.75" />

        <line x1="22" y1="4.5" x2="22" y2="7.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="39.5" y1="22" x2="36.5" y2="22" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="22" y1="39.5" x2="22" y2="36.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="4.5" y1="22" x2="7.5" y2="22" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />

        <line
          x1="22"
          y1="22"
          x2="22"
          y2="13"
          stroke="#f5f2eb"
          strokeWidth="1.8"
          strokeLinecap="round"
          style={{ transform: `rotate(${hourDeg}deg)`, transformOrigin: "22px 22px" }}
        />
        <line
          x1="22"
          y1="22"
          x2="22"
          y2="8.5"
          stroke="#34d399"
          strokeWidth="1.3"
          strokeLinecap="round"
          style={{ transform: `rotate(${minuteDeg}deg)`, transformOrigin: "22px 22px" }}
        />
        <circle cx="22" cy="22" r="2" fill="#fff" />
      </svg>
    </div>
  );
};
