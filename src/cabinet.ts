import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { getAnimState, spriteBreathScale } from "./animate.ts";
import { drawCreature, makeCreatureCanvas } from "./draw/creature.ts";
import { buildFigure, disposeFigure, drawNameplate, tintFill } from "./figure.ts";
import { generateCreature } from "./generate.ts";
import { mixSeed } from "./rng.ts";
import { drawPaper, drawWood, makeTextureCanvas } from "./paper.ts";
import {
  COUNT,
  ROWS,
  SHELF,
  SPRITE_BASE_SCALE,
  boardFrontZ,
  clampToCabinet,
  creatureStandZ,
  nearestSlotIndex,
  neighborSlot,
  rowOf,
  shelfBoardY,
  shelfTopY,
  slotPose,
  swapSlotAssignments,
  wrapNeighborSlot,
  cycleSlot,
} from "./shelf.ts";
import type { Creature } from "./types.ts";

export { COLS, COUNT, ROWS } from "./shelf.ts";

const HOME_CAMERA = { x: 0, y: 2.95, z: 9.35 };
const HOME_TARGET = { x: 0, y: 2.72, z: 0.2 };
const MIN_POLAR = 0.38;
const MAX_POLAR = Math.PI * 0.52;
const MIN_DIST = 4.6;
const MAX_DIST = 16;

export type DisplayItem = {
  creature: Creature;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  sprite: THREE.Group;
  volume: THREE.Group;
  fillMats: THREE.MeshStandardMaterial[];
  nameplate: THREE.Mesh;
  nameCanvas: HTMLCanvasElement;
  nameTexture: THREE.CanvasTexture;
  shadow: THREE.Mesh;
  slot: number;
  bounce: number;
  squash: number;
  lastBoil: number;
  lastBlink: number;
  lastGlanceKey: number;
};

export type DragState = {
  itemIndex: number;
  fromSlot: number;
  grabbing: boolean;
  grabOffset: { x: number; y: number };
  dropSlot: number;
};

export type Cabinet = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  items: DisplayItem[];
  markers: THREE.Mesh[];
  pageSeed: number;
  clock: THREE.Clock;
  inspectIndex: number | null;
  hoverIndex: number | null;
  focusSlot: number | null;
  drag: DragState | null;
  pickPlane: THREE.Plane;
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

