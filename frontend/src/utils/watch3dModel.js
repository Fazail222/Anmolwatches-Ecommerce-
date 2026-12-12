import * as THREE from "three";

const PALETTES = {
  ivory: {
    top: "#f3f0e8", bottom: "#c7c2b2", grid: "rgba(60,55,40,0.16)",
    text: "#1b1d20", index: 0x15171a, hand: 0x1a1d21, second: "#34d399",
  },
  emerald: {
    top: "#0f6b4e", bottom: "#04261b", grid: "rgba(0,0,0,0.35)",
    text: "#e9e2c8", index: 0xd8b45a, hand: 0xd8b45a, second: "#f97316",
  },
  black: {
    top: "#26282c", bottom: "#050506", grid: "rgba(255,255,255,0.07)",
    text: "#e8e8e8", index: 0xe8e8e8, hand: 0xe8e8e8, second: "#34d399",
  },
};

const OCT = Math.PI / 4;

// Octagon with flat top/bottom/left/right edges. `apothem` = center-to-edge distance.
const octPoints = (apothem) => {
  const R = apothem / Math.cos(Math.PI / 8);
  return Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI / 8 + i * OCT;
    return new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R);
  });
};

// Distance from center to the octagon edge (apothem t) at math angle `theta`.
const octRadiusAt = (t, theta) => {
  const d = ((((theta + Math.PI / 8) % OCT) + OCT) % OCT) - Math.PI / 8;
  return t / Math.cos(d);
};

// Map an octagonal ShapeGeometry's UVs to 0..1 across its bounding box.
const normalizeUV = (geo, apothem) => {
  const p = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i += 1) {
    uv.setXY(i, p.getX(i) / (2 * apothem) + 0.5, p.getY(i) / (2 * apothem) + 0.5);
  }
};

const makeCanvasTexture = (draw, size = 1024) => {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

const DIAL_APOTHEM = 1.75;

const drawDial = (pal, name) => (ctx, size) => {
  const unit = size / (2 * DIAL_APOTHEM);
  const c = size / 2;

  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, pal.top);
  g.addColorStop(1, pal.bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Tapisserie grid
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 22) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Soft vignette
  const v = ctx.createRadialGradient(c, c, size * 0.15, c, c, size * 0.62);
  v.addColorStop(0, "rgba(255,255,255,0.10)");
  v.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, size, size);

  // Octagonal minute track
  ctx.strokeStyle = pal.text;
  for (let m = 0; m < 60; m += 1) {
    const phi = Math.PI / 2 - (m * Math.PI) / 30;
    const outer = octRadiusAt(1.68, phi) * unit;
    const inner = octRadiusAt(m % 5 === 0 ? 1.58 : 1.63, phi) * unit;
    ctx.lineWidth = m % 5 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(phi) * inner, c - Math.sin(phi) * inner);
    ctx.lineTo(c + Math.cos(phi) * outer, c - Math.sin(phi) * outer);
    ctx.stroke();
  }

  ctx.fillStyle = pal.text;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "8px";
  ctx.font = "600 40px Georgia, 'Times New Roman', serif";
  ctx.fillText(name.toUpperCase(), c, c - 0.62 * unit);
  ctx.font = "500 22px 'Courier New', monospace";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "6px";
  ctx.fillText("AUTOMATIC", c, c + 0.66 * unit);
  ctx.font = "500 16px 'Courier New', monospace";
  ctx.fillText("10 ATM  ·  28,800 VPH", c, c + 0.82 * unit);
};

const CASEBACK_APOTHEM = 1.6;

