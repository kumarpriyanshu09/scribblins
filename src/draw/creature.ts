import { mixSeed, mulberry32 } from "../rng.ts";
import { InkPen } from "../ink.ts";
import type { AnimState, Creature, DrawOptions } from "../types.ts";
import { CREATURE_H, CREATURE_W, frameOf, LABEL_Y_RATIO, layoutAnchors, type Frame } from "./layout.ts";
import { drawArms, drawBody, drawHead, drawLegs, drawNeck, drawShadow } from "./body.ts";
import { drawEyes, eyeBounds, placedEyes } from "./eyes.ts";
import { drawBlush, drawMouth, drawNose } from "./face.ts";
import {
  drawAccessories,
  drawAntennae,
  drawEars,
  drawHair,
  drawHorns,
  drawTail,
} from "./extras.ts";

export { CREATURE_H, CREATURE_W } from "./layout.ts";

function applyCrop(
  ctx: CanvasRenderingContext2D,
  crop: DrawOptions["crop"],
  focus: { cx: number; cy: number; s: number },
  w: number,
  h: number,
) {
  if (!crop || crop === "full") return;
  const s = Math.max(24, focus.s);
  ctx.translate(w / 2, h / 2);
  ctx.scale(Math.min(w, h) / s, Math.min(w, h) / s);
  ctx.translate(-focus.cx, -focus.cy);
}

export function drawCreature(
  ctx: CanvasRenderingContext2D,
  creature: Creature,
  anim: AnimState,
  options: DrawOptions = {},
) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  const frame: Frame = frameOf(CREATURE_W, CREATURE_H);
  const scaleX = w / CREATURE_W;
  const scaleY = h / CREATURE_H;
  ctx.scale(scaleX, scaleY);

  const anchors = layoutAnchors(creature, anim, frame);
  const placed = placedEyes(creature, anchors, frame);

  let focus = { cx: CREATURE_W / 2, cy: CREATURE_H / 2, s: CREATURE_H };
  if (options.crop === "face") {
    focus = {
      cx: anchors.headCenter.x,
      cy: anchors.headCenter.y + anchors.headRadiusY * 0.08,
      s: Math.max(anchors.headRadiusX, anchors.headRadiusY) * 2.6,
    };
  } else if (options.crop === "eyes") {
    focus = eyeBounds(placed);
    focus.s = Math.max(focus.s, 48);
  }

  ctx.save();
  applyCrop(ctx, options.crop, focus, CREATURE_W, CREATURE_H);

  const inkRng = mulberry32(mixSeed(creature.seed, 0x9e3779b9 * (anim.boilFrame + 1)));
  const pen = new InkPen(ctx, inkRng, creature.ink, creature.palette.ink);

  if (options.showShadow !== false) drawShadow(pen, anchors, creature);
  drawTail(pen, creature, anchors, anim);
  drawEars(pen, creature, anchors);
  if (creature.body.type !== "blob") {
    drawNeck(pen, creature, anchors);
    drawBody(pen, creature, anchors, anim);
  } else {
    drawBody(pen, creature, anchors, anim);
  }
  drawLegs(pen, creature, anchors);
  drawArms(pen, creature, anchors, anim);
  if (creature.body.type !== "blob") {
    drawHead(pen, creature, anchors);
  }
  drawBlush(pen, creature, anchors, frame);
  drawNose(pen, creature, anchors, frame);
  drawEyes(pen, creature, anchors, anim, frame);
  drawMouth(pen, creature, anchors, frame);
  drawHorns(pen, creature, anchors);
  drawHair(pen, creature, anchors);
  drawAntennae(pen, creature, anchors, anim);
  drawAccessories(pen, creature, anchors, placed);

  ctx.restore();

  if (options.showLabel && options.crop === "full") {
    ctx.restore();
    ctx.save();
    const label = `${creature.name}  ·  ${creature.seed}`;
    const fontSize = Math.round(h * 0.055);
    ctx.font = `${fontSize}px Caveat, cursive`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const y = h * LABEL_Y_RATIO;
    const tw = ctx.measureText(label).width;
    const padX = 10;
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = "#ead9b6";
    ctx.fillRect(w / 2 - tw / 2 - padX, y - fontSize * 0.62, tw + padX * 2, fontSize * 1.12);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = creature.palette.ink;
    ctx.fillText(label, w / 2, y);
  }

  ctx.restore();
}

export function makeCreatureCanvas(size?: { w: number; h: number }): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size?.w ?? CREATURE_W;
  canvas.height = size?.h ?? CREATURE_H;
  return canvas;
}
