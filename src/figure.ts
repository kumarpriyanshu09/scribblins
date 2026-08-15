import * as THREE from "three";
import { CREATURE_H, CREATURE_W, frameOf, GROUND_Y_RATIO, layoutAnchors } from "./draw/layout.ts";
import { assertNever } from "./never.ts";
import { SPRITE_BASE_SCALE } from "./shelf.ts";
import type { AnimState, BodyType, Creature, Harmonic, Point } from "./types.ts";

/** Rest pose so the mesh is not baked with a random breath frame. */
export const REST_ANIM: AnimState = {
  time: 0,
  breath: 0,
  blinkAmount: 0,
  glanceX: 0,
  glanceY: 0,
  sway: 0,
  boilFrame: 0,
  weight: 0,
  headBob: 0,
};

export type FigureBuild = {
  volume: THREE.Group;
  fillMats: THREE.MeshStandardMaterial[];
  /** Local +Z of the belly — used to park the name chip in front. */
  frontZ: number;
};

export function canvasToLocal(x: number, y: number): { x: number; y: number } {
  return {
    x: ((x - CREATURE_W / 2) / CREATURE_W) * SPRITE_BASE_SCALE,
    y: ((CREATURE_H * GROUND_Y_RATIO - y) / CREATURE_W) * SPRITE_BASE_SCALE,
  };
}

export function canvasLen(px: number): number {
  return (px / CREATURE_W) * SPRITE_BASE_SCALE;
}

export function localToUv(x: number, y: number): { u: number; v: number } {
  return {
    u: 0.5 + x / SPRITE_BASE_SCALE,
    v: 1 - GROUND_Y_RATIO + y / ((SPRITE_BASE_SCALE * CREATURE_H) / CREATURE_W),
  };
}

export function bodyDepthRatio(type: BodyType): number {
  switch (type) {
    case "blob":
      return 0.92;
    case "pear":
      return 0.78;
    case "squat":
      return 0.95;
    case "bean":
      return 0.7;
    case "lanky":
      return 0.7;
    case "block":
      return 0.84;
    default:
      return assertNever(type);
  }
}

/**
 * Superellipsoid matching `sampleSuperellipse` when viewed from +Z.
 * u = azimuth from +Z, v = polar from +Y.
 */
export function superellipsoidPoint(
  u: number,
  v: number,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
  n: number,
  harmonics: Harmonic[],
): { x: number; y: number; z: number } {
  const sinU = Math.sin(u);
  const cosU = Math.cos(u);
  const sinV = Math.sin(v);
  const cosV = Math.cos(v);
  const ax = Math.abs(sinU * sinV);
  const ay = Math.abs(cosV);
  const az = Math.abs(cosU * sinV);
  const m = (ax ** n + ay ** n + az ** n) ** (1 / Math.max(0.4, n));
  let r = 1 / Math.max(1e-5, m);
  const x0 = sinU * sinV;
  const y0 = cosV;
  const theta2d = Math.atan2(x0, y0) - Math.PI / 2;
  for (const h of harmonics) {
    r += h.amp * Math.cos(h.freq * theta2d + h.phase);
  }
  r = Math.max(0.55, r);
  return {
    x: cx + rx * x0 * r,
    y: cy + ry * y0 * r,
    z: cz + rz * cosU * sinV * r,
  };
}

export function superellipsoidGeometry(
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
  n: number,
  harmonics: Harmonic[],
  segU = 28,
  segV = 16,
): THREE.BufferGeometry {
  const cols = segU + 1;
  const positions = new Float32Array((segV + 1) * cols * 3);
  const uvs = new Float32Array((segV + 1) * cols * 2);
  let i = 0;
  let t = 0;
  for (let iv = 0; iv <= segV; iv++) {
    const v = (iv / segV) * Math.PI;
    for (let iu = 0; iu <= segU; iu++) {
      const u = (iu / segU) * Math.PI * 2;
      const p = superellipsoidPoint(u, v, cx, cy, cz, rx, ry, rz, n, harmonics);
      positions[i++] = p.x;
      positions[i++] = p.y;
      positions[i++] = p.z;
      const uv = localToUv(p.x, p.y);
      uvs[t++] = uv.u;
      uvs[t++] = uv.v;
    }
  }
  const indices: number[] = [];
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * cols + iu;
      const b = a + cols;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

function outlineGeometry(geo: THREE.BufferGeometry, pad: number): THREE.BufferGeometry {
  const out = geo.clone();
  const pos = out.getAttribute("position");
  const nrm = out.getAttribute("normal");
  if (!pos || !nrm) return out;
  for (let i = 0; i < pos.count; i++) {
    pos.setXYZ(
      i,
      pos.getX(i) + nrm.getX(i) * pad,
      pos.getY(i) + nrm.getY(i) * pad,
      pos.getZ(i) + nrm.getZ(i) * pad,
    );
  }
  pos.needsUpdate = true;
  return out;
}

function makeClayMaterial(
  fill: string,
  map: THREE.Texture | null,
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: fill,
    roughness: 0.92,
    metalness: 0,
    emissive: fill,
    emissiveIntensity: 0.03,
  });
  if (map) {
    mat.map = map;
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = 1;
    mat.polygonOffsetUnits = 1;
  }
  if (!map) return mat;
  mat.customProgramCacheKey = () => "scribblin-ink-clay";
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vWorldNormal;`,
      )
      .replace(
        "#include <defaultnormal_vertex>",
        `#include <defaultnormal_vertex>
vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vWorldNormal;`,
      )
      .replace(
        "#include <map_fragment>",
        `
#ifdef USE_MAP
  vec4 inkTex = texture2D(map, vMapUv);
  float front = smoothstep(-0.22, 0.62, vWorldNormal.z);
  diffuseColor.rgb = mix(diffuseColor.rgb, inkTex.rgb, inkTex.a * front);
#endif
`,
      );
  };
  return mat;
}

function addVolume(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  fill: THREE.Material,
  outline: THREE.Material,
  pad = 0.01,
) {
  const mesh = new THREE.Mesh(geo, fill);
  const shell = new THREE.Mesh(outlineGeometry(geo, pad), outline);
  parent.add(mesh, shell);
}

function addEars(
  volume: THREE.Group,
  creature: Creature,
  anchors: { headCenter: Point; headRadiusX: number; headRadiusY: number },
  clay: THREE.Material,
  outline: THREE.Material,
) {
  const e = creature.extras.ears;
  switch (e.style) {
    case "none":
      return;
    case "round":
    case "nub":
    case "point":
    case "droop": {
      const sizePx = e.size * CREATURE_W;
      for (const side of [-1, 1] as const) {
        const s = canvasLen(sizePx * (side === -1 ? 1 : 1 - e.asymmetric));
        const head = canvasToLocal(
          anchors.headCenter.x + side * anchors.headRadiusX * 0.82,
          anchors.headCenter.y - anchors.headRadiusY * 0.15,
        );
        let rx = s * 0.45;
        let ry = s * 0.55;
        let rz = s * 0.28;
        let cy = head.y + s * 0.25;
        if (e.style === "nub") {
          rx = s * 0.28;
          ry = s * 0.22;
          rz = s * 0.2;
          cy = head.y;
        } else if (e.style === "point") {
          rx = s * 0.22;
          ry = s * 0.7;
          rz = s * 0.18;
          cy = head.y + s * 0.45;
        } else if (e.style === "droop") {
          rx = s * 0.28;
          ry = s * 0.42;
          rz = s * 0.22;
          cy = head.y - s * e.droop * 0.35;
        }
        const geo = superellipsoidGeometry(head.x, cy, 0, rx, ry, rz, e.style === "point" ? 1.6 : 2.1, [], 12, 8);
        addVolume(volume, geo, clay, outline, 0.012);
      }
      return;
    }
    default:
      assertNever(e.style);
  }
}

function addHorns(
  volume: THREE.Group,
  creature: Creature,
  crown: { x: number; y: number },
  headRadiusX: number,
  clay: THREE.Material,
  outline: THREE.Material,
) {
  const h = creature.extras.horns;
  const len = canvasLen(h.length * 200);
  const addCone = (x: number, y: number, tilt: number, height: number) => {
    const geo = new THREE.ConeGeometry(Math.max(0.012, height * 0.14), height, 10);
    geo.computeVertexNormals();
    const group = new THREE.Group();
    group.position.set(x, y + height * 0.45, 0);
    group.rotation.z = -tilt;
    addVolume(group, geo, clay, outline, 0.01);
    volume.add(group);
  };
  switch (h.style) {
    case "none":
      return;
    case "unicorn":
      addCone(crown.x, crown.y, 0, len * 1.15);
      return;
    case "short":
    case "curve":
    case "antler": {
      const n = h.count;
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
        addCone(crown.x + t * canvasLen(headRadiusX) * 0.55, crown.y, t * 0.35, len * (h.style === "short" ? 0.7 : 1));
      }
      return;
    }
    default:
      assertNever(h.style);
  }
}

export function buildFigure(creature: Creature, inkMap: THREE.Texture): FigureBuild {
  const frame = frameOf(CREATURE_W, CREATURE_H);
  const anchors = layoutAnchors(creature, REST_ANIM, frame);
  const bodyC = canvasToLocal(anchors.bodyCenter.x, anchors.bodyCenter.y);
  const headC = canvasToLocal(anchors.headCenter.x, anchors.headCenter.y);
  const belly = 1 + creature.body.belly * 0.15;
  const rx = canvasLen(anchors.bodyRadiusX * belly);
  const ry = canvasLen(anchors.bodyRadiusY);
  const rz = Math.max(0.14, rx * bodyDepthRatio(creature.body.type));
  const hrx = canvasLen(anchors.headRadiusX);
  const hry = canvasLen(anchors.headRadiusY);
  const hrz = Math.max(0.09, hrx * bodyDepthRatio(creature.body.type) * 0.92);

  const paint = makeClayMaterial(creature.palette.fill, inkMap);
  const clay = makeClayMaterial(creature.palette.fill, null);
  const accent = makeClayMaterial(creature.palette.accent, null);
  const outline = new THREE.MeshBasicMaterial({
    color: creature.palette.ink,
    side: THREE.BackSide,
  });

  const volume = new THREE.Group();

  const bodyGeo = superellipsoidGeometry(
    bodyC.x,
    bodyC.y,
    0,
    rx,
    ry,
    rz,
    creature.body.superN,
    creature.body.harmonics,
  );
  addVolume(volume, bodyGeo, paint, outline);

  if (creature.body.type !== "blob") {
    const headGeo = superellipsoidGeometry(
      headC.x,
      headC.y,
      0,
      hrx,
      hry,
      hrz,
      creature.head.superN,
      creature.head.harmonics,
      24,
      14,
    );
    addVolume(volume, headGeo, paint, outline, 0.01);
    if (creature.head.neck > 0.005) {
      const top = canvasToLocal(anchors.headCenter.x, anchors.headCenter.y + anchors.headRadiusY * 0.55);
      const bot = canvasToLocal(anchors.bodyCenter.x, anchors.bodyCenter.y - anchors.bodyRadiusY * 0.55);
      const h = Math.max(0.02, top.y - bot.y);
      const neckR = Math.min(hrx, rx) * 0.38;
      const neck = new THREE.CylinderGeometry(neckR * 0.85, neckR, h, 12);
      neck.translate((top.x + bot.x) / 2, (top.y + bot.y) / 2, 0);
      neck.computeVertexNormals();
      addVolume(volume, neck, clay, outline, 0.012);
    }
  }

  const stubby = creature.body.type === "blob" || creature.body.type === "squat";
  for (let i = 0; i < 2; i++) {
    const footCanvas = stubby
      ? {
          x: anchors.bodyCenter.x + (i === 0 ? -1 : 1) * anchors.bodyRadiusX * 0.32,
          y: anchors.bodyCenter.y + anchors.bodyRadiusY * 0.88,
        }
      : anchors.feet[i]!;
    const foot = canvasToLocal(footCanvas.x, footCanvas.y);
    const fw = canvasLen(stubby ? 11 : 9.5);
    const fh = canvasLen(stubby ? 6 : 5.5);
    const footGeo = superellipsoidGeometry(foot.x, Math.max(fh * 0.55, foot.y), 0, fw, fh, fw * 0.85, 2.2, [], 12, 8);
    addVolume(volume, footGeo, clay, outline, 0.01);
  }

  addEars(volume, creature, anchors, clay, outline);
  const crown = canvasToLocal(anchors.crown.x, anchors.crown.y);
  addHorns(
    volume,
    creature,
    crown,
    anchors.headRadiusX,
    creature.extras.horns.style === "unicorn" ? accent : clay,
    outline,
  );

  volume.rotation.z = creature.body.lean * 0.35;

  return {
    volume,
    fillMats: [paint, clay, accent],
    frontZ: rz,
  };
}

export function disposeFigure(root: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    geos.add(obj.geometry);
    const mat = obj.material;
    if (Array.isArray(mat)) {
      for (const m of mat) mats.add(m);
    } else {
      mats.add(mat);
    }
  });
  root.clear();
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
}

export function tintFill(mats: THREE.MeshStandardMaterial[], mode: "lifted" | "hover" | "idle") {
  const em = mode === "lifted" ? 0.16 : mode === "hover" ? 0.07 : 0;
  for (const mat of mats) {
    mat.emissiveIntensity = 0.03 + em;
  }
}

export function drawNameplate(ctx: CanvasRenderingContext2D, creature: Creature) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);
  const label = `${creature.name}  ·  ${creature.seed}`;
  const fontSize = Math.round(h * 0.46);
  ctx.font = `${fontSize}px Caveat, cursive`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const tw = ctx.measureText(label).width;
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = "#ead9b6";
  ctx.fillRect(w / 2 - tw / 2 - 10, h * 0.14, tw + 20, h * 0.72);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = creature.palette.ink;
  ctx.fillText(label, w / 2, h / 2);
  ctx.globalAlpha = 1;
}