const drawCaseback = (name) => (ctx, size) => {
  const c = size / 2;
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#9a9da3");
  g.addColorStop(0.5, "#5d6066");
  g.addColorStop(1, "#8b8e94");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "rgba(0,0,0,0.22)";
  ctx.lineWidth = 2;
  for (let r = 40; r < size * 0.7; r += 9) {
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.3, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#101214";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "5px";
  ctx.font = "700 44px Georgia, serif";
  ctx.fillText(name.toUpperCase(), c, c - 52);
  ctx.font = "500 24px 'Courier New', monospace";
  ctx.fillText("AUTOMATIC CALIBRE", c, c + 6);
  ctx.fillText("316L STAINLESS STEEL", c, c + 44);
  ctx.fillText("WATER RESISTANT 10 ATM", c, c + 82);
  ctx.fillStyle = "#0b3d2e";
  ctx.font = "700 22px 'Courier New', monospace";
  ctx.fillText("CALIBRE VERIFIED", c, c + size * 0.26);
};

const swordHand = (len, w, tail, handMat, lumeMat, z) => {
  const pivot = new THREE.Group();
  pivot.position.z = z;
  const s = new THREE.Shape([
    new THREE.Vector2(-w / 2, -tail),
    new THREE.Vector2(w / 2, -tail),
    new THREE.Vector2(w / 2, len * 0.82),
    new THREE.Vector2(0, len),
    new THREE.Vector2(-w / 2, len * 0.82),
  ]);
  pivot.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }), handMat));
  const lume = new THREE.Shape([
    new THREE.Vector2(-w * 0.2, len * 0.14),
    new THREE.Vector2(w * 0.2, len * 0.14),
    new THREE.Vector2(w * 0.2, len * 0.74),
    new THREE.Vector2(-w * 0.2, len * 0.74),
  ]);
  const lumeMesh = new THREE.Mesh(new THREE.ShapeGeometry(lume), lumeMat);
  lumeMesh.position.z = 0.034;
  pivot.add(lumeMesh);
  return pivot;
};

/**
 * Octagonal integrated-bracelet sports watch.
 * Faces +Z. hands = [hour, minute, second]; rotate each on `.rotation.z`.
 * options: { dial: "ivory" | "emerald" | "black", secondHandColor }
 */