function makeShadow(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.36, 22),
    new THREE.MeshBasicMaterial({
      color: "#1a1008",
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;
  return mesh;
}

function makeMarker(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.055, 12, 40),
    new THREE.MeshBasicMaterial({
      color: "#f3d48a",
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = Math.PI / 2;
  mesh.renderOrder = 1;
  return mesh;
}

function makeNameplate(): {
  mesh: THREE.Mesh;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 56;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.16),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.renderOrder = 3;
  return { mesh, canvas, texture };
}

function rebuildItemFigure(item: DisplayItem) {
  if (item.volume.parent) item.sprite.remove(item.volume);
  disposeFigure(item.volume);
  const built = buildFigure(item.creature, item.texture);
  item.volume = built.volume;
  item.fillMats = built.fillMats;
  item.sprite.add(item.volume);
  item.nameplate.position.set(0, 0.028, built.frontZ + 0.07);
  if (!item.nameplate.parent) item.sprite.add(item.nameplate);
  const nameCtx = item.nameCanvas.getContext("2d");
  if (nameCtx) {
    drawNameplate(nameCtx, item.creature);
    item.nameTexture.needsUpdate = true;
  }
}

function makeItem(seed: number, slot: number): DisplayItem {
  const creature = generateCreature(seed);
  const canvas = makeCreatureCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d context");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  const name = makeNameplate();
  const sprite = new THREE.Group();
  sprite.rotation.order = "YZX";
  const pose = slotPose(slot);
  sprite.position.set(pose.x, pose.y, pose.z);
  const shadow = makeShadow();
  placeContact(shadow, pose.x, slot, 0.28);
  const item: DisplayItem = {
    creature,
    canvas,
    ctx,
    texture,
    sprite,
    volume: new THREE.Group(),
    fillMats: [],
    nameplate: name.mesh,
    nameCanvas: name.canvas,
    nameTexture: name.texture,
    shadow,
    slot,
    bounce: 0,
    squash: 0,
    lastBoil: -1,
    lastBlink: 0,
    lastGlanceKey: -1,
  };
  rebuildItemFigure(item);
  redrawItem(item, 0);
  return item;
}

function itemIndexFromObject(cab: Cabinet, obj: THREE.Object3D): number | null {
  let o: THREE.Object3D | null = obj;
  while (o) {
    const index = cab.items.findIndex((item) => item.sprite === o);
    if (index >= 0) return index;
    o = o.parent;
  }
  return null;
}

function placeContact(mesh: THREE.Mesh, x: number, slot: number, opacity: number) {
  const row = rowOf(slot);
  mesh.position.set(x, shelfTopY(row) + 0.014, creatureStandZ());
  const mat = mesh.material;
  if (mat instanceof THREE.MeshBasicMaterial) mat.opacity = opacity;
}

function addCabinetCarcass(scene: THREE.Scene, paper: THREE.CanvasTexture, wood: THREE.CanvasTexture) {
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 10),
    new THREE.MeshStandardMaterial({ map: paper, roughness: 0.92, metalness: 0 }),
  );
  wall.position.set(0, 3.4, boardFrontZ() - SHELF.depth - 0.38);
  scene.add(wall);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 8),
    new THREE.MeshStandardMaterial({ color: "#2a1c12", roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.2;
  scene.add(floor);

  const runnerMap = paper.clone();
  runnerMap.repeat.set(1.4, 0.22);

  for (let row = 0; row < ROWS; row++) {
    const y = shelfBoardY(row);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(SHELF.width, SHELF.thickness, SHELF.depth),
      new THREE.MeshStandardMaterial({ map: wood, roughness: 0.68, color: "#d7b08a" }),
    );
    board.position.set(0, y, SHELF.z);
    scene.add(board);

    const runner = new THREE.Mesh(
      new THREE.PlaneGeometry(SHELF.width - 0.35, SHELF.depth - 0.18),
      new THREE.MeshStandardMaterial({
        map: runnerMap,
        roughness: 0.95,
        metalness: 0,
        color: "#efe0c4",
      }),
    );
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, shelfTopY(row) + 0.004, SHELF.z + 0.02);
    scene.add(runner);
  }

  const posts = [-SHELF.postX, SHELF.postX];
  for (const x of posts) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 7.2, SHELF.depth),
      new THREE.MeshStandardMaterial({ map: wood, roughness: 0.7, color: "#c4966c" }),
    );
    post.position.set(x, 3.4, SHELF.z);
    scene.add(post);
  }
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
  scene.fog = new THREE.Fog("#1c140e", 16, 30);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(HOME_CAMERA.x, HOME_CAMERA.y, HOME_CAMERA.z);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(HOME_TARGET.x, HOME_TARGET.y, HOME_TARGET.z);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minPolarAngle = MIN_POLAR;
  controls.maxPolarAngle = MAX_POLAR;
  controls.minDistance = MIN_DIST;
  controls.maxDistance = MAX_DIST;
  controls.screenSpacePanning = true;
  controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
  controls.mouseButtons.MIDDLE = THREE.MOUSE.DOLLY;
  controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
  controls.touches.ONE = THREE.TOUCH.ROTATE;
  controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
  controls.update();

  const paper = paperTexture(mixSeed(pageSeed, 3));
  const wood = woodTexture(mixSeed(pageSeed, 9));
  addCabinetCarcass(scene, paper, wood);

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
  const rim = new THREE.DirectionalLight("#ffe6c4", 0.85);
  rim.position.set(6, 2.8, -2.5);
  scene.add(rim);

  const items: DisplayItem[] = [];
  const markers: THREE.Mesh[] = [];
  for (let i = 0; i < COUNT; i++) {
    const marker = makeMarker();
    const pose = slotPose(i);
    marker.position.set(pose.x, pose.y + 0.016, creatureStandZ());
    scene.add(marker);
    markers.push(marker);

    const item = makeItem(creatureSeedAt(pageSeed, i), i);
    scene.add(item.shadow);
    scene.add(item.sprite);
    items.push(item);
  }

  const cab: Cabinet = {
    renderer,
    scene,
    camera,
    controls,
    items,
    markers,
    pageSeed,
    clock: new THREE.Clock(),
    inspectIndex: null,
    hoverIndex: null,
    focusSlot: null,
    drag: null,
    pickPlane: new THREE.Plane(new THREE.Vector3(0, 0, 1), -creatureStandZ()),
  };
  resizeCabinet(cab);
  return cab;
}

