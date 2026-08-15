import "./style.css";
import {
  beginPotentialDrag,
  cancelDrag,
  clearInspect,
  createCabinet,
  cycleFocus,
  endDrag,
  focusSlotOfItem,
  frameItem,
  hatchPage,
  itemIndexAtFocus,
  moveFocusedBy,
  nudgeCamera,
  pickCreature,
  reseedIndex,
  resetCamera,
  resizeCabinet,
  setHover,
  updateCabinet,
  updateDrag,
} from "./cabinet.ts";
import { cameraNudgeFromKey, isTypingTarget, navDelta, navFromKey, passedDragThreshold } from "./interact.ts";
import { describeCreature } from "./generate.ts";
import { parseSeed } from "./rng.ts";
import { renderJury } from "./jury.ts";
import { getAnimState } from "./animate.ts";
import { drawCreature, makeCreatureCanvas } from "./draw/creature.ts";

const canvas = document.querySelector<HTMLCanvasElement>("#scene")!;
const seedInput = document.querySelector<HTMLInputElement>("#seed-input")!;
const inspectEl = document.querySelector<HTMLElement>("#inspect")!;
const juryEl = document.querySelector<HTMLElement>("#jury")!;
const helpEl = document.querySelector<HTMLElement>("#help")!;
const inspectName = document.querySelector("#inspect-name")!;
const inspectSeed = document.querySelector("#inspect-seed")!;
const inspectTraits = document.querySelector("#inspect-traits")!;
const hintEl = document.querySelector<HTMLElement>("#hint")!;

const HINT_IDLE =
  "drag a creature to move it · drag empty wood to look · arrows pick · shift+arrows scoot · wasd look · r reset · ? help";

function readHash(): { seed: string; view: "cabinet" | "jury" } {
  const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
  const seed = hash.get("s") ?? String((Math.random() * 0xffffffff) >>> 0);
  const view = hash.get("view") === "jury" ? "jury" : "cabinet";
  return { seed, view };
}

function writeHash(seed: string, view: "cabinet" | "jury") {
  const next = `#s=${encodeURIComponent(seed)}&view=${view}`;
  if (location.hash !== next) history.replaceState(null, "", next);
}

let { seed: seedText, view } = readHash();
seedInput.value = seedText;
const cab = createCabinet(canvas, parseSeed(seedText));

const heldLook = new Set<string>();
let pointerStart: { x: number; y: number; id: number } | null = null;

function ndcFromEvent(e: PointerEvent | MouseEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
    y: -(((e.clientY - rect.top) / rect.height) * 2 - 1),
  };
}

function setCursor(kind: "look" | "grab" | "grabbing") {
  canvas.classList.toggle("is-over-creature", kind === "grab");
  canvas.classList.toggle("is-grabbing", kind === "grabbing");
}

function updateHint() {
  const focused = itemIndexAtFocus(cab);
  if (focused === null) {
    hintEl.textContent = HINT_IDLE;
    canvas.setAttribute("aria-label", "Scribblin cabinet");
    return;
  }
  const c = cab.items[focused]!.creature;
  hintEl.textContent = `${c.name} · ${HINT_IDLE}`;
  canvas.setAttribute("aria-label", `Scribblin cabinet, focused on ${c.name}, seed ${c.seed}`);
}

function showInspect(index: number) {
  cab.inspectIndex = index;
  focusSlotOfItem(cab, index);
  const c = cab.items[index]!.creature;
  inspectEl.hidden = false;
  inspectName.textContent = c.name;
  inspectSeed.textContent = `seed ${c.seed}`;
  inspectTraits.innerHTML = describeCreature(c)
    .map((t) => `<dt>${t.label}</dt><dd>${t.value}</dd>`)
    .join("");
  updateHint();
}

function hideInspect() {
  clearInspect(cab);
  inspectEl.hidden = true;
  updateHint();
}

