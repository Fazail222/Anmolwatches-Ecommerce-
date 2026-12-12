import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useSettings } from "../../hooks/useSettings.js";
import { WhatsAppButton } from "../ui/WhatsAppButton.jsx";

const canvasTexture = (draw) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  draw(canvas.getContext("2d"));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
};

const dialTexture = (name) =>
  canvasTexture((c) => {
    const g = c.createRadialGradient(380, 340, 40, 512, 512, 560);
    g.addColorStop(0, "#17664b");
    g.addColorStop(1, "#03130d");
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 1024);
    c.translate(512, 512);
    c.fillStyle = "#f2f2ee";
    for (let i = 0; i < 60; i++) {
      c.save();
      c.rotate((i * Math.PI) / 30);
      if (i % 5) c.fillRect(-2, -490, 4, 26);
      else c.fillRect(-11, -490, 22, i % 15 ? 80 : 110);
      c.restore();
    }
    c.textAlign = "center";
    c.font = "600 52px Georgia, serif";
    c.fillText(name.toUpperCase(), 0, -200, 560);
    c.font = "32px Georgia, serif";
    c.fillText("PAKISTAN", 0, 230);
  });

const backTexture = (name) =>
  canvasTexture((c) => {
    c.fillStyle = "#8d9094";
    c.fillRect(0, 0, 1024, 1024);
    c.strokeStyle = "#6c6f73";
    for (let r = 20; r < 512; r += 14) {
      c.beginPath();
      c.arc(512, 512, r, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = "#17181a";
    c.textAlign = "center";
    c.font = "600 70px Georgia, serif";
    c.fillText(name.toUpperCase(), 512, 530, 800);
  });

const buildWatch = (name) => {
  const watch = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: "#d9dcde", metalness: 1, roughness: 0.22 });
  const brushed = new THREE.MeshStandardMaterial({ color: "#9da1a5", metalness: 1, roughness: 0.45 });
  const leather = new THREE.MeshStandardMaterial({ color: "#14110f", roughness: 0.75 });
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    watch.add(mesh);
    return mesh;
  };

  add(new THREE.CylinderGeometry(2, 2, 0.55, 96).rotateX(Math.PI / 2), brushed);
  add(new THREE.TorusGeometry(1.89, 0.13, 32, 128), steel, 0, 0, 0.29);
  add(new THREE.CircleGeometry(1.78, 96), new THREE.MeshStandardMaterial({ map: dialTexture(name), roughness: 0.55, metalness: 0.2 }), 0, 0, 0.285);
  add(new THREE.CircleGeometry(1.75, 96).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map: backTexture(name), metalness: 0.8, roughness: 0.35 }), 0, 0, -0.285);
  add(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 20).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#d9dcde", metalness: 1, roughness: 0.3, flatShading: true }), 2.14);

  [-1, 1].forEach((side) => {
    [-0.95, 0.95].forEach((x) => add(new RoundedBoxGeometry(0.3, 0.95, 0.36, 4, 0.12), steel, x, side * 2, -0.08));
    const strap = add(new RoundedBoxGeometry(1.56, 1.8, 0.22, 4, 0.1), leather, 0, side * 2.98, -0.38);
    strap.rotation.x = -side * 0.3;
  });

  const hand = (width, length, z, material) =>
    add(new THREE.BoxGeometry(width, length, 0.03).translate(0, length / 2 - 0.2, 0), material, 0, 0, z);
  const hands = [
    hand(0.14, 1.15, 0.32, steel),
    hand(0.09, 1.7, 0.36, steel),
    hand(0.03, 1.85, 0.4, new THREE.MeshStandardMaterial({ color: "#ff7a1a" })),
  ];
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 32).rotateX(Math.PI / 2), steel, 0, 0, 0.4);

  // Domed sapphire-style crystal
  const radius = 8;
  const theta = Math.asin(1.8 / radius);
  add(
    new THREE.SphereGeometry(radius, 96, 24, 0, Math.PI * 2, 0, theta).rotateX(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.1, roughness: 0.02, clearcoat: 1, depthWrite: false }),
    0,
    0,
    0.42 - radius * Math.cos(theta),
  );
  return { watch, hands };
};

