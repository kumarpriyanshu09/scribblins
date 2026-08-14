import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { getAnimState, spriteBreathScale } from "./animate.ts";
import { drawCreature, makeCreatureCanvas, CREATURE_W, CREATURE_H } from "./draw/creature.ts";
import { generateCreature } from "./generate.ts";
import { mixSeed } from "./rng.ts";
import { drawPaper, drawWood, makeTextureCanvas } from "./paper.ts";
import type { Creature } from "./types.ts";

export const COLS = 5;
export const ROWS = 3;
export const COUNT = COLS * ROWS;

export type DisplayItem = {
  creature: Creature;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  sprite: THREE.Sprite;
  lastBoil: number;
  lastBlink: number;
  lastGlanceKey: number;
};

export type Cabinet = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  items: DisplayItem[];
  pageSeed: number;
  clock: THREE.Clock;
  inspectIndex: number | null;
};

function paperTexture(seed: number): THREE.CanvasTexture {
  const c = makeTextureCanvas(1024, 768, (ctx) => drawPaper(ctx, seed));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function woodTexture(seed: number): THREE.CanvasTexture {
  const c = makeTextureCanvas(512, 256, (ctx) => drawWood(ctx, seed));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}

export function creatureSeedAt(pageSeed: number, index: number): number {
  return mixSeed(pageSeed, Math.imul(index + 1, 2654435761));
}

function makeItem(seed: number): DisplayItem {
  const creature = generateCreature(seed);
  const canvas = makeCreatureCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d context");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  const aspect = CREATURE_H / CREATURE_W;
  sprite.scale.set(1.35, 1.35 * aspect, 1);
  return {
    creature,
    canvas,
    ctx,
    texture,
    sprite,
    lastBoil: -1,
    lastBlink: 0,
    lastGlanceKey: -1,
  };
}

function shelfPosition(index: number): THREE.Vector3 {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const x = (col - (COLS - 1) / 2) * 1.55;
  const y = 0.55 + (ROWS - 1 - row) * 2.15;
  const z = 0.35;
  return new THREE.Vector3(x, y, z);
}

export function createCabinet(canvas: HTMLCanvasElement, pageSeed: number): Cabinet {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1c140e");
  scene.fog = new THREE.Fog("#1c140e", 14, 28);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 3.4, 9.2);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 3.1, 0);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.minDistance = 5;
  controls.maxDistance = 16;
  controls.update();

  const paper = paperTexture(mixSeed(pageSeed, 3));
  const wood = woodTexture(mixSeed(pageSeed, 9));

  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 10),
    new THREE.MeshStandardMaterial({ map: paper, roughness: 0.92, metalness: 0 }),
  );
  wall.position.set(0, 3.4, -0.55);
  scene.add(wall);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 8),
    new THREE.MeshStandardMaterial({ color: "#2a1c12", roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.2;
  scene.add(floor);

  for (let i = 0; i < ROWS; i++) {
    const y = 0.15 + (ROWS - 1 - i) * 2.15;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(12.4, 0.14, 1.4),
      new THREE.MeshStandardMaterial({ map: wood, roughness: 0.7 }),
    );
    board.position.set(0, y, 0.2);
    scene.add(board);
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(12.4, 0.28, 0.08),
      new THREE.MeshStandardMaterial({ map: wood, roughness: 0.7 }),
    );
    lip.position.set(0, y + 0.12, 0.86);
    scene.add(lip);
  }

  const posts = [-6.1, 6.1];
  for (const x of posts) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 7.2, 1.4),
      new THREE.MeshStandardMaterial({ map: wood, roughness: 0.7 }),
    );
    post.position.set(x, 3.4, 0.2);
    scene.add(post);
  }

  scene.add(new THREE.AmbientLight("#f0e2c4", 0.72));
  const key = new THREE.DirectionalLight("#fff4dc", 1.35);
  key.position.set(-3, 8, 6);
  scene.add(key);
  const fill = new THREE.DirectionalLight("#c8d4e8", 0.35);
  fill.position.set(4, 2, 3);
  scene.add(fill);
  const bulb = new THREE.PointLight("#ffd7a0", 6, 18, 1.6);
  bulb.position.set(0, 7.2, 2.2);
  scene.add(bulb);

  const items: DisplayItem[] = [];
  for (let i = 0; i < COUNT; i++) {
    const item = makeItem(creatureSeedAt(pageSeed, i));
    item.sprite.position.copy(shelfPosition(i));
    scene.add(item.sprite);
    items.push(item);
  }

  const cab: Cabinet = {
    renderer,
    scene,
    camera,
    controls,
    items,
    pageSeed,
    clock: new THREE.Clock(),
    inspectIndex: null,
  };
  resizeCabinet(cab);
  return cab;
}