function setView(next: "cabinet" | "jury") {
  view = next;
  writeHash(seedInput.value, view);
  juryEl.hidden = view !== "jury";
  if (view === "jury") {
    hideHelp();
    renderJury(juryEl, parseSeed(seedInput.value));
  }
}

function helpOpen(): boolean {
  return !helpEl.hidden;
}

function showHelp() {
  helpEl.hidden = false;
}

function hideHelp() {
  helpEl.hidden = true;
}

function toggleHelp() {
  if (helpOpen()) hideHelp();
  else showHelp();
}

document.querySelector("#seed-form")!.addEventListener("submit", (e) => {
  e.preventDefault();
  const s = seedInput.value.trim() || String((Math.random() * 0xffffffff) >>> 0);
  seedInput.value = s;
  writeHash(s, view);
  hatchPage(cab, parseSeed(s));
  hideInspect();
  if (view === "jury") renderJury(juryEl, parseSeed(s));
});

document.querySelector("#btn-random")!.addEventListener("click", () => {
  const s = String((Math.random() * 0xffffffff) >>> 0);
  seedInput.value = s;
  writeHash(s, view);
  hatchPage(cab, parseSeed(s));
  hideInspect();
  if (view === "jury") renderJury(juryEl, parseSeed(s));
});

document.querySelector("#btn-jury")!.addEventListener("click", () => {
  setView(view === "jury" ? "cabinet" : "jury");
});

document.querySelector("#btn-close")!.addEventListener("click", hideInspect);

document.querySelector("#btn-reseed")!.addEventListener("click", () => {
  if (cab.inspectIndex === null) return;
  const seed = (Math.random() * 0xffffffff) >>> 0;
  reseedIndex(cab, cab.inspectIndex, seed);
  showInspect(cab.inspectIndex);
});

document.querySelector("#btn-export")!.addEventListener("click", () => {
  if (cab.inspectIndex === null) return;
  const item = cab.items[cab.inspectIndex]!;
  const out = makeCreatureCanvas({ w: 640, h: 800 });
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#ead9b6";
  ctx.fillRect(0, 0, 640, 800);
  drawCreature(ctx, item.creature, getAnimState(item.creature, cab.clock.elapsedTime), {
    crop: "full",
    showLabel: true,
  });
  const a = document.createElement("a");
  a.href = out.toDataURL("image/png");
  a.download = `${item.creature.name}-${item.creature.seed}.png`;
  a.click();
});

document.querySelector("#btn-help-close")?.addEventListener("click", hideHelp);

canvas.addEventListener(
  "pointerdown",
  (e) => {
    if (view === "jury" || e.button !== 0) return;
    const ndc = ndcFromEvent(e);
    const hit = pickCreature(cab, ndc.x, ndc.y);
    pointerStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
    if (hit === null) {
      setHover(cab, null);
      return;
    }
    beginPotentialDrag(cab, hit, ndc.x, ndc.y);
    focusSlotOfItem(cab, hit);
    setCursor("grab");
    canvas.focus({ preventScroll: true });
  },
  { capture: true },
);

canvas.addEventListener("pointermove", (e) => {
  if (view === "jury") return;
  const ndc = ndcFromEvent(e);
  if (cab.drag && pointerStart) {
    const grabbing = cab.drag.grabbing || passedDragThreshold(e.clientX - pointerStart.x, e.clientY - pointerStart.y);
    if (grabbing && !cab.drag.grabbing) {
      canvas.setPointerCapture(e.pointerId);
      setCursor("grabbing");
    }
    updateDrag(cab, ndc.x, ndc.y, grabbing);
    return;
  }
  const hit = pickCreature(cab, ndc.x, ndc.y);
  setHover(cab, hit);
  setCursor(hit === null ? "look" : "grab");
});