const FooterWatch = ({ name }) => {
  const mount = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = mount.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return undefined;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = environment.texture;
    const light = new THREE.DirectionalLight("#ffffff", 1.5);
    light.position.set(-4, 5, 6);
    scene.add(light);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.z = 14;
    const { watch, hands } = buildWatch(name);
    scene.add(watch);

    const view = { x: -0.25, y: -0.45, drag: null, visible: false };
    let frame;
    let timer;
    const render = () => {
      const now = new Date();
      const s = now.getSeconds() + (reduce ? 0 : now.getMilliseconds() / 1000);
      const m = now.getMinutes() + s / 60;
      const turns = [((now.getHours() % 12) + m / 60) / 12, m / 60, s / 60];
      hands.forEach((h, i) => (h.rotation.z = -turns[i] * Math.PI * 2));
      const sway = reduce || view.drag ? 0 : Math.sin(now.getTime() / 1800) * 0.18;
      watch.rotation.x += (view.x - watch.rotation.x) * (reduce ? 1 : 0.1);
      watch.rotation.y += (view.y + sway - watch.rotation.y) * (reduce ? 1 : 0.1);
      renderer.render(scene, camera);
    };
    const loop = () => {
      if (view.visible) render();
      frame = requestAnimationFrame(loop);
    };

    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      render();
    });
    resize.observe(el);
    const seen = new IntersectionObserver(([entry]) => (view.visible = entry.isIntersecting));
    seen.observe(el);

    const turn = (dx, dy) => {
      view.y += dx;
      view.x = THREE.MathUtils.clamp(view.x + dy, -0.9, 0.9);
      if (reduce) render();
    };
    const down = (e) => {
      view.drag = [e.clientX, e.clientY];
      el.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (!view.drag) return;
      turn((e.clientX - view.drag[0]) * 0.012, (e.clientY - view.drag[1]) * 0.008);
      view.drag = [e.clientX, e.clientY];
    };
    const up = () => (view.drag = null);
    const key = (e) => {
      const step = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key];
      if (!step) return;
      e.preventDefault();
      turn(...step);
    };
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: key };
    Object.entries(events).forEach(([type, fn]) => el.addEventListener(type, fn));
    if (reduce) timer = setInterval(render, 1000);
    else loop();

    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      resize.disconnect();
      seen.disconnect();
      Object.entries(events).forEach(([type, fn]) => el.removeEventListener(type, fn));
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
  }, [name]);

  if (failed) return <p className="py-24 text-center text-sm text-mist">3D view is not available on this device.</p>;

  return (
    <div
      ref={mount}
      tabIndex={0}
      role="img"
      aria-label={`3D ${name} watch. Drag or use arrow keys to rotate.`}
      className="h-[440px] w-full cursor-grab overflow-hidden outline-none focus-visible:ring-1 focus-visible:ring-emerald-300 active:cursor-grabbing sm:h-[560px]"
      style={{ touchAction: "pan-y" }}
    />
  );
};

const LINKS = [
  ["Shop", "/shop"],
  ["Featured", "/shop?featured=true"],
  ["Heritage", "/about"],
  ["FAQ", "/faq"],
  ["Contact", "/contact"],
  ["Shipping", "/policies/shipping"],
  ["Returns", "/policies/returns"],
  ["Privacy", "/policies/privacy"],
  ["Terms", "/policies/terms"],
  ["Admin", "/admin/login"],
];

export const SiteFooter = () => {
  const { settings } = useSettings();
  const footerRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: footerRef, offset: ["start end", "end end"] });
  const wordmarkY = useTransform(scrollYProgress, [0, 1], [48, 0]);
  const storeName = settings.storeName || "Anmol Watches";

  return (
    <footer ref={footerRef} className="relative mt-20 overflow-hidden border-t border-white/10 bg-[#050505] pt-16 sm:pt-24">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 pb-12 lg:grid-cols-2">
          <div>
            <h2 className="max-w-[12ch] font-display text-5xl leading-[0.95] font-bold text-white uppercase sm:text-7xl">
              Find your next watch
            </h2>
            <p className="mt-5 max-w-md text-mist">
              Every piece is checked before dispatch and delivered across Pakistan with cash on delivery.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-bold text-neutral-950 uppercase hover:bg-neutral-200">
                Shop collection <ArrowUpRight className="h-4 w-4" />
              </Link>
              <WhatsAppButton label="Chat on WhatsApp" className="rounded-full px-5 py-3 text-xs" />
            </div>
            <div className="mt-10 space-y-3 border-t border-white/10 pt-6 text-sm text-mist">
              {settings.contactPhone && (
                <a href={`tel:${settings.contactPhone}`} className="flex items-center gap-3 hover:text-white">
                  <Phone className="h-4 w-4 text-emerald-300" /> {settings.contactPhone}
                </a>
              )}
              {settings.contactEmail && (
                <a href={`mailto:${settings.contactEmail}`} className="flex items-center gap-3 hover:text-white">
                  <Mail className="h-4 w-4 text-emerald-300" /> {settings.contactEmail}
                </a>
              )}
              {settings.warrantySummary && <p>{settings.warrantySummary}</p>}
            </div>
          </div>
          <div className="bg-[radial-gradient(circle,rgba(52,211,153,0.18),transparent_68%)]">
            <FooterWatch name={storeName} />
            <p className="text-center text-xs text-mist">Drag to turn the watch</p>
          </div>
        </div>

        <nav className="flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 py-6 text-sm text-mist">
          {LINKS.map(([text, to]) => (
            <Link key={to} to={to} className="hover:text-white">
              {text}
            </Link>
          ))}
          <span className="lg:ml-auto">
            © {new Date().getFullYear()} {storeName}
          </span>
        </nav>
      </div>

      <motion.p
        aria-hidden="true"
        style={reduceMotion ? undefined : { y: wordmarkY }}
        className="pointer-events-none -mb-[0.18em] text-center text-[23vw] leading-[0.8] font-bold tracking-[-0.04em] text-white select-none"
      >
        {storeName.split(" ")[0]}
      </motion.p>
    </footer>
  );
};