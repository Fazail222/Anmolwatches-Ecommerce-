import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Watch-dial cursor for mouse users.
 * - The ring trails the pointer and shows the real time; the dot is exact.
 * - Grows over links and buttons; each click clicks the bezel round one notch.
 * - Any element with data-cursor-label="View" (or "Drag", etc.) shows that word.
 * - Text fields get the normal text cursor back.
 * - Inverts against what's underneath, so it stays visible on black and white.
 * Turns itself off on touch screens and for reduced motion, and back on if a
 * mouse appears.
 */

const INTERACTIVE = 'a, button, [role="button"], select, summary, label[for], [data-cursor="expand"]';
const TEXT_FIELD =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]), textarea, [contenteditable="true"]';
const HOUR_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);
const BASE = 40;

const CURSOR_CSS = `
  *, *::before, *::after { cursor: none !important; }
  ${TEXT_FIELD} { cursor: text !important; }
`;

export const HorologyCursor = ({ glow = false }) => {
  const ringRef = useRef(null);
  const bezelRef = useRef(null);
  const dotRef = useRef(null);
  const labelRef = useRef(null);
  const glowRef = useRef(null);
  const hourRef = useRef(null);
  const minuteRef = useRef(null);
  const secondRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  // Enable only with a fine pointer and motion allowed; react to changes.
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const check = () => setEnabled(fine.matches && !calm.matches);
    check();
    fine.addEventListener("change", check);
    calm.addEventListener("change", check);
    return () => {
      fine.removeEventListener("change", check);
      calm.removeEventListener("change", check);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    const style = document.createElement("style");
    style.dataset.horologyCursor = "true";
    style.textContent = CURSOR_CSS;
    document.head.appendChild(style);

    const s = {
      mx: -200, my: -200, rx: -200, ry: -200,
      scale: 1, targetScale: 1,
      bezel: 0, targetBezel: 0,
      visible: false, mode: "idle", pressed: false,
    };
    let raf;

    const setOpacity = (v) => {
      [ringRef, dotRef, glowRef].forEach((r) => r.current && (r.current.style.opacity = v));
    };

    const setMode = (target) => {
      const el = target instanceof Element ? target : null;
      const labelEl = el?.closest("[data-cursor-label]");
      const mode = el?.closest(TEXT_FIELD)
        ? "text"
        : labelEl
          ? "label"
          : el?.closest(INTERACTIVE)
            ? "hover"
            : "idle";
      const text = labelEl?.getAttribute("data-cursor-label") || "";
      if (mode === s.mode && labelRef.current?.textContent === text) return;
      s.mode = mode;

      s.targetScale = { idle: 1, hover: 1.4, label: 1.9, text: 0.5 }[mode];
      if (labelRef.current) {
        labelRef.current.textContent = text;
        labelRef.current.style.opacity = mode === "label" ? "1" : "0";
      }
      // Hands and ticks give way to the label; in text fields the custom cursor steps aside.
      if (bezelRef.current) bezelRef.current.style.opacity = mode === "label" ? "0" : "1";
      if (ringRef.current) ringRef.current.style.opacity = s.visible && mode !== "text" ? "1" : "0";
      if (dotRef.current) dotRef.current.style.opacity = s.visible && mode !== "text" ? "1" : "0";
    };

    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      s.mx = e.clientX;
      s.my = e.clientY;
      if (!s.visible) {
        s.visible = true;
        s.rx = s.mx;
        s.ry = s.my;
        setOpacity("1");
      }
      setMode(e.target);
    };
    const onOver = (e) => e.pointerType === "mouse" && setMode(e.target);
    const onDown = (e) => {
      if (e.pointerType !== "mouse") return;
      s.pressed = true;
      s.targetBezel += 30; // ratchet one hour marker per click
    };
    const onUp = () => {
      s.pressed = false;
    };
    const hide = () => {
      s.visible = false;
      setOpacity("0");
    };

    const frame = () => {
      s.rx += (s.mx - s.rx) * 0.2;
      s.ry += (s.my - s.ry) * 0.2;
      s.scale += (s.targetScale * (s.pressed ? 0.85 : 1) - s.scale) * 0.2;
      s.bezel += (s.targetBezel - s.bezel) * 0.15;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${s.rx - BASE / 2}px, ${s.ry - BASE / 2}px, 0) scale(${s.scale})`;
      }
      if (labelRef.current) {
        labelRef.current.style.transform = `translate3d(${s.rx}px, ${s.ry}px, 0) translate(-50%, -50%)`;
      }
      if (dotRef.current) {
        const d = s.mode === "label" ? 0 : s.pressed ? 0.7 : 1;
        dotRef.current.style.transform = `translate3d(${s.mx - 3}px, ${s.my - 3}px, 0) scale(${d})`;
      }
      if (bezelRef.current) bezelRef.current.style.transform = `rotate(${s.bezel}deg)`;
      if (glowRef.current) {
        glowRef.current.style.setProperty("--gx", `${s.mx}px`);
        glowRef.current.style.setProperty("--gy", `${s.my}px`);
      }

      const now = new Date();
      const sec = now.getSeconds() + now.getMilliseconds() / 1000;
      const min = now.getMinutes() + sec / 60;
      const hr = (now.getHours() % 12) + min / 60;
      if (secondRef.current) secondRef.current.style.transform = `rotate(${sec * 6}deg)`;
      if (minuteRef.current) minuteRef.current.style.transform = `rotate(${min * 6}deg)`;
      if (hourRef.current) hourRef.current.style.transform = `rotate(${hr * 30}deg)`;

      raf = requestAnimationFrame(frame);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      style.remove();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
    };
  }, [enabled]);

  if (!enabled) return null;

  const hand = (ref, height, width, opacity) => (
    <span
      ref={ref}
      className="absolute bottom-1/2 left-1/2 rounded-full bg-white"
      style={{ height, width, marginLeft: -width / 2, opacity, transformOrigin: "50% 100%" }}
    />
  );

  return createPortal(
    <>
      {glow && (
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 opacity-0 transition-opacity duration-300"
          style={{
            background:
              "radial-gradient(520px circle at var(--gx, -999px) var(--gy, -999px), rgba(255,255,255,0.05), transparent 70%)",
          }}
        />
      )}

      {/* Everything below inverts what's behind it, so it reads on black and on white. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] mix-blend-difference">
        <div
          ref={ringRef}
          className="absolute top-0 left-0 rounded-full border border-white opacity-0 transition-opacity duration-200 will-change-transform"
          style={{ width: BASE, height: BASE }}
        >
          <div ref={bezelRef} className="absolute inset-0 transition-opacity duration-150">
            {HOUR_TICKS.map((deg) => (
              <span
                key={deg}
                className="absolute top-[3px] left-1/2 rounded-full bg-white"
                style={{
                  width: deg === 0 ? 1.5 : 1,
                  height: deg % 90 === 0 ? 4 : 2,
                  marginLeft: deg === 0 ? -0.75 : -0.5,
                  opacity: deg % 90 === 0 ? 1 : 0.55,
                  transform: `rotate(${deg}deg)`,
                  transformOrigin: `50% ${BASE / 2 - 4}px`,
                }}
              />
            ))}
            {hand(hourRef, BASE * 0.24, 1.6, 0.95)}
            {hand(minuteRef, BASE * 0.34, 1.1, 0.95)}
            {hand(secondRef, BASE * 0.4, 0.7, 0.6)}
          </div>
        </div>

        <span
          ref={labelRef}
          className="absolute top-0 left-0 text-[11px] font-semibold tracking-wide text-white opacity-0 transition-opacity duration-150"
        />

        <div
          ref={dotRef}
          className="absolute top-0 left-0 h-1.5 w-1.5 rounded-full bg-white opacity-0 transition-opacity duration-150 will-change-transform"
        />
      </div>
    </>,
    document.body,
  );
};