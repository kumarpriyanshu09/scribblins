import "./style.css";
import { createCabinet, hatchPage, pickCreature, reseedIndex, resizeCabinet, updateCabinet, clearInspect } from "./cabinet.ts";
import { describeCreature } from "./generate.ts";
import { parseSeed } from "./rng.ts";
import { renderJury } from "./jury.ts";
import { getAnimState } from "./animate.ts";
import { drawCreature, makeCreatureCanvas } from "./draw/creature.ts";

const canvas = document.querySelector<HTMLCanvasElement>("#scene")!;
const seedInput = document.querySelector<HTMLInputElement>("#seed-input")!;
const inspectEl = document.querySelector<HTMLElement>("#inspect")!;
const juryEl = document.querySelector<HTMLElement>("#jury")!;
const inspectName = document.querySelector("#inspect-name")!;
const inspectSeed = document.querySelector("#inspect-seed")!;
const inspectTraits = document.querySelector("#inspect-traits")!;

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

function showInspect(index: number) {
  cab.inspectIndex = index;
  const c = cab.items[index]!.creature;
  inspectEl.hidden = false;
  inspectName.textContent = c.name;
  inspectSeed.textContent = `seed ${c.seed}`;
  inspectTraits.innerHTML = describeCreature(c)
    .map((t) => `<dt>${t.label}</dt><dd>${t.value}</dd>`)
    .join("");
}

function hideInspect() {
  clearInspect(cab);
  inspectEl.hidden = true;
}

function setView(next: "cabinet" | "jury") {
  view = next;
  writeHash(seedInput.value, view);
  juryEl.hidden = view !== "jury";
  if (view === "jury") renderJury(juryEl, parseSeed(seedInput.value));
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

canvas.addEventListener("pointerdown", (e) => {
  if (view === "jury") return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  const hit = pickCreature(cab, x, y);
  if (hit === null) hideInspect();
  else showInspect(hit);
});

window.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === "Space") {
    e.preventDefault();
    document.querySelector<HTMLButtonElement>("#btn-random")!.click();
  }
  if (e.key === "j" || e.key === "J") setView(view === "jury" ? "cabinet" : "jury");
  if (e.key === "Escape") {
    if (view === "jury") setView("cabinet");
    else hideInspect();
  }
});

window.addEventListener("resize", () => resizeCabinet(cab));
requestAnimationFrame(() => resizeCabinet(cab));

function tick() {
  if (view === "cabinet") updateCabinet(cab);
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
tick();
