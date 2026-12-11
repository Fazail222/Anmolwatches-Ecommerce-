import { useEffect, useId, useRef, useState } from "react";

/**
 * Liquid cursor reveal + spinnable dial.
 * A dark, engraved dial sits on the hero. The pointer leaves a gooey trail that
 * polishes it to steel. Grab the dial and drag around it to spin it a full 360°;
 * let go and it keeps turning with momentum. The hands show the real time.
 *
 * Usage: place inside a `relative` section. Hero text and buttons above it
 * (z-10) keep working; only the dial itself is grabbable.
 *   <section className="relative"><LiquidDial label="Anmol" /> ...content... </section>
 */

const TRAIL = 10;
const FRICTION = 0.955;
const lerp = (a, b, t) => a + (b - a) * t;
const polar = (cx, cy, r, deg) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
const angleOf = (x, y, cx, cy) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

const Dial = ({ cx, cy, R, lit, fill, label }) => {
  const ink = lit ? "#0a0a0a" : "rgba(255,255,255,0.16)";
  const faint = lit ? "rgba(10,10,10,0.2)" : "rgba(255,255,255,0.06)";
  const sweep = lit ? "#0a0a0a" : "rgba(255,255,255,0.4)";

  // Hands are drawn pointing at 12 and rotated by the animation loop.
  const hand = (name, len, w, color = ink, tail = 0.1) => (
    <g data-hand={name}>
      <line
        x1={cx}
        y1={cy + R * tail}
        x2={cx}
        y2={cy - len}
        stroke={color}
        strokeWidth={w}
        strokeLinecap="round"
      />
    </g>
  );

  return (
    <g>
      {/* The face stays still so its light doesn't turn; everything printed on it spins */}
      <circle cx={cx} cy={cy} r={R} fill={fill} stroke={ink} strokeWidth={lit ? 3 : 1.5} />
      <g data-spin>
      {[0.94, 0.58, 0.5, 0.42, 0.34].map((k) => (
        <circle key={k} cx={cx} cy={cy} r={R * k} fill="none" stroke={faint} strokeWidth={1} />
      ))}
      {Array.from({ length: 60 }, (_, i) =>
        i % 5 === 0 ? null : (
          <line
            key={i}
            x1={polar(cx, cy, R * 0.87, i * 6)[0]}
            y1={polar(cx, cy, R * 0.87, i * 6)[1]}
            x2={polar(cx, cy, R * 0.92, i * 6)[0]}
            y2={polar(cx, cy, R * 0.92, i * 6)[1]}
            stroke={ink}
            strokeWidth={1.2}
          />
        ),
      )}
      {Array.from({ length: 12 }, (_, i) => {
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
      {label && (
        <text
          x={cx}
          y={cy - R * 0.24}
          textAnchor="middle"
          fill={ink}
          fontFamily="Cormorant Garamond, Georgia, serif"
          fontSize={R * 0.11}
          fontWeight="600"
          letterSpacing={R * 0.01}
        >
          {label}
        </text>
      )}
      <text
        data-hint
        x={cx}
        y={cy + R * 0.3}
        textAnchor="middle"
        fill={lit ? "rgba(10,10,10,0.55)" : "rgba(255,255,255,0.32)"}
        fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
        fontSize={Math.max(10, R * 0.055)}
        style={{ transition: "opacity 0.6s ease" }}
      >
        Drag to turn
      </text>
      {hand("h", R * 0.46, R * 0.05)}
      {hand("m", R * 0.7, R * 0.034)}
      {hand("s", R * 0.8, Math.max(1, R * 0.01), sweep, 0.18)}
      <circle cx={cx} cy={cy} r={R * 0.045} fill={ink} />
      </g>
    </g>
  );
};

export const LiquidDial = ({ className = "", label = "" }) => {
  const uid = useId().replace(/:/g, "");
  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const hitRef = useRef(null);
  const blobs = useRef([]);
  const sizeRef = useRef({ w: 1200, h: 700 });
  const geomRef = useRef({ cx: 0, cy: 0, R: 0 });
  const spin = useRef({ angle: 0, velocity: 0, dragging: false, last: 0, touched: false });
  const [size, setSize] = useState({ w: 1200, h: 700 });

  const { w, h } = size;
  const wide = w >= 1024;
  const cx = wide ? w * 0.72 : w * 0.5;
  const cy = wide ? h * 0.5 : h * 0.72;
  const R = wide ? Math.min(h * 0.4, w * 0.27) : Math.min(w * 0.42, h * 0.26);
  geomRef.current = { cx, cy, R };

  // Applies dial rotation and the live time to both the dark and polished dials.
  const paint = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const { cx: x, cy: y } = geomRef.current;
    const now = new Date();
    const s = now.getSeconds() + now.getMilliseconds() / 1000;
    const m = now.getMinutes() + s / 60;
    const hr = (now.getHours() % 12) + m / 60;
    const turns = { h: hr * 30, m: m * 6, s: s * 6 };

    svg.querySelectorAll("[data-spin]").forEach((g) => {
      g.setAttribute("transform", `rotate(${spin.current.angle} ${x} ${y})`);
    });
    svg.querySelectorAll("[data-hand]").forEach((g) => {
      g.setAttribute("transform", `rotate(${turns[g.dataset.hand]} ${x} ${y})`);
    });
  };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => {
      const nw = Math.max(1, entry.contentRect.width);
      const nh = Math.max(1, entry.contentRect.height);
      sizeRef.current = { w: nw, h: nh };
      setSize({ w: nw, h: nh });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-apply transforms after a resize re-render.
  useEffect(paint, [w, h]);

  // Drag to spin
  useEffect(() => {
    const hit = hitRef.current;
    const wrapEl = wrapRef.current;
    if (!hit || !wrapEl) return undefined;
    const st = spin.current;

    const local = (e) => {
      const r = wrapEl.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };

    const onDown = (e) => {
      const [x, y] = local(e);
      const g = geomRef.current;
      st.dragging = true;
      st.velocity = 0;
      st.last = angleOf(x, y, g.cx, g.cy);
      hit.setPointerCapture(e.pointerId);
      hit.style.cursor = "grabbing";
      if (!st.touched) {
        st.touched = true;
        svgRef.current?.querySelectorAll("[data-hint]").forEach((t) => {
          t.style.opacity = "0";
        });
      }
    };

    const onMove = (e) => {
      if (!st.dragging) return;
      const [x, y] = local(e);
      const g = geomRef.current;
      const a = angleOf(x, y, g.cx, g.cy);
      const delta = wrap180(a - st.last);
      st.last = a;
      st.angle += delta;
      st.velocity = lerp(st.velocity, delta, 0.5);
      paint();
    };

    const onUp = (e) => {
      if (!st.dragging) return;
      st.dragging = false;
      hit.style.cursor = "grab";
      if (hit.hasPointerCapture(e.pointerId)) hit.releasePointerCapture(e.pointerId);
    };

    hit.addEventListener("pointerdown", onDown);
    hit.addEventListener("pointermove", onMove);
    hit.addEventListener("pointerup", onUp);
    hit.addEventListener("pointercancel", onUp);
    return () => {
      hit.removeEventListener("pointerdown", onDown);
      hit.removeEventListener("pointermove", onMove);
      hit.removeEventListener("pointerup", onUp);
      hit.removeEventListener("pointercancel", onUp);
    };
  }, []);

  // Liquid trail, momentum and ticking hands
  useEffect(() => {
    const host = wrapRef.current?.parentElement;
    if (!host) return undefined;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pts = Array.from({ length: TRAIL }, () => ({ x: -999, y: -999 }));
    const target = { x: -999, y: -999 };
    const st = spin.current;
    let lastMove = -Infinity;
    let speed = 0;
    let prev = { x: 0, y: 0 };
    let raf;
    let timer;

    const onMove = (e) => {
      const rect = host.getBoundingClientRect();
      target.x = e.clientX - rect.left;
      target.y = e.clientY - rect.top;
      lastMove = performance.now();
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerdown", onMove);

    const draw = (now) => {
      const { cx: gx, cy: gy, R: gR } = geomRef.current;
      let tx = target.x;
      let ty = target.y;

      if (now - lastMove > 2200) {
        // Idle: drift over the dial so the effect is discoverable.
        const t = now / 1000;
        tx = gx + Math.cos(t * 0.55) * gR * 0.45;
        ty = gy + Math.sin(t * 0.8) * gR * 0.5;
      }

      // Momentum after release
      if (!st.dragging && st.velocity !== 0) {
        st.angle += st.velocity;
        st.velocity *= FRICTION;
        if (Math.abs(st.velocity) < 0.02) st.velocity = 0;
      }
      paint();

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
      // No ambient motion: one soft polished patch, hands tick once a second,
      // and dragging still turns the dial directly (no momentum).
      st.velocity = 0;
      const { cx: gx, cy: gy, R: gR } = geomRef.current;
      const node = blobs.current[0];
      if (node) {
        node.setAttribute("cx", gx);
        node.setAttribute("cy", gy);
        node.setAttribute("r", gR * 0.55);
      }
      paint();
      timer = setInterval(() => {
        st.velocity = 0;
        paint();
      }, 1000);
    } else {
      raf = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onMove);
    };
  }, []);

  return (
    <div ref={wrapRef} className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true">
      <svg ref={svgRef} width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block select-none">
        <defs>
          <filter id={`goo-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="b" />
            <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" />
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
          {/* Polished steel */}
          <radialGradient id={`steel-${uid}`} cx="35%" cy="30%" r="85%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor="#d6d6d6" />
            <stop offset="100%" stopColor="#6e6e6e" />
          </radialGradient>
          <radialGradient id={`shade-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="70%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.5" />
          </radialGradient>
        </defs>

        {/* Soft drop shadow so the dial sits on the page */}
        <circle cx={cx} cy={cy + R * 0.04} r={R * 1.04} fill={`url(#shade-${uid})`} />

        <Dial cx={cx} cy={cy} R={R} lit={false} fill="#0b0b0b" label={label} />
        <g mask={`url(#mask-${uid})`}>
          <Dial cx={cx} cy={cy} R={R} lit fill={`url(#steel-${uid})`} label={label} />
        </g>

        {/* Invisible grab area: the only part of this layer that takes pointer input */}
        <circle
          ref={hitRef}
          cx={cx}
          cy={cy}
          r={R}
          fill="transparent"
          style={{ pointerEvents: "all", cursor: "grab", touchAction: "none" }}
        />
      </svg>
    </div>
  );
};