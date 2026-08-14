import { getAnimState } from "./animate.ts";
import { drawCreature, makeCreatureCanvas } from "./draw/creature.ts";
import { describeCreature, generateCreature } from "./generate.ts";
import { creatureSeedAt } from "./cabinet.ts";

const CROPS = ["full", "face", "eyes"] as const;

export function renderJury(root: HTMLElement, pageSeed: number, time = 1.25) {
  root.innerHTML = "";
  const header = document.createElement("div");
  header.className = "jury-head";
  header.innerHTML = `<h2>Jury board</h2><p>full · face · eyes — same seed, isolated crops. Critics look here.</p>`;
  root.append(header);
  const grid = document.createElement("div");
  grid.className = "jury-grid";
  for (let i = 0; i < 6; i++) {
    const seed = creatureSeedAt(pageSeed, i);
    const creature = generateCreature(seed);
    const anim = getAnimState(creature, time);
    const card = document.createElement("article");
    card.className = "jury-card";
    const title = document.createElement("h3");
    title.textContent = `${creature.name}  ·  ${seed}`;
    card.append(title);
    const row = document.createElement("div");
    row.className = "jury-crops";
    for (const crop of CROPS) {
      const wrap = document.createElement("figure");
      const canvas = makeCreatureCanvas(crop === "full" ? { w: 240, h: 300 } : { w: 240, h: 240 });
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ead9b6";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawCreature(ctx, creature, anim, { crop, showLabel: crop === "full" });
      const cap = document.createElement("figcaption");
      cap.textContent = crop;
      wrap.append(canvas, cap);
      row.append(wrap);
    }
    const traits = document.createElement("p");
    traits.className = "jury-traits";
    traits.textContent = describeCreature(creature)
      .map((t) => `${t.label}: ${t.value}`)
      .join(" · ");
    card.append(row, traits);
    grid.append(card);
  }
  root.append(grid);
}