export function hatchPage(cab: Cabinet, pageSeed: number) {
  cab.pageSeed = pageSeed;
  cab.drag = null;
  cab.hoverIndex = null;
  cab.focusSlot = null;
  cab.inspectIndex = null;
  for (let i = 0; i < cab.items.length; i++) {
    const item = cab.items[i]!;
    item.slot = i;
    item.creature = generateCreature(creatureSeedAt(pageSeed, i));
    item.lastBoil = -1;
    item.bounce = 0.08;
    item.squash = 0.06;
    rebuildItemFigure(item);
    const pose = slotPose(i);
    item.sprite.position.set(pose.x, pose.y, pose.z);
    redrawItem(item, 0);
  }
}

export function reseedIndex(cab: Cabinet, index: number, seed: number) {
  const item = cab.items[index];
  if (!item) return;
  item.creature = generateCreature(seed >>> 0);
  item.lastBoil = -1;
  item.bounce = 0.1;
  item.squash = 0.08;
  rebuildItemFigure(item);
  redrawItem(item, cab.clock.elapsedTime);
}

export function redrawItem(item: DisplayItem, time: number) {
  const anim = getAnimState(item.creature, time);
  drawCreature(item.ctx, item.creature, anim, { showLabel: false, showShadow: false, crop: "full" });
  item.texture.needsUpdate = true;
  item.lastBoil = anim.boilFrame;
  item.lastBlink = anim.blinkAmount;
  item.lastGlanceKey = Math.round(anim.glanceX * 8) + Math.round(anim.glanceY * 8) * 10;
}

function itemAtSlot(cab: Cabinet, slot: number): number {
  return cab.items.findIndex((item) => item.slot === slot);
}

export function pointerOnCabinet(cab: Cabinet, ndcX: number, ndcY: number): THREE.Vector3 | null {
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), cab.camera);
  const hit = new THREE.Vector3();
  if (!ray.ray.intersectPlane(cab.pickPlane, hit)) return null;
  const clamped = clampToCabinet(hit.x, hit.y);
  hit.x = clamped.x;
  hit.y = clamped.y;
  hit.z = creatureStandZ();
  return hit;
}

export function pickCreature(cab: Cabinet, ndcX: number, ndcY: number): number | null {
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), cab.camera);
  const hits = ray.intersectObjects(
    cab.items.map((i) => i.sprite),
    true,
  );
  if (!hits[0]) return null;
  const mouse = new THREE.Vector2(ndcX, ndcY);
  const projected = new THREE.Vector3();
  let best = hits[0]!;
  let bestD = Infinity;
  for (const hit of hits) {
    let root: THREE.Object3D | null = hit.object;
    while (root?.parent && cab.items.every((item) => item.sprite !== root)) root = root.parent;
    if (!root) continue;
    projected.copy(root.position).project(cab.camera);
    const dx = projected.x - mouse.x;
    const dy = projected.y - mouse.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = hit;
    }
  }
  return itemIndexFromObject(cab, best.object);
}

export function beginPotentialDrag(cab: Cabinet, itemIndex: number, ndcX: number, ndcY: number) {
  const item = cab.items[itemIndex];
  if (!item) return;
  const hit = pointerOnCabinet(cab, ndcX, ndcY);
  cab.drag = {
    itemIndex,
    fromSlot: item.slot,
    grabbing: false,
    grabOffset: hit
      ? { x: hit.x - item.sprite.position.x, y: hit.y - item.sprite.position.y }
      : { x: 0, y: 0 },
    dropSlot: item.slot,
  };
  cab.controls.enabled = false;
}

export function updateDrag(cab: Cabinet, ndcX: number, ndcY: number, grabbing: boolean) {
  if (!cab.drag) return;
  cab.drag.grabbing = grabbing;
  if (!grabbing) return;
  const hit = pointerOnCabinet(cab, ndcX, ndcY);
  if (!hit) return;
  const item = cab.items[cab.drag.itemIndex];
  if (!item) return;
  item.sprite.position.x = hit.x - cab.drag.grabOffset.x;
  item.sprite.position.y = hit.y - cab.drag.grabOffset.y + 0.28;
  item.sprite.position.z = creatureStandZ() + 0.22;
  cab.drag.dropSlot = nearestSlotIndex(item.sprite.position.x, item.sprite.position.y - 0.28);
}