canvas.addEventListener("pointerup", (e) => {
  if (view === "jury") return;
  if (!cab.drag) {
    pointerStart = null;
    const ndc = ndcFromEvent(e);
    if (e.button === 0 && pickCreature(cab, ndc.x, ndc.y) === null) hideInspect();
    return;
  }
  const grabbed = cab.drag.grabbing;
  const result = endDrag(cab);
  pointerStart = null;
  setCursor(cab.hoverIndex === null ? "look" : "grab");
  if (!result) return;
  if (grabbed) {
    if (!inspectEl.hidden) showInspect(result.itemIndex);
    else updateHint();
    return;
  }
  showInspect(result.itemIndex);
});

canvas.addEventListener("pointercancel", () => {
  cancelDrag(cab);
  pointerStart = null;
  setCursor("look");
});

canvas.addEventListener("dblclick", (e) => {
  if (view === "jury") return;
  const ndc = ndcFromEvent(e);
  const hit = pickCreature(cab, ndc.x, ndc.y);
  if (hit === null) resetCamera(cab);
  else frameItem(cab, hit);
});

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

canvas.addEventListener("pointerleave", () => {
  if (!cab.drag) {
    setHover(cab, null);
    setCursor("look");
  }
});

window.addEventListener("keydown", (e) => {
  if (isTypingTarget(e.target)) return;

  if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
    e.preventDefault();
    if (view === "jury") return;
    toggleHelp();
    return;
  }

  if (e.code === "Space") {
    if (e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    document.querySelector<HTMLButtonElement>("#btn-random")!.click();
    return;
  }
  if (e.key === "j" || e.key === "J") {
    setView(view === "jury" ? "cabinet" : "jury");
    return;
  }
  if (e.key === "Escape") {
    if (helpOpen()) hideHelp();
    else if (view === "jury") setView("cabinet");
    else hideInspect();
    return;
  }

  if (view === "jury") return;

  if (e.key === "r" || e.key === "R") {
    e.preventDefault();
    resetCamera(cab);
    return;
  }
  if (e.key === "Enter") {
    const focused = itemIndexAtFocus(cab);
    if (focused !== null) showInspect(focused);
    else if (cab.items[0]) {
      cab.focusSlot = 0;
      showInspect(itemIndexAtFocus(cab) ?? 0);
    }
    return;
  }
  if (e.key === "Tab") {
    e.preventDefault();
    cycleFocus(cab, e.shiftKey ? -1 : 1);
    const focused = itemIndexAtFocus(cab);
    if (focused !== null) showInspect(focused);
    updateHint();
    return;
  }

  const nav = navFromKey(e.key);
  if (nav) {
    e.preventDefault();
    const delta = navDelta(nav);
    moveFocusedBy(cab, delta.dCol, delta.dRow, e.shiftKey);
    const focused = itemIndexAtFocus(cab);
    if (focused !== null && (e.shiftKey || inspectEl.hidden === false)) showInspect(focused);
    updateHint();
    return;
  }

  if (cameraNudgeFromKey(e.key)) {
    e.preventDefault();
    heldLook.add(e.key);
  }
});

window.addEventListener("keyup", (e) => {
  heldLook.delete(e.key);
});

window.addEventListener("blur", () => {
  heldLook.clear();
  cancelDrag(cab);
  pointerStart = null;
});

window.addEventListener("resize", () => resizeCabinet(cab));
requestAnimationFrame(() => resizeCabinet(cab));

function tick() {
  if (view === "cabinet") {
    for (const key of heldLook) {
      const nudge = cameraNudgeFromKey(key);
      if (nudge) nudgeCamera(cab, nudge.azimuth, nudge.polar, nudge.dolly);
    }
    updateCabinet(cab);
  }
  requestAnimationFrame(tick);
}

void document.fonts.ready.then(() => {
  hatchPage(cab, parseSeed(seedInput.value));
  juryEl.hidden = view !== "jury";
  if (view === "jury") renderJury(juryEl, parseSeed(seedInput.value));
});

hatchPage(cab, parseSeed(seedInput.value));
juryEl.hidden = view !== "jury";
if (view === "jury") renderJury(juryEl, parseSeed(seedInput.value));
updateHint();
tick();