export const buildLuxuryWatch3D = (storeName = "Anmol Watches", options = {}) => {
  const pal = PALETTES[options.dial] || PALETTES.ivory;
  const secondColor = options.secondHandColor || pal.second;
  const watch = new THREE.Group();

  const brushed = new THREE.MeshStandardMaterial({ color: 0xc4c8cf, metalness: 1, roughness: 0.38 });
  const polished = new THREE.MeshStandardMaterial({ color: 0xd9dce1, metalness: 1, roughness: 0.12 });

  // Case body
  const caseGeo = new THREE.ExtrudeGeometry(new THREE.Shape(octPoints(2.2)), {
    depth: 0.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3,
  });
  caseGeo.translate(0, 0, -0.35);
  watch.add(new THREE.Mesh(caseGeo, brushed));

  // Polished bezel ring
  const bezelShape = new THREE.Shape(octPoints(2.2));
  bezelShape.holes.push(new THREE.Path(octPoints(1.72)));
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.16, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3,
  });
  bezelGeo.translate(0, 0, 0.25);
  watch.add(new THREE.Mesh(bezelGeo, polished));

  // Bezel screws
  const screwMat = new THREE.MeshStandardMaterial({ color: 0x9fa3aa, metalness: 1, roughness: 0.25 });
  for (let i = 0; i < 8; i += 1) {
    const a = i * OCT;
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 6), screwMat);
    screw.rotation.x = Math.PI / 2;
    screw.rotation.y = a;
    screw.position.set(Math.cos(a) * 1.96, Math.sin(a) * 1.96, 0.45);
    watch.add(screw);
  }

  // Dial
  const dialGeo = new THREE.ShapeGeometry(new THREE.Shape(octPoints(DIAL_APOTHEM)));
  normalizeUV(dialGeo, DIAL_APOTHEM);
  const dial = new THREE.Mesh(
    dialGeo,
    new THREE.MeshStandardMaterial({
      map: makeCanvasTexture(drawDial(pal, storeName)),
      metalness: 0.35,
      roughness: 0.55,
    })
  );
  dial.position.z = 0.26;
  watch.add(dial);

  // Applied batons
  const indexMat = new THREE.MeshStandardMaterial({ color: pal.index, metalness: 0.9, roughness: 0.2 });
  for (let h = 0; h < 12; h += 1) {
    const a = (h * Math.PI) / 6;
    const phi = Math.PI / 2 - a;
    const quarter = h % 3 === 0;
    const len = quarter ? 0.44 : 0.3;
    const r = octRadiusAt(1.52, phi) - len / 2;
    const bars = h === 0 ? [-0.075, 0.075] : [0];
    bars.forEach((off) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(h === 0 ? 0.06 : 0.1, len, 0.04), indexMat);
      bar.position.set(Math.cos(phi) * r + Math.cos(a) * off, Math.sin(phi) * r - Math.sin(a) * off, 0.285);
      bar.rotation.z = -a;
      watch.add(bar);
    });
  }

  // Hands
  const handMat = new THREE.MeshStandardMaterial({ color: pal.hand, metalness: 0.9, roughness: 0.22 });
  const lumeMat = new THREE.MeshStandardMaterial({
    color: 0xe8fff3, emissive: 0x9ff5cf, emissiveIntensity: 0.35, roughness: 0.6,
  });
  const hour = swordHand(1.0, 0.2, 0.22, handMat, lumeMat, 0.31);
  const minute = swordHand(1.5, 0.15, 0.24, handMat, lumeMat, 0.35);

  const second = new THREE.Group();
  second.position.z = 0.39;
  const secMat = new THREE.MeshStandardMaterial({ color: secondColor, metalness: 0.6, roughness: 0.3 });
  const secBlade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.0, 0.02), secMat);
  secBlade.position.y = 0.55;
  const secWeight = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), secMat);
  secWeight.position.set(0, -0.36, 0.011);
  second.add(secBlade, secWeight);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 24), polished);
  cap.rotation.x = Math.PI / 2;
  cap.position.z = 0.41;

  watch.add(hour, minute, second, cap);

  // Sapphire crystal
  const glass = new THREE.Mesh(
    new THREE.ShapeGeometry(new THREE.Shape(octPoints(1.72))),
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0, metalness: 0,
      clearcoat: 1, envMapIntensity: 1.6, depthWrite: false,
    })
  );
  glass.position.z = 0.44;
  watch.add(glass);

  // Crown with emerald cabochon
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xc4c8cf, metalness: 1, roughness: 0.3, flatShading: true,
  });
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 20), crownMat);
  crown.rotation.z = Math.PI / 2;
  crown.position.set(2.38, 0, 0);
  const gem = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 24, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x10b981, roughness: 0.1, metalness: 0.2, clearcoat: 1 })
  );
  gem.position.set(2.56, 0, 0);
  gem.scale.set(0.5, 1, 1);
  watch.add(crown, gem);

  // Integrated stepped bracelet (curves away from viewer)
  const widths = [1.8, 1.7, 1.58];
  [1, -1].forEach((dir) => {
    let y = 2.22;
    widths.forEach((w, i) => {
      const link = new THREE.Group();
      link.add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.4, 0.3), brushed));
      [-1, 1].forEach((side) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, 0.4, 0.3), polished);
        rail.position.x = side * w * 0.4;
        link.add(rail);
      });
      const tilt = (i + 1) * 0.12;
      link.position.set(0, dir * (y + 0.2), -0.05 - i * i * 0.05);
      link.rotation.x = dir * -tilt;
      watch.add(link);
      y += 0.44;
    });
  });

  // Engraved caseback
  const backGeo = new THREE.ShapeGeometry(new THREE.Shape(octPoints(CASEBACK_APOTHEM)));
  normalizeUV(backGeo, CASEBACK_APOTHEM);
  const back = new THREE.Mesh(
    backGeo,
    new THREE.MeshStandardMaterial({
      map: makeCanvasTexture(drawCaseback(storeName)),
      metalness: 0.9,
      roughness: 0.4,
    })
  );
  back.rotation.y = Math.PI;
  back.position.z = -0.41;
  watch.add(back);

  return { watch, hands: [hour, minute, second] };
};