export function endDrag(cab: Cabinet): { itemIndex: number; slot: number; grabbed: boolean } | null {
  const drag = cab.drag;
  cab.drag = null;
  cab.controls.enabled = true;
  if (!drag) return null;
  const item = cab.items[drag.itemIndex];
  if (!item) return null;
  if (!drag.grabbing) return { itemIndex: drag.itemIndex, slot: item.slot, grabbed: false };
  const slots = cab.items.map((it) => it.slot);
  const next = swapSlotAssignments(slots, drag.itemIndex, drag.dropSlot);
  for (let i = 0; i < cab.items.length; i++) cab.items[i]!.slot = next[i]!;
  item.bounce = 0.16;
  item.squash = 0.12;
  const swapped = cab.items.find((it, i) => i !== drag.itemIndex && it.slot === drag.fromSlot);
  if (swapped) {
    swapped.bounce = 0.1;
    swapped.squash = 0.07;
  }
  cab.focusSlot = item.slot;
  return { itemIndex: drag.itemIndex, slot: item.slot, grabbed: true };
}

export function cancelDrag(cab: Cabinet) {
  if (!cab.drag) return;
  cab.drag = null;
  cab.controls.enabled = true;
}

export function moveFocusedBy(cab: Cabinet, dCol: number, dRow: number, swap: boolean): number | null {
  if (cab.focusSlot === null) {
    cab.focusSlot = 0;
    if (!swap) return 0;
  }
  const from = cab.focusSlot;
  const target = swap ? neighborSlot(from, dCol, dRow) : wrapNeighborSlot(from, dCol, dRow);
  if (target === null) return cab.focusSlot;
  if (!swap) {
    cab.focusSlot = target;
    return target;
  }
  const itemIndex = itemAtSlot(cab, from);
  if (itemIndex < 0) {
    cab.focusSlot = target;
    return target;
  }
  const slots = cab.items.map((it) => it.slot);
  const next = swapSlotAssignments(slots, itemIndex, target);
  for (let i = 0; i < cab.items.length; i++) cab.items[i]!.slot = next[i]!;
  cab.items[itemIndex]!.bounce = 0.12;
  cab.items[itemIndex]!.squash = 0.08;
  const occupant = cab.items.find((it, i) => i !== itemIndex && it.slot === from);
  if (occupant) {
    occupant.bounce = 0.08;
    occupant.squash = 0.05;
  }
  cab.focusSlot = target;
  return target;
}

export function cycleFocus(cab: Cabinet, dir: number): number {
  cab.focusSlot = cycleSlot(cab.focusSlot, dir);
  return cab.focusSlot;
}

export function focusSlotOfItem(cab: Cabinet, itemIndex: number) {
  const item = cab.items[itemIndex];
  if (!item) return;
  cab.focusSlot = item.slot;
}

export function itemIndexAtFocus(cab: Cabinet): number | null {
  if (cab.focusSlot === null) return null;
  const index = itemAtSlot(cab, cab.focusSlot);
  return index >= 0 ? index : null;
}

export function resetCamera(cab: Cabinet) {
  cab.camera.position.set(HOME_CAMERA.x, HOME_CAMERA.y, HOME_CAMERA.z);
  cab.controls.target.set(HOME_TARGET.x, HOME_TARGET.y, HOME_TARGET.z);
  cab.controls.update();
}

export function nudgeCamera(cab: Cabinet, azimuth: number, polar: number, dolly: number) {
  const offset = new THREE.Vector3().subVectors(cab.camera.position, cab.controls.target);
  const spherical = new THREE.Spherical().setFromVector3(offset);
  spherical.theta += azimuth;
  spherical.phi = THREE.MathUtils.clamp(spherical.phi + polar, MIN_POLAR, MAX_POLAR);
  const nextRadius = THREE.MathUtils.clamp(spherical.radius * (1 + dolly), MIN_DIST, MAX_DIST);
  spherical.radius = nextRadius;
  offset.setFromSpherical(spherical);
  cab.camera.position.copy(cab.controls.target).add(offset);
  cab.controls.update();
}

