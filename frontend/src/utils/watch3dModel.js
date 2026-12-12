import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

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

/**
 * Builds a Three.js 3D luxury wristwatch group with live-rotatable hands.
 */
export const buildLuxuryWatch3D = (name = "Anmol Watches", { secondHandColor = "#10b981" } = {}) => {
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
  add(
    new THREE.CircleGeometry(1.78, 96),
    new THREE.MeshStandardMaterial({ map: dialTexture(name), roughness: 0.55, metalness: 0.2 }),
    0,
    0,
    0.285
  );
  add(
    new THREE.CircleGeometry(1.75, 96).rotateY(Math.PI),
    new THREE.MeshStandardMaterial({ map: backTexture(name), metalness: 0.8, roughness: 0.35 }),
    0,
    0,
    -0.285
  );
  add(
    new THREE.CylinderGeometry(0.24, 0.24, 0.34, 20).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: "#d9dcde", metalness: 1, roughness: 0.3, flatShading: true }),
    2.14
  );

  [-1, 1].forEach((side) => {
    [-0.95, 0.95].forEach((x) =>
      add(new RoundedBoxGeometry(0.3, 0.95, 0.36, 4, 0.12), steel, x, side * 2, -0.08)
    );
    const strap = add(
      new RoundedBoxGeometry(1.56, 1.8, 0.22, 4, 0.1),
      leather,
      0,
      side * 2.98,
      -0.38
    );
    strap.rotation.x = -side * 0.3;
  });

  const hand = (width, length, z, material) =>
    add(new THREE.BoxGeometry(width, length, 0.03).translate(0, length / 2 - 0.2, 0), material, 0, 0, z);
  const hands = [
    hand(0.14, 1.15, 0.32, steel),
    hand(0.09, 1.7, 0.36, steel),
    hand(0.03, 1.85, 0.4, new THREE.MeshStandardMaterial({ color: secondHandColor })),
  ];
  add(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 32).rotateX(Math.PI / 2), steel, 0, 0, 0.4);

  const radius = 8;
  const theta = Math.asin(1.8 / radius);
  add(
    new THREE.SphereGeometry(radius, 96, 24, 0, Math.PI * 2, 0, theta).rotateX(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      transparent: true,
      opacity: 0.1,
      roughness: 0.02,
      clearcoat: 1,
      depthWrite: false,
    }),
    0,
    0,
    0.42 - radius * Math.cos(theta)
  );
  return { watch, hands };
};
