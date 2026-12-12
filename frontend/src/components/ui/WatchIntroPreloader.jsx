import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildLuxuryWatch3D } from "../../utils/watch3dModel.js";
import { BrandLogo, BrandMark } from "./BrandLogo.jsx";

// Plays once per page load/refresh so internal SPA navigation back to "/" feels instant.
let introPlayedThisLoad = false;

const INTRO_DURATION_MS = 2600;

const IntroWatchCanvas = ({ storeName }) => {
  const mountRef = useRef(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setWebglFailed(true));
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth || 320, el.clientHeight || 320);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = new RoomEnvironment();
    scene.environment = pmrem.fromScene(environment, 0.04).texture;

    const camera = new THREE.PerspectiveCamera(
      34,
      (el.clientWidth || 320) / (el.clientHeight || 320),
      0.1,
      100
    );
    camera.position.set(0, 0, 12.2);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(5, 7, 6);
    const emeraldRim = new THREE.DirectionalLight(0x34d399, 1.4);
    emeraldRim.position.set(-5, -2, -4);
    scene.add(keyLight, emeraldRim);

    const { watch, hands } = buildLuxuryWatch3D(storeName || "Anmol Watches", {
      dial: "ivory", // "ivory" | "emerald" | "black"
      secondHandColor: "#34d399",
    });
    scene.add(watch);

    const start = performance.now();
    let raf = 0;

    const onResize = () => {
      if (!el.clientWidth || !el.clientHeight) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    const tick = (now) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / INTRO_DURATION_MS);
      // Ease out cubic from full back-to-front 360° turn into hero three-quarter angle
      const eased = 1 - (1 - t) ** 3;

      watch.rotation.y = -Math.PI * 1.35 + eased * Math.PI * 1.48 + Math.sin(elapsed * 0.0012) * 0.06;
      watch.rotation.x = 0.28 - eased * 0.16;
      watch.rotation.z = -0.18 + eased * 0.12;
      const scale = 0.72 + eased * 0.3;
      watch.scale.setScalar(scale);

      const d = new Date();
      const s = d.getSeconds() + d.getMilliseconds() / 1000;
      const m = d.getMinutes() + s / 60;
      hands[0].rotation.z = -(((d.getHours() % 12) + m / 60) * Math.PI) / 6;
      hands[1].rotation.z = -(m * Math.PI) / 30;
      hands[2].rotation.z = -(s * Math.PI) / 30;

      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((node) => {
        node.geometry?.dispose();
        node.material?.map?.dispose();
        node.material?.dispose();
      });
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [storeName]);

  if (webglFailed) {
    return (
      <div className="flex h-64 w-64 items-center justify-center sm:h-80 sm:w-80">
        <motion.div
          initial={{ rotateY: 180, scale: 0.75, opacity: 0 }}
          animate={{ rotateY: 0, scale: 1, opacity: 1 }}
          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <BrandMark className="h-36 w-36" />
        </motion.div>
      </div>
    );
  }

  return <div ref={mountRef} className="h-[290px] w-[290px] sm:h-[380px] sm:w-[380px]" />;
};

export const WatchIntroPreloader = ({ storeName = "Anmol Watches", onComplete }) => {
  const reduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => !introPlayedThisLoad);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) return undefined;
    if (reduceMotion) {
      introPlayedThisLoad = true;
      queueMicrotask(() => {
        setVisible(false);
        onComplete?.();
      });
      return undefined;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const start = performance.now();
    let raf = 0;

    const update = (now) => {
      const ratio = Math.min(1, (now - start) / (INTRO_DURATION_MS - 350));
      setProgress(Math.round(ratio * 100));
      if (ratio < 1) {
        raf = requestAnimationFrame(update);
      }
    };
    raf = requestAnimationFrame(update);

    const timer = setTimeout(() => {
      introPlayedThisLoad = true;
      setVisible(false);
      onComplete?.();
    }, INTRO_DURATION_MS);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
    };
  }, [visible, reduceMotion, onComplete]);

  const handleSkip = () => {
    introPlayedThisLoad = true;
    setVisible(false);
    onComplete?.();
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Anmol Watches 3D Intro"
          initial={{ opacity: 1, y: 0 }}
          exit={{
            y: "-100%",
            opacity: 0.9,
            transition: { duration: 0.72, ease: [0.76, 0, 0.24, 1] },
          }}
          className="arch-grid fixed inset-0 z-[100] flex flex-col items-center justify-between overflow-hidden bg-[#050505] px-6 py-8 sm:py-12"
        >
          {/* Emerald radial studio spotlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
            style={{
              background:
                "radial-gradient(circle, rgba(16,185,129,0.22) 0%, rgba(22,63,46,0.18) 42%, transparent 72%)",
            }}
          />

          {/* Top bar */}
          <div className="relative z-10 flex w-full max-w-6xl items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.24em] text-emerald-300 uppercase">
              Calibre Inspection • Live
            </span>
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 font-mono text-[11px] font-semibold tracking-wider text-ivory uppercase transition hover:border-white hover:bg-white hover:text-neutral-950"
            >
              Skip <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Center 3D Watch */}
          <motion.div
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col items-center"
          >
            <IntroWatchCanvas storeName={storeName} />
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.55 }}
              className="mt-2"
            >
              <BrandLogo variant="stacked" markClassName="hidden" />
            </motion.div>
          </motion.div>

          {/* Bottom calibration progress bar */}
          <div className="relative z-10 w-full max-w-xs space-y-2.5">
            <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.22em] text-mist uppercase">
              <span>28,800 VPH Regulated</span>
              <span className="text-emerald-300 tabular-nums">{progress}%</span>
            </div>
            <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-white transition-[width] duration-75"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};