export function frameItem(cab: Cabinet, index: number) {
  const item = cab.items[index];
  if (!item) return;
  const p = slotPose(item.slot);
  cab.controls.target.set(p.x, p.y + 0.7, p.z);
  cab.camera.position.set(p.x, p.y + 1.05, p.z + 4.1);
  cab.controls.update();
}

export function updateCabinet(cab: Cabinet) {
  const time = cab.clock.getElapsedTime();
  cab.controls.update();
  const dragging = cab.drag?.grabbing ? cab.drag.itemIndex : null;
  const dropSlot = cab.drag?.grabbing ? cab.drag.dropSlot : null;

  for (let i = 0; i < cab.items.length; i++) {
    const item = cab.items[i]!;
    const anim = getAnimState(item.creature, time);
    const breath = spriteBreathScale(item.creature, anim);
    const selected = cab.inspectIndex === i || (cab.focusSlot !== null && item.slot === cab.focusSlot);
    const hovered = cab.hoverIndex === i;
    const lifted = dragging === i;
    let base = SPRITE_BASE_SCALE;
    if (lifted) base = SPRITE_BASE_SCALE * 1.12;
    else if (cab.inspectIndex === i) base = SPRITE_BASE_SCALE * 1.1;
    else if (hovered || selected) base = SPRITE_BASE_SCALE * 1.04;
    const squash = item.squash;
    const s = base / SPRITE_BASE_SCALE;
    item.sprite.scale.setScalar(s);
    item.volume.scale.set(
      breath.x * (1 + squash * 0.45),
      breath.y * (1 - squash),
      0.5 * (breath.x + breath.y),
    );
    item.sprite.rotation.z = anim.sway * 0.35;
    tintFill(item.fillMats, lifted ? "lifted" : hovered || selected ? "hover" : "idle");
    item.squash *= 0.78;
    if (item.squash < 0.002) item.squash = 0;

    if (dragging !== i) {
      const home = slotPose(item.slot);
      item.sprite.position.x += (home.x - item.sprite.position.x) * 0.2;
      item.sprite.position.z += (home.z - item.sprite.position.z) * 0.2;
      const y = home.y + item.bounce;
      item.sprite.position.y += (y - item.sprite.position.y) * 0.24;
      item.bounce *= 0.8;
      if (Math.abs(item.bounce) < 0.001) item.bounce = 0;
    }

    const shadowSlot = dragging === i ? (dropSlot ?? item.slot) : item.slot;
    const shadowOpacity = lifted ? 0.16 : 0.3;
    placeContact(item.shadow, item.sprite.position.x, shadowSlot, shadowOpacity);
    item.shadow.scale.setScalar(lifted ? 1.15 : 1);

    const glanceKey = Math.round(anim.glanceX * 8) + Math.round(anim.glanceY * 8) * 10;
    const should =
      anim.boilFrame !== item.lastBoil ||
      (anim.blinkAmount > 0.02 && Math.abs(anim.blinkAmount - item.lastBlink) > 0.04) ||
      glanceKey !== item.lastGlanceKey;
    if (should) redrawItem(item, time);
  }

  for (let s = 0; s < cab.markers.length; s++) {
    const marker = cab.markers[s]!;
    const mat = marker.material;
    if (!(mat instanceof THREE.MeshBasicMaterial)) continue;
    const isDrop = dropSlot === s;
    const isFocus = cab.focusSlot === s;
    const hoverItem = cab.hoverIndex !== null ? cab.items[cab.hoverIndex] : null;
    const isHover = hoverItem?.slot === s;
    if (isDrop) {
      mat.opacity = 1;
      marker.scale.setScalar(1.12);
    } else if (isFocus) {
      mat.opacity = 0.95;
      marker.scale.setScalar(1.08);
    } else if (isHover) {
      mat.opacity = 0.62;
      marker.scale.setScalar(1.04);
    } else {
      mat.opacity = 0.28;
      marker.scale.setScalar(1);
    }
    mat.color.set(isDrop ? "#fff1b8" : isFocus ? "#ffd978" : "#e2c07a");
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

export function clearInspect(cab: Cabinet) {
  cab.inspectIndex = null;
}

export function setHover(cab: Cabinet, index: number | null) {
  cab.hoverIndex = index;
}
