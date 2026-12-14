import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* The model behind the home-page build sequence: a 3 x 2 bay concrete frame
   with countable reinforcement — 8-bar column cages with closed stirrups, beam
   cages with 2-leg links, a slab left as open mesh on the top floor — plus the
   clutter of a real site: table forms, props, a clamped column form, safety
   caps, scaffolding and netting. Every stage is built once and merged per
   material so draw calls stay low. */

export const STAGE_SECONDS = 1.1;

export type StageGroup = { group: THREE.Group; materials: THREE.Material[] };

export type BuildScene = {
  scene: THREE.Scene;
  stages: StageGroup[];
  /** The crane hook + skip, lifted once during the pour stage. */
  hook: THREE.Group;
  hookBaseY: number;
  /** Emissive copper plate over the freshest pour, faded by paint(). */
  glow: THREE.Mesh;
  bounds: THREE.Box3;
  dispose: () => void;
};

type Buckets = Map<string, THREE.BufferGeometry[]>;

const addGeo = (b: Buckets, key: string, geo: THREE.BufferGeometry) => {
  const list = b.get(key);
  if (list) list.push(geo);
  else b.set(key, [geo]);
};

const boxAt = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};

const cylY = (r: number, h: number, x: number, y: number, z: number, seg = 8) => {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  g.translate(x, y, z);
  return g;
};

/** Horizontal bar running along X, centred at (x, y, z). */
const barX = (r: number, len: number, x: number, y: number, z: number) => {
  const g = new THREE.CylinderGeometry(r, r, len, 8);
  g.rotateZ(Math.PI / 2);
  g.translate(x, y, z);
  return g;
};

const barZ = (r: number, len: number, x: number, y: number, z: number) => {
  const g = new THREE.CylinderGeometry(r, r, len, 8);
  g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  return g;
};