export function hatchPage(cab: Cabinet, pageSeed: number) {
  cab.pageSeed = pageSeed;
  for (let i = 0; i < cab.items.length; i++) {
    const item = cab.items[i]!;
    item.creature = generateCreature(creatureSeedAt(pageSeed, i));
    item.lastBoil = -1;
    redrawItem(item, 0);
  }
}

export function reseedIndex(cab: Cabinet, index: number, seed: number) {
  const item = cab.items[index];
  if (!item) return;
  item.creature = generateCreature(seed >>> 0);
  item.lastBoil = -1;
  redrawItem(item, cab.clock.elapsedTime);
}

export function redrawItem(item: DisplayItem, time: number) {
  const anim = getAnimState(item.creature, time);
  drawCreature(item.ctx, item.creature, anim, { showLabel: true, crop: "full" });
  item.texture.needsUpdate = true;
  item.lastBoil = anim.boilFrame;
  item.lastBlink = anim.blinkAmount;
  item.lastGlanceKey = Math.round(anim.glanceX * 8) + Math.round(anim.glanceY * 8) * 10;
}

export function updateCabinet(cab: Cabinet) {
  const time = cab.clock.getElapsedTime();
  cab.controls.update();
  for (let i = 0; i < cab.items.length; i++) {
    const item = cab.items[i]!;
    const anim = getAnimState(item.creature, time);
    const scale = spriteBreathScale(item.creature, anim);
    const aspect = CREATURE_H / CREATURE_W;
    const base = cab.inspectIndex === i ? 1.7 : 1.35;
    item.sprite.scale.set(base * scale.x, base * aspect * scale.y, 1);
    item.sprite.material.rotation = anim.sway * 0.35;
    const glanceKey = Math.round(anim.glanceX * 8) + Math.round(anim.glanceY * 8) * 10;
    const should =
      anim.boilFrame !== item.lastBoil ||
      (anim.blinkAmount > 0.02 && Math.abs(anim.blinkAmount - item.lastBlink) > 0.04) ||
      glanceKey !== item.lastGlanceKey;
    if (should) redrawItem(item, time);
  }
  if (cab.inspectIndex !== null) {
    const target = cab.items[cab.inspectIndex]!.sprite.position;
    cab.camera.position.lerp(new THREE.Vector3(target.x, target.y + 0.4, target.z + 3.2), 0.06);
    cab.controls.target.lerp(new THREE.Vector3(target.x, target.y + 0.3, target.z), 0.08);
  }
  cab.renderer.render(cab.scene, cab.camera);
}

export function resizeCabinet(cab: Cabinet) {
  const canvas = cab.renderer.domElement;
  const w = canvas.clientWidth || innerWidth;
  const h = canvas.clientHeight || innerHeight;
  cab.camera.aspect = w / h;
  cab.camera.updateProjectionMatrix();
  cab.renderer.setSize(w, h, false);
}

export function pickCreature(cab: Cabinet, ndcX: number, ndcY: number): number | null {
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), cab.camera);
  const hits = ray.intersectObjects(cab.items.map((i) => i.sprite));
  if (!hits[0]) return null;
  return cab.items.findIndex((i) => i.sprite === hits[0]!.object);
}

export function clearInspect(cab: Cabinet) {
  cab.inspectIndex = null;
  cab.controls.target.set(0, 3.1, 0);
}
