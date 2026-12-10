import { useEffect, useId, useRef, useState } from "react";

/**
 * Liquid cursor reveal.
 * A dark, engraved watch dial sits on the hero. As the pointer moves, a gooey
 * trail of blobs "polishes" it into brass. Everything is one SVG, so it works
 * in every browser (no WebGL, no canvas filters).
 *
 * Usage: place inside a `relative` section. It listens on its parent, so the
 * hero text and buttons above it keep working normally.
 *   <section className="relative"><LiquidDial /> ...content with z-10... </section>
 */

const TRAIL = 10;
const lerp = (a, b, t) => a + (b - a) * t;
const polar = (cx, cy, r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

const Dial = ({ cx, cy, R, lit, fill }) => {
  const ink = lit ? "#1b1409" : "rgba(255,255,255,0.14)";
  const faint = lit ? "rgba(27,20,9,0.22)" : "rgba(255,255,255,0.06)";
  const ticks = Array.from({ length: 60 }, (_, i) => i);
  const hours = Array.from({ length: 12 }, (_, i) => i);
  const hand = (deg, len, w) => {
    const [x, y] = polar(cx, cy, len, deg);
    const [bx, by] = polar(cx, cy, R * 0.1, deg + 180);
    return <line x1={bx} y1={by} x2={x} y2={y} stroke={ink} strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <g>
      <circle cx={cx} cy={cy} r={R} fill={fill} stroke={ink} strokeWidth={lit ? 3 : 1.5} />
      {[0.94, 0.58, 0.5, 0.42, 0.34].map((k) => (
        <circle key={k} cx={cx} cy={cy} r={R * k} fill="none" stroke={faint} strokeWidth={1} />
      ))}
      {ticks.map((i) => {
        const big = i % 5 === 0;
        const [x1, y1] = polar(cx, cy, R * (big ? 0.82 : 0.87), i * 6);
        const [x2, y2] = polar(cx, cy, R * 0.92, i * 6);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={big ? 0 : 1.2} />;
      })}
      {hours.map((i) => {
        const [x1, y1] = polar(cx, cy, R * 0.7, i * 30);
        const [x2, y2] = polar(cx, cy, R * 0.84, i * 30);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={ink}
            strokeWidth={i % 3 === 0 ? R * 0.045 : R * 0.025}
            strokeLinecap="round"
          />
        );
      })}
      {hand(305, R * 0.46, R * 0.05)}
      {hand(60, R * 0.7, R * 0.034)}
      <circle cx={cx} cy={cy} r={R * 0.045} fill={ink} />
    </g>
  );
};

export const LiquidDial = ({ className = "" }) => {
  const uid = useId().replace(/:/g, "");
  const wrapRef = useRef(null);
  const blobs = useRef([]);
  const sizeRef = useRef({ w: 1200, h: 700 });
  const [size, setSize] = useState({ w: 1200, h: 700 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.max(1, entry.contentRect.width);
      const h = Math.max(1, entry.contentRect.height);
      sizeRef.current = { w, h };
      setSize({ w, h });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const host = wrapRef.current?.parentElement;
    if (!host) return undefined;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pts = Array.from({ length: TRAIL }, () => ({ x: -999, y: -999 }));
    const target = { x: -999, y: -999 };
    let lastMove = -Infinity;
    let speed = 0;
    let prev = { x: 0, y: 0 };
    let raf;

    const onMove = (e) => {
      const rect = host.getBoundingClientRect();
      target.x = e.clientX - rect.left;
      target.y = e.clientY - rect.top;
      lastMove = performance.now();
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerdown", onMove);

    const draw = (now) => {
      const { w, h } = sizeRef.current;
      const wide = w >= 1024;
      let tx = target.x;
      let ty = target.y;

      if (now - lastMove > 2200) {
        // Idle: drift slowly over the dial so the effect is discoverable.
        const t = now / 1000;
        const dx = wide ? w * 0.72 : w * 0.5;
        const dy = wide ? h * 0.5 : h * 0.72;
        tx = dx + Math.cos(t * 0.55) * w * 0.1;
        ty = dy + Math.sin(t * 0.8) * h * 0.14;
      }

      speed = lerp(speed, Math.min(Math.hypot(tx - prev.x, ty - prev.y), 40), 0.12);
      prev = { x: tx, y: ty };
      const base = 46 + speed * 1.1;

      pts.forEach((p, i) => {
        const lead = i === 0 ? { x: tx, y: ty } : pts[i - 1];
        if (p.x < -900) {
          p.x = lead.x;
          p.y = lead.y;
        }
        const ease = Math.max(0.07, 0.3 - i * 0.022);
        p.x = lerp(p.x, lead.x, ease);
        p.y = lerp(p.y, lead.y, ease);
        const node = blobs.current[i];
        if (node) {
          node.setAttribute("cx", p.x);
          node.setAttribute("cy", p.y);
          node.setAttribute("r", Math.max(8, base * (1 - (i / TRAIL) * 0.8)));
        }
      });
      raf = requestAnimationFrame(draw);
    };

    if (reduce) {
      // Static, no animation: one soft blob over the dial.
      const { w, h } = sizeRef.current;
      const node = blobs.current[0];
      if (node) {
        node.setAttribute("cx", w >= 1024 ? w * 0.72 : w * 0.5);
        node.setAttribute("cy", w >= 1024 ? h * 0.5 : h * 0.72);
        node.setAttribute("r", Math.min(w, h) * 0.2);
      }
    } else {
      raf = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onMove);
    };
  }, []);

  const { w, h } = size;
  const wide = w >= 1024;
  const cx = wide ? w * 0.72 : w * 0.5;
  const cy = wide ? h * 0.5 : h * 0.72;
  const R = wide ? Math.min(h * 0.4, w * 0.27) : Math.min(w * 0.42, h * 0.26);

  return (
    <div ref={wrapRef} className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block">
        <defs>
          <filter id={`goo-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="b" />
            <feColorMatrix
              in="b"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
            />
          </filter>
          <mask id={`mask-${uid}`} maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}>
            <g filter={`url(#goo-${uid})`}>
              {Array.from({ length: TRAIL }, (_, i) => (
                <circle
                  key={i}
                  ref={(n) => {
                    blobs.current[i] = n;
                  }}
                  cx="-999"
                  cy="-999"
                  r="0"
                  fill="#fff"
                />
              ))}
            </g>
          </mask>
          <radialGradient id={`brass-${uid}`} cx="35%" cy="30%" r="85%">
            <stop offset="0%" stopColor="#f3dfa6" />
            <stop offset="55%" stopColor="#c9a05a" />
            <stop offset="100%" stopColor="#8a6428" />
          </radialGradient>
        </defs>

        <Dial cx={cx} cy={cy} R={R} lit={false} fill="#0e1512" />
        <g mask={`url(#mask-${uid})`}>
          <Dial cx={cx} cy={cy} R={R} lit fill={`url(#brass-${uid})`} />
        </g>
      </svg>
    </div>
  );
};