function concreteTextures(): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#a8a5a0";
  ctx.fillRect(0, 0, size, size);
  // Fine cast mottle.
  for (let i = 0; i < 2600; i++) {
    const v = 140 + Math.round(Math.random() * 70);
    ctx.fillStyle = `rgba(${v},${v - 3},${v - 9},${0.05 + Math.random() * 0.07})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  // Board marks: the horizontal lines formwork leaves behind.
  ctx.fillStyle = "rgba(58,54,48,0.4)";
  for (let y = 20; y < size; y += 42) ctx.fillRect(0, y, size, 2);
  // Damp patches.
  for (let i = 0; i < 7; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 18 + Math.random() * 46;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, "rgba(52,50,46,0.28)");
    g.addColorStop(1, "rgba(52,50,46,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  // Normal map from a height field: board grooves, tie holes, aggregate.
  const n = 128;
  const height = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) height[i] = Math.random() * 0.06;
  for (let y = 0; y < n; y++) {
    const groove = y % 21 === 0 ? 0.5 : 0;
    for (let x = 0; x < n; x++) height[y * n + x] -= groove;
  }
  for (let cy = 16; cy < n; cy += 42) {
    for (let cx = 16; cx < n; cx += 64) {
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const d = dx * dx + dy * dy;
          if (d <= 9) height[((cy + dy + n) % n) * n + ((cx + dx + n) % n)] -= 0.9;
        }
      }
    }
  }
  const nCanvas = document.createElement("canvas");
  nCanvas.width = n;
  nCanvas.height = n;
  const nCtx = nCanvas.getContext("2d")!;
  const img = nCtx.createImageData(n, n);
  const at = (x: number, y: number) => height[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 2.2;
      const len = Math.hypot(dx, dy, 1);
      const o = (y * n + x) * 4;
      img.data[o] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      img.data[o + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      img.data[o + 2] = Math.round((1 / len) * 255);
      img.data[o + 3] = 255;
    }
  }
  nCtx.putImageData(img, 0, 0);
  const normalMap = new THREE.CanvasTexture(nCanvas);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;

  return { map, normalMap };
}

function groundTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#5f564a";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3200; i++) {
    const v = 52 + Math.round(Math.random() * 60);
    ctx.fillStyle = `rgba(${v},${v - 6},${v - 16},${0.12 + Math.random() * 0.2})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  // Tracked ruts.
  ctx.strokeStyle = "rgba(30,27,23,0.5)";
  ctx.lineWidth = 7;
  for (const x of [70, 150]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - 26, 70, x + 30, 180, x - 10, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** One closed stirrup ring (4 sides) as a single merged geometry, 0.31 x 0.31. */
function stirrupPrototype(side: number, t: number): THREE.BufferGeometry {
  const parts = [
    boxAt(side, t, t, 0, side / 2, 0),
    boxAt(side, t, t, 0, -side / 2, 0),
    boxAt(t, side - t * 2, t, side / 2, 0, 0),
    boxAt(t, side - t * 2, t, -side / 2, 0, 0),
  ];
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged ?? boxAt(side, side, t, 0, 0, 0);
}

export function buildBuildScene(): BuildScene {
  const scene = new THREE.Scene();
  const bounds = new THREE.Box3(
    new THREE.Vector3(-14.5, 0, -9.2),
    new THREE.Vector3(10.2, 10.6, 9.4),
  );

  /* ---------- light: low warm sun, cool rim, modest fill ---------- */
  scene.environmentIntensity = 0.6;
  scene.fog = new THREE.FogExp2(0x2b2620, 0.009);

  const hemi = new THREE.HemisphereLight(0xc3d2e4, 0x554e44, 0.55);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffd2a8, 5.0);
  sun.position.set(18, 12.7, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -17;
  sun.shadow.camera.right = 17;
  sun.shadow.camera.top = 16;
  sun.shadow.camera.bottom = -14;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0xbcd0ea, 1.2);
  rim.position.set(-16, 9, -12);
  scene.add(rim);

  /* ---------- materials ---------- */
  const { map: concMap, normalMap: concNormal } = concreteTextures();
  concNormal.repeat.set(1.4, 1.4);
  const concrete = (color: number, roughness: number) =>
    new THREE.MeshStandardMaterial({
      color,
      map: concMap,
      normalMap: concNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness,
      metalness: 0.02,
      envMapIntensity: 0.55,
    });

  const base = {
    concrete: concrete(0xffffff, 0.9),
    column: concrete(0xf2f0ec, 0.88),
    earth: new THREE.MeshStandardMaterial({ color: 0xffffff, map: groundTexture(), roughness: 1, metalness: 0 }),
    apron: new THREE.MeshStandardMaterial({ color: 0x6f6a62, roughness: 0.98, metalness: 0 }),
    gravel: new THREE.MeshStandardMaterial({ color: 0x6d665b, roughness: 1, metalness: 0, map: concMap }),
    steel: new THREE.MeshStandardMaterial({
      color: 0x7c746b,
      roughness: 0.42,
      metalness: 0.92,
      envMapIntensity: 1.1,
    }),
    rust: new THREE.MeshStandardMaterial({
      color: 0x7a4b33,
      roughness: 0.6,
      metalness: 0.7,
      envMapIntensity: 0.8,
    }),
    timber: new THREE.MeshStandardMaterial({ color: 0x7d6448, roughness: 0.9, metalness: 0.02 }),
    ply: new THREE.MeshStandardMaterial({ color: 0x9c8264, roughness: 0.86, metalness: 0.03, map: concMap }),
    net: new THREE.MeshStandardMaterial({
      color: 0x2f4a3a,
      roughness: 0.95,
      metalness: 0,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    cap: new THREE.MeshStandardMaterial({ color: 0xffc24a, roughness: 0.55, metalness: 0.1 }),
    glow: new THREE.MeshStandardMaterial({
      color: 0xb05f28,
      emissive: 0xb05f28,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  };

  /* ---------- ground: graded earth, pour apron, gravel ---------- */
  const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 64), base.earth);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.03;
  ground.receiveShadow = true;
  scene.add(ground);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(21, 0.14, 16.5), base.apron);
  apron.position.set(-1.2, 0.0, 0.2);
  apron.receiveShadow = true;
  scene.add(apron);

  /* ---------- shared stirrup prototypes ---------- */
  const colStirrup = stirrupPrototype(0.31, 0.02);
  const beamStirrup = stirrupPrototype(0.27, 0.018);

  /* ---------- plan ---------- */
  const XS = [-4.5, -1.5, 1.5, 4.5];
  const ZS = [-2.6, 0, 2.6];
  const COL = 0.45;
  const FLOOR_H = 3.0;
  const Y0 = 0.9;
  const BEAM_D = 0.42;
  const BEAM_W = 0.3;
  const SLAB_T = 0.18;

  const stages: StageGroup[] = [];
  const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [concMap, concNormal, colStirrup, beamStirrup];

  /** Turn one stage's buckets into a merged, fading group. */
  const finishStage = (buckets: Buckets): StageGroup => {
    const group = new THREE.Group();
    const materials: THREE.Material[] = [];
    for (const [key, geos] of buckets) {
      const merged = mergeGeometries(geos);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      const mat = (base as Record<string, THREE.MeshStandardMaterial>)[key].clone();
      mat.transparent = true;
      mat.opacity = 0;
      disposables.push(merged, mat);
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = key !== "net" && key !== "glow";
      mesh.receiveShadow = true;
      group.add(mesh);
      materials.push(mat);
    }
    group.visible = false;
    scene.add(group);
    const entry = { group, materials };
    stages.push(entry);
    return entry;
  };

  const bucket = (): Buckets => new Map();

  /* ---------- stage 0: set-out ---------- */
  {
    const b = bucket();
    // Foundation slab + blinding
    addGeo(b, "concrete", boxAt(13.6, 0.9, 10.4, 0, 0.45, 0));
    // Starter bars: 8 per column, lapping 1.2 m
    for (const x of XS) {
      for (const z of ZS) {
        for (const [dx, dz] of [[-0.155, -0.155], [0.155, -0.155], [-0.155, 0.155], [0.155, 0.155]]) {
          addGeo(b, "steel", cylY(0.011, 2.1, x + dx, Y0 + 0.15, z + dz));
          addGeo(b, "cap", cylY(0.024, 0.05, x + dx, Y0 + 1.32, z + dz, 8));
        }
      }
    }
    // Site clutter: bar bundles on packers, an office, crane base blocks
    for (const [bx, bz, rot, n] of [
      [-7.6, -5.6, 0.24, 6],
      [-6.6, -4.0, 0.14, 4],
    ] as const) {
      for (const ox of [-1.5, 1.5]) {
        const px = bx + Math.cos(rot) * ox;
        const pz = bz - Math.sin(rot) * ox;
        addGeo(b, "timber", boxAt(0.18, 0.26, 1.8, px, 0.26, pz, rot));
      }
      for (let i = 0; i < n; i++) {
        const py = 0.5 + Math.floor(i / 2) * 0.13;
        const off = (i % 2) * 0.1 - 0.35 + Math.floor(i / 2) * 0.15;
        const cx = bx + Math.sin(rot) * off;
        const cz = bz + Math.cos(rot) * off;
        const g = barX(0.055, 4.4, cx, py, cz);
        g.rotateY(rot);
        addGeo(b, "rust", g);
      }
    }
    // Site office
    addGeo(b, "ply", boxAt(3.4, 2.5, 2.3, 8.0, 1.25, -5.6, -0.32));
    addGeo(b, "ply", boxAt(3.6, 0.14, 2.5, 8.0, 2.55, -5.6, -0.32));
    // Gravel skirt around the apron
    addGeo(b, "gravel", boxAt(30, 0.1, 24, -1.2, 0.02, 0.2));
    // Scaffolding with netting on the front face, up from set-out
    const fy = ZS[ZS.length - 1] + 2.1;
    for (const sx of [-5.1, -1.7, 1.7, 5.1]) {
      addGeo(b, "steel", cylY(0.03, 10.6, sx, 5.3, fy));
    }
    for (let y = 1.2; y < 10.6; y += 1.9) {
      addGeo(b, "steel", barX(0.028, 10.2, 0, y, fy));
    }
    addGeo(b, "timber", boxAt(10.2, 0.06, 0.7, 0, 3.15, fy + 0.35));
    addGeo(b, "timber", boxAt(10.2, 0.06, 0.7, 0, 6.15, fy + 0.35));
    finishStage(b);
  }

  /* ---------- netting hangs on the scaffold from stage 0 ---------- */
  {
    const net = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 9.4), base.net);
    net.position.set(0, 5.3, ZS[ZS.length - 1] + 2.55);
    base.net.userData.baseOpacity = 0.22;
    stages[0].group.add(net);
    stages[0].materials.push(base.net);
    disposables.push(net.geometry as THREE.BufferGeometry, base.net);
  }

  /* ---------- crane (static, lives in stage 0's group) ---------- */
  const craneGroup = stages[0].group;
  {
    const b = bucket();
    const mastH = Y0 + 3 * FLOOR_H + 3.4;
    const CX = -9.6;
    const CZ = 6.4;
    for (const [dx, dz] of [[-0.44, -0.44], [0.44, -0.44], [-0.44, 0.44], [0.44, 0.44]] as const) {
      addGeo(b, "steel", boxAt(0.15, mastH, 0.15, CX + dx, mastH / 2, CZ + dz));
    }
    for (let y = 1.2; y < mastH - 0.7; y += 2.1) {
      addGeo(b, "steel", boxAt(1.02, 0.08, 0.1, CX, y, CZ + 0.44));
      addGeo(b, "steel", boxAt(1.02, 0.08, 0.1, CX, y, CZ - 0.44));
      const diag = boxAt(1.2, 0.07, 0.07, CX, y + 0.55, CZ + 0.44);
      diag.rotateZ(0.62);
      addGeo(b, "steel", diag);
    }
    addGeo(b, "steel", boxAt(13, 0.34, 0.46, CX + 3.6, mastH - 0.4, CZ));
    addGeo(b, "concrete", boxAt(3.4, 0.5, 0.5, CX - 4.2, mastH - 0.75, CZ));
    addGeo(b, "steel", boxAt(1.1, 0.9, 1.1, CX + 0.5, mastH - 1.25, CZ));
    // Crane mast base
    addGeo(b, "concrete", boxAt(2.4, 0.5, 2.4, CX, 0.25, CZ));
    const merged = mergeGeometries(b.get("steel")!);
    b.get("steel")!.forEach((g) => g.dispose());
    const mat = base.steel;
    disposables.push(merged!);
    const mesh = new THREE.Mesh(merged!, mat);
    mesh.castShadow = true;
    craneGroup.add(mesh);
    const concGeos = b.get("concrete")!;
    const concMerged = mergeGeometries(concGeos);
    concGeos.forEach((g) => g.dispose());
    if (concMerged) {
      disposables.push(concMerged);
      const concMesh = new THREE.Mesh(concMerged, base.concrete);
      concMesh.castShadow = true;
      concMesh.receiveShadow = true;
      craneGroup.add(concMesh);
    }
  }

  /* ---------- per-floor stages ---------- */
  const columnCage = (b: Buckets, x: number, z: number, y0: number, withForm: boolean, formBuckets?: Buckets) => {
    // Eight vertical bars: four corners and four mid-face, as a 20T4 cage.
    const offsets: Array<[number, number]> = [
      [-0.155, -0.155], [0.155, -0.155], [-0.155, 0.155], [0.155, 0.155],
      [0, -0.155], [0, 0.155], [-0.155, 0], [0.155, 0],
    ];
    for (const [dx, dz] of offsets) {
      addGeo(b, "steel", cylY(0.011, FLOOR_H + 0.55, x + dx, y0 + (FLOOR_H + 0.55) / 2, z + dz));
    }
    for (let y = y0 + 0.1; y < y0 + FLOOR_H - 0.05; y += 0.2) {
      const ring = colStirrup.clone();
      ring.translate(x, y, z);
      addGeo(b, "steel", ring);
    }
    if (withForm && formBuckets) {
      // Plywood column form with steel walers, left clamped on one column.
      addGeo(formBuckets, "ply", boxAt(COL + 0.06, FLOOR_H, COL + 0.06, x, y0 + FLOOR_H / 2, z));
      for (let wy = y0 + 0.5; wy < y0 + FLOOR_H; wy += 0.85) {
        addGeo(formBuckets, "steel", boxAt(COL + 0.2, 0.09, COL + 0.2, x, wy, z));
      }
    }
  };

  const beamCage = (b: Buckets, y0: number) => {
    const beamTop = y0 + FLOOR_H - BEAM_D / 2;
    // Beams along X (one per grid line in Z)
    for (const z of ZS) {
      const len = XS[XS.length - 1] - XS[0] + 0.6;
      const cx = (XS[0] + XS[XS.length - 1]) / 2;
      for (const dy of [BEAM_D / 2 - 0.06, -BEAM_D / 2 + 0.06]) {
        for (const dz of [-0.12, -0.04, 0.04, 0.12]) {
          addGeo(b, "steel", barX(0.011, len, cx, beamTop + dy, z + dz));
        }
      }
      for (let bx = XS[0] - 0.2; bx <= XS[XS.length - 1] + 0.2; bx += 0.15) {
        const ring = beamStirrup.clone();
        ring.rotateX(Math.PI / 2);
        ring.translate(bx, beamTop, z);
        addGeo(b, "steel", ring);
      }
      // Beam concrete sits inside the cage once poured
      addGeo(b, "concrete", boxAt(len, BEAM_D, BEAM_W, cx, beamTop, z));
    }
    // Beams along Z (one per grid line in X)
    for (const x of XS) {
      const len = ZS[ZS.length - 1] - ZS[0] + 0.6;
      const cz = (ZS[0] + ZS[ZS.length - 1]) / 2;
      for (const dy of [BEAM_D / 2 - 0.06, -BEAM_D / 2 + 0.06]) {
        for (const dx of [-0.12, -0.04, 0.04, 0.12]) {
          addGeo(b, "steel", barZ(0.011, len, x + dx, beamTop + dy, cz));
        }
      }
      for (let bz = ZS[0] - 0.2; bz <= ZS[ZS.length - 1] + 0.2; bz += 0.15) {
        const ring = beamStirrup.clone();
        ring.rotateX(Math.PI / 2);
        ring.translate(x, beamTop, bz);
        addGeo(b, "steel", ring);
      }
      addGeo(b, "concrete", boxAt(BEAM_W, BEAM_D, len, x, beamTop, cz));
    }
  };

  const slabMesh = (b: Buckets, yTop: number) => {
    // Two-way mat: bars along X and Z at 0.2 m centres.
    const w = XS[XS.length - 1] - XS[0] + 1.2;
    const d = ZS[ZS.length - 1] - ZS[0] + 1.2;
    const cx = 0;
    const cz = 0;
    for (let x = -w / 2; x <= w / 2; x += 0.2) {
      addGeo(b, "steel", barZ(0.009, d, x, yTop - 0.04, cz));
    }
    for (let z = -d / 2; z <= d / 2; z += 0.2) {
      addGeo(b, "steel", barX(0.009, w, cx, yTop - 0.075, z));
    }
  };

  const tableForms = (b: Buckets, yTop: number) => {
    // Plywood deck on props, ready to receive the slab.
    addGeo(b, "ply", boxAt(10.6, 0.05, 6.6, 0, yTop - SLAB_T - 0.06, 0));
    for (const x of [-4.1, -2.05, 0, 2.05, 4.1]) {
      for (const z of [-2.4, 0, 2.4]) {
        addGeo(b, "steel", cylY(0.03, yTop - SLAB_T - 0.1, x, (yTop - SLAB_T - 0.1) / 2, z, 6));
      }
    }
    // Edge shutters
    addGeo(b, "ply", boxAt(10.6, 0.22, 0.05, 0, yTop - SLAB_T / 2, 3.32));
    addGeo(b, "ply", boxAt(10.6, 0.22, 0.05, 0, yTop - SLAB_T / 2, -3.32));
    addGeo(b, "ply", boxAt(0.05, 0.22, 6.6, 5.32, yTop - SLAB_T / 2, 0));
    addGeo(b, "ply", boxAt(0.05, 0.22, 6.6, -5.32, yTop - SLAB_T / 2, 0));
  };

  const pourSlab = (b: Buckets, yTop: number) => {
    addGeo(b, "concrete", boxAt(10.6, SLAB_T, 6.6, 0, yTop - SLAB_T / 2, 0));
  };

  // Floor 1
  const Y1 = Y0 + FLOOR_H;
  {
    const b = bucket();
    for (const x of XS) for (const z of ZS) columnCage(b, x, z, Y0, false);
    finishStage(b);
  }
  {
    const b = bucket();
    const forms = bucket();
    for (const x of XS) for (const z of ZS) columnCage(b, x, z, Y0, x === XS[0], forms);
    finishStage(forms);
  }
  {
    const b = bucket();
    for (const x of XS) for (const z of ZS) addGeo(b, "column", boxAt(COL, FLOOR_H, COL, x, Y0 + FLOOR_H / 2, z));
    finishStage(b);
  }
  {
    const b = bucket();
    beamCage(b, Y0);
    slabMesh(b, Y1 - 0.02);
    tableForms(b, Y1);
    finishStage(b);
  }
  {
    const b = bucket();
    pourSlab(b, Y1);
    finishStage(b);
  }

  // Floor 2 and 3: frame rises, top floor left as open steel.
  const Y2 = Y1 + FLOOR_H;
  const Y3 = Y2 + FLOOR_H;
  {
    const b = bucket();
    for (const x of XS) for (const z of ZS) {
      columnCage(b, x, z, Y1, false);
      addGeo(b, "column", boxAt(COL, FLOOR_H, COL, x, Y1 + FLOOR_H / 2, z));
      addGeo(b, "cap", cylY(0.024, 0.05, x, Y1 + FLOOR_H + 0.3, z, 8));
    }
    beamCage(b, Y1);
    finishStage(b);
  }
  {
    const b = bucket();
    for (const x of XS) for (const z of ZS) {
      columnCage(b, x, z, Y2, x === XS[0]);
      addGeo(b, "column", boxAt(COL, FLOOR_H, COL, x, Y2 + FLOOR_H / 2, z));
      addGeo(b, "cap", cylY(0.024, 0.05, x, Y2 + FLOOR_H + 0.3, z, 8));
    }
    beamCage(b, Y2);
    slabMesh(b, Y3 - 0.02);
    tableForms(b, Y3);
    finishStage(b);
  }

  /* ---------- crane hook, cable and skip ---------- */
  const hook = new THREE.Group();
  const mastH = Y0 + 3 * FLOOR_H + 3.4;
  const cableLen = mastH - 4.4;
  const cableMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, cableLen, 6), base.steel);
  cableMesh.position.y = -cableLen / 2;
  cableMesh.castShadow = true;
  hook.add(cableMesh);
  const skip = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.7, 0.9), base.rust);
  skip.position.y = -cableLen - 0.35;
  skip.castShadow = true;
  hook.add(skip);
  hook.position.set(-6.0, mastH - 0.6, 6.4);
  scene.add(hook);
  disposables.push(cableMesh.geometry as THREE.BufferGeometry, skip.geometry as THREE.BufferGeometry);

  /* ---------- pour glow over the freshest slab ---------- */
  const glow = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.06, 6.7), base.glow);
  glow.position.set(0, Y1 + 0.02, 0);
  scene.add(glow);
  disposables.push(glow.geometry as THREE.BufferGeometry, base.glow);

  return {
    scene,
    stages,
    hook,
    hookBaseY: hook.position.y,
    glow,
    bounds,
    dispose: () => {
      for (const item of disposables) {
        if ((item as THREE.Material).isMaterial) (item as THREE.Material).dispose();
        else if ((item as THREE.Texture).isTexture) (item as THREE.Texture).dispose();
        else (item as THREE.BufferGeometry).dispose();
      }
      disposables.length = 0;
    },
  };
}
