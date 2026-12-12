import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { LiquidDial } from "./LiquidDial.jsx";
import { PageTransition } from "./PageTransition.jsx";

const EASE = [0.22, 1, 0.36, 1];

export const AuthShell = ({
  mode = "login",
  redirectTo = "/account",
  heroTitle,
  heroCopy,
  children,
}) => {
  const reduceMotion = useReducedMotion();
  const q = redirectTo && redirectTo !== "/account" ? `?redirect=${encodeURIComponent(redirectTo)}` : "";

  return (
    <PageTransition className="arch-grid relative grid min-h-[calc(100svh-4.5rem)] bg-[#050505] lg:grid-cols-12">
      {/* Left interactive architectural dial stage */}
      <div className="relative hidden flex-col overflow-hidden border-r border-white/10 lg:col-span-6 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-[460px] w-[460px] rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(52,211,153,0.12) 0%, rgba(255,255,255,0.02) 45%, transparent 72%)",
          }}
        />

        {/* Editorial copy + crosshair feature strip on upper half */}
        <div className="relative z-10 px-12 pt-12 xl:px-16 xl:pt-14">
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE }}
            className="max-w-[12ch] font-display text-5xl leading-[0.9] font-bold tracking-tight text-white uppercase xl:text-6xl"
          >
            {heroTitle}
          </motion.p>
          <motion.p
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: EASE }}
            className="mt-4 max-w-sm text-sm leading-relaxed text-mist xl:text-base"
          >
            {heroCopy}
          </motion.p>

          <div className="mt-7 max-w-md">
            <div className="mb-3.5 flex items-center text-white/35">
              <span className="pr-2 font-mono text-xs">+</span>
              <div className="h-px flex-1 bg-white/12" />
              <span className="pl-2 font-mono text-xs">+</span>
            </div>
            <div className="grid grid-cols-3 gap-4 font-mono text-[10px] tracking-[0.18em] text-mist/85 uppercase">
              <div>
                <p className="text-white/45">01</p>
                <p className="mt-0.5 text-white">Live Tracking</p>
              </div>
              <div>
                <p className="text-white/45">02</p>
                <p className="mt-0.5 text-white">Saved Addresses</p>
              </div>
              <div>
                <p className="text-white/45">03</p>
                <p className="mt-0.5 text-white">Order History</p>
              </div>
            </div>
          </div>
        </div>

        {/* Dedicated interactive dial stage below so it never overlaps text */}
        <div className="relative min-h-[340px] flex-1">
          <LiquidDial />
        </div>
      </div>

      {/* Right form stage */}
      <div className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-6 lg:py-12">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
          className="w-full max-w-[420px] rounded-3xl border border-white/12 bg-[#0a0a0a]/90 p-6 shadow-[0_28px_80px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:p-8"
        >
          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 rounded-full border border-white/12 bg-black/50 p-1 font-mono text-[11px] font-semibold tracking-wider uppercase">
            <Link
              to={`/login${q}`}
              className={`rounded-full py-2.5 text-center transition ${
                mode === "login"
                  ? "bg-white text-neutral-950"
                  : "text-mist hover:text-white"
              }`}
            >
              Sign In
            </Link>
            <Link
              to={`/register${q}`}
              className={`rounded-full py-2.5 text-center transition ${
                mode === "register"
                  ? "bg-white text-neutral-950"
                  : "text-mist hover:text-white"
              }`}
            >
              Create Account
            </Link>
          </div>

          <div className="mt-6">{children}</div>
        </motion.div>
      </div>
    </PageTransition>
  );
};
