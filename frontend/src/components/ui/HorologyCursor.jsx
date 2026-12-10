import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, select, textarea, label[for], [data-cursor="expand"]';

const HOUR_TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

export const HorologyCursor = () => {
  const ringRef = useRef(null);
  const dialRef = useRef(null);
  const dotRef = useRef(null);
  const glowRef = useRef(null);

  const hourHandRef = useRef(null);
  const minuteHandRef = useRef(null);
  const secondHandRef = useRef(null);

  const mouse = useRef({ x: -200, y: -200 });
  const ringPos = useRef({ x: -200, y: -200 });
  const bezelAngle = useRef(0);
  const visible = useRef(false);
  const interactive = useRef(false);
  const pressed = useRef(false);

  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (coarsePointer || reducedMotion) return;

    setEnabled(true);

    // Hide default OS cursor globally while custom cursor is active
    const styleTag = document.createElement("style");
    styleTag.setAttribute("data-horology-cursor", "true");
    styleTag.textContent = `
      *, *::before, *::after {
        cursor: none !important;
      }
    `;
    document.head.appendChild(styleTag);

    let rafId;

    const updateCenterPin = () => {
      if (!dotRef.current) return;
      const scale = pressed.current ? 0.75 : interactive.current ? 1.15 : 1;
      dotRef.current.style.transform = `translate3d(${mouse.current.x}px, ${mouse.current.y}px, 0) translate(-50%, -50%) scale(${scale})`;
    };

    const updateInteractiveState = (target) => {
      const hit = target instanceof Element ? Boolean(target.closest(INTERACTIVE_SELECTOR)) : false;
      if (hit === interactive.current) return;
      interactive.current = hit;

      if (ringRef.current) {
        ringRef.current.style.width = hit ? "56px" : "42px";
        ringRef.current.style.height = hit ? "56px" : "42px";
        ringRef.current.style.borderColor = hit
          ? "rgba(245, 224, 150, 0.85)"
          : "rgba(212, 175, 55, 0.48)";
        ringRef.current.style.backgroundColor = hit
          ? "rgba(18, 16, 12, 0.55)"
          : "rgba(18, 16, 12, 0.25)";
        ringRef.current.style.boxShadow = hit
          ? "0 0 18px rgba(212, 175, 55, 0.25), inset 0 0 10px rgba(212, 175, 55, 0.14)"
          : "0 0 10px rgba(0, 0, 0, 0.35)";
      }

      updateCenterPin();
    };

    const showCursor = () => {
      if (visible.current) return;
      visible.current = true;
      if (ringRef.current) ringRef.current.style.opacity = "1";
      if (dotRef.current) dotRef.current.style.opacity = "1";
      if (glowRef.current) glowRef.current.style.opacity = "1";
    };

    const hideCursor = () => {
      visible.current = false;
      if (ringRef.current) ringRef.current.style.opacity = "0";
      if (dotRef.current) dotRef.current.style.opacity = "0";
      if (glowRef.current) glowRef.current.style.opacity = "0";
    };

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      mouse.current.x = e.clientX;
      mouse.current.y = e.clientY;

      updateCenterPin();

      if (glowRef.current) {
        glowRef.current.style.background = `radial-gradient(540px circle at ${e.clientX}px ${e.clientY}px, rgba(212, 175, 55, 0.085), rgba(245, 224, 150, 0.025) 36%, transparent 72%)`;
      }

      updateInteractiveState(e.target);
      showCursor();
    };

    const onPointerOver = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      updateInteractiveState(e.target);
    };

    const onPointerDown = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      pressed.current = true;
      updateCenterPin();
    };

    const onPointerUp = (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      pressed.current = false;
      updateCenterPin();
    };

    const onPointerLeave = () => hideCursor();
    const onWindowBlur = () => hideCursor();

    const animate = () => {
      // Smooth spring/lerp lag on the watch case
      const ease = 0.18;
      const dx = mouse.current.x - ringPos.current.x;
      const dy = mouse.current.y - ringPos.current.y;

      ringPos.current.x += dx * ease;
      ringPos.current.y += dy * ease;

      // Subtle bezel rotation proportional to horizontal velocity
      bezelAngle.current += dx * 0.04;

      if (ringRef.current) {
        const pressScale = pressed.current ? 0.92 : 1;
        ringRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0) translate(-50%, -50%) scale(${pressScale})`;
      }

      if (dialRef.current) {
        dialRef.current.style.transform = `rotate(${bezelAngle.current}deg)`;
      }

      // Real-time mechanical watch hands (sweeping second hand)
      const now = new Date();
      const ms = now.getMilliseconds();
      const sec = now.getSeconds() + ms / 1000;
      const min = now.getMinutes() + sec / 60;
      const hr = (now.getHours() % 12) + min / 60;

      if (secondHandRef.current) {
        secondHandRef.current.style.transform = `translate(-50%, -100%) rotate(${sec * 6}deg)`;
      }
      if (minuteHandRef.current) {
        minuteHandRef.current.style.transform = `translate(-50%, -100%) rotate(${min * 6}deg)`;
      }
      if (hourHandRef.current) {
        hourHandRef.current.style.transform = `translate(-50%, -100%) rotate(${hr * 30}deg)`;
      }

      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerover", onPointerOver, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onWindowBlur);
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      styleTag.remove();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerover", onPointerOver);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, []);

  if (!enabled || typeof document === "undefined") return null;

  return createPortal(
    <>
      {/* Ambient gold spotlight */}
      <div
        ref={glowRef}
        aria-hidden="true"
        style={{ zIndex: 30 }}
        className="pointer-events-none fixed inset-0 opacity-0 transition-opacity duration-300"
      />

      {/* Watch case & dial */}
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{
          zIndex: 9999,
          width: "42px",
          height: "42px",
          borderColor: "rgba(212, 175, 55, 0.48)",
          backgroundColor: "rgba(18, 16, 12, 0.25)",
        }}
        className="pointer-events-none fixed top-0 left-0 rounded-full border backdrop-blur-[1.5px] opacity-0 transition-[width,height,border-color,background-color,box-shadow,opacity] duration-200 ease-out will-change-transform"
      >
        {/* Rotating chapter ring with 12 hour indices */}
        <div ref={dialRef} className="relative h-full w-full">
          {HOUR_TICKS.map((deg) => (
            <span
              key={deg}
              style={{
                transform: `translate(-50%, 0) rotate(${deg}deg)`,
                transformOrigin: "50% 20px",
              }}
              className="absolute top-[2px] left-1/2 flex gap-[1.5px]"
            >
              <span
                className={
                  deg === 0
                    ? "h-[4.5px] w-[1.25px] rounded-full bg-amber-200/95"
                    : deg % 90 === 0
                    ? "h-[3.5px] w-[1px] rounded-full bg-amber-300/75"
                    : "h-[2px] w-[0.8px] rounded-full bg-amber-400/45"
                }
              />
              {deg === 0 && (
                <span className="h-[4.5px] w-[1.25px] rounded-full bg-amber-200/95" />
              )}
            </span>
          ))}
        </div>

        {/* Hour hand */}
        <span
          ref={hourHandRef}
          style={{ transformOrigin: "50% 100%" }}
          className="absolute top-1/2 left-1/2 h-[26%] w-[1.8px] rounded-full bg-amber-200/90 shadow-[0_0_4px_rgba(245,224,150,0.4)]"
        />

        {/* Minute hand */}
        <span
          ref={minuteHandRef}
          style={{ transformOrigin: "50% 100%" }}
          className="absolute top-1/2 left-1/2 h-[37%] w-[1.2px] rounded-full bg-amber-100/95 shadow-[0_0_4px_rgba(245,224,150,0.5)]"
        />

        {/* Sweeping second hand */}
        <span
          ref={secondHandRef}
          style={{ transformOrigin: "50% 100%" }}
          className="absolute top-1/2 left-1/2 h-[42%] w-[0.8px] rounded-full bg-rose-400/90"
        />
      </div>

      {/* Exact pointer precision pinion jewel (snaps immediately to mouse coordinates) */}
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{ zIndex: 9999 }}
        className="pointer-events-none fixed top-0 left-0 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-950 bg-amber-200 opacity-0 shadow-[0_0_8px_rgba(245,224,150,0.9)] transition-opacity duration-150 will-change-transform"
      />
    </>,
    document.body
  );
};