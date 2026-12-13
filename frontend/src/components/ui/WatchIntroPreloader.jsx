import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo, BrandMark } from "./BrandLogo.jsx";

// Plays once per page load/refresh so internal SPA navigation back to "/" feels instant.
let introPlayedThisLoad = false;

const INTRO_VIDEO_SRC = "/intro.mp4"; // put the file in your public folder
const MAX_INTRO_MS = 8000; // safety limit if the video stalls or autoplay is blocked

export const WatchIntroPreloader = ({ storeName = "Anmol Watches", onComplete }) => {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => !introPlayedThisLoad);
  const [progress, setProgress] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finish = useCallback(() => {
    if (introPlayedThisLoad) return;
    introPlayedThisLoad = true;
    setVisible(false);
    onCompleteRef.current?.();
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    if (reduceMotion) {
      queueMicrotask(finish);
      return undefined;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = setTimeout(finish, MAX_INTRO_MS);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, reduceMotion, finish]);

  const handleTimeUpdate = (e) => {
    const { currentTime, duration } = e.currentTarget;
    if (duration) setProgress(Math.round((currentTime / duration) * 100));
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${storeName} intro`}
          initial={{ opacity: 1, y: 0 }}
          exit={{
            y: "-100%",
            opacity: 0.9,
            transition: { duration: 0.72, ease: [0.76, 0, 0.24, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-between overflow-hidden bg-[#050505] px-6 py-8 sm:py-12"
        >
          {/* Background video */}
          {!videoFailed && (
            <video
              src={INTRO_VIDEO_SRC}
              autoPlay
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              onTimeUpdate={handleTimeUpdate}
              onEnded={finish}
              onError={() => setVideoFailed(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}

          {/* Dark overlay so text stays readable */}
          <div aria-hidden="true" className="absolute inset-0 bg-black/40" />

          {/* Top bar */}
          <div className="relative z-10 flex w-full max-w-6xl justify-end">
            <button
              type="button"
              onClick={finish}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-[11px] font-semibold tracking-wider text-ivory uppercase transition hover:border-white hover:bg-white hover:text-neutral-950"
            >
              Skip <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Brand */}
          <div className="relative z-10 flex flex-col items-center">
            {videoFailed && <BrandMark className="mb-4 h-36 w-36" />}
            <BrandLogo variant="stacked" markClassName="hidden" />
          </div>

          {/* Progress bar */}
          <div className="relative z-10 w-full max-w-xs">
            <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-white transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};