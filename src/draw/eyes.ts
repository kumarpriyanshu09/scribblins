import { assertNever } from "../never.ts";
import type { InkPen } from "../ink.ts";
import { sampleQuad } from "../ink.ts";
import type { Frame } from "./layout.ts";
import type { Anchors, AnimState, Creature, Eye, EyeStyle, Point } from "../types.ts";

/** Map generated eye offsets (canvas-fraction units) into pixel space. */
export function placedEyes(
  creature: Creature,
  anchors: Anchors,
  _frame: Frame,
): { eye: Eye; x: number; y: number; rx: number; ry: number }[] {
  const sx = anchors.headRadiusX * 2;
  const sy = anchors.headRadiusY * 2;
  const iso = Math.min(sx, sy);
  return creature.face.eyes.list.map((eye) => ({
    eye,
    x: anchors.headCenter.x + eye.x * sx,
    y: anchors.headCenter.y + eye.y * sy,
    rx: eye.rx * iso,
    ry: eye.ry * iso,
  }));
}

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

function drawSpiral(pen: InkPen, x: number, y: number, r: number) {
  let px = x;
  let py = y;
  const turns = 2.4;
  const steps = 22;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const rad = r * t;
    const nx = x + Math.cos(a) * rad;
    const ny = y + Math.sin(a) * rad;
    pen.line({ x: px, y: py }, { x: nx, y: ny }, pen.style.thickness * 0.55);
    px = nx;
    py = ny;
  }
}

function drawCross(pen: InkPen, x: number, y: number, rx: number, ry: number) {
  pen.line({ x: x - rx * 0.7, y: y - ry * 0.7 }, { x: x + rx * 0.7, y: y + ry * 0.7 }, pen.style.thickness * 0.9);
  pen.line({ x: x + rx * 0.7, y: y - ry * 0.7 }, { x: x - rx * 0.7, y: y + ry * 0.7 }, pen.style.thickness * 0.9);
}

function drawButton(pen: InkPen, x: number, y: number, rx: number, ry: number, color: string) {
  pen.fillEllipse(x, y, rx, ry, color);
  pen.strokeEllipse(x, y, rx, ry, pen.style.thickness * 0.7);
  const d = Math.min(rx, ry) * 0.35;
  pen.scribbleDot(x - d, y - d * 0.2, d * 0.28, pen.color);
  pen.scribbleDot(x + d, y + d * 0.15, d * 0.28, pen.color);
}

function drawStyle(
  pen: InkPen,
  style: EyeStyle,
  x: number,
  y: number,
  rx: number,
  ry: number,
  creature: Creature,
  glanceX: number,
  glanceY: number,
  highlight: number,
) {
  const { palette } = creature;
  const px = x + clamp(glanceX * rx * 0.42, -rx * 0.45, rx * 0.45);
  const py = y + clamp(glanceY * ry * 0.38, -ry * 0.4, ry * 0.4);

  switch (style) {
    case "dot":
      pen.fillEllipse(px, py, rx * 0.55, ry * 0.55, palette.ink);
      return;
    case "cross":
      drawCross(pen, x, y, rx, ry);
      return;
    case "spiral":
      pen.fillEllipse(x, y, rx, ry, palette.sclera);
      pen.strokeEllipse(x, y, rx, ry, pen.style.thickness * 0.7);
      drawSpiral(pen, px, py, Math.min(rx, ry) * 0.72);
      return;
    case "button":
      drawButton(pen, x, y, rx, ry, palette.accent);
      return;
    case "ring":
      pen.fillEllipse(x, y, rx, ry, palette.sclera);
      pen.strokeEllipse(x, y, rx, ry, pen.style.thickness * 0.75);
      pen.strokeEllipse(px, py, rx * 0.42, ry * 0.42, pen.style.thickness * 0.85);
      highlightDot(pen, px, py, rx, highlight, palette.sclera);
      return;
    case "goat":
      pen.fillEllipse(x, y, rx, ry, palette.sclera);
      pen.strokeEllipse(x, y, rx, ry, pen.style.thickness * 0.7);
      pen.fillEllipse(px, py, rx * 0.62, ry * 0.18, palette.ink);
      pen.strokeEllipse(px, py, rx * 0.62, ry * 0.18, pen.style.thickness * 0.4);
      highlightDot(pen, px - rx * 0.15, py - ry * 0.22, rx, highlight, palette.sclera);
      return;
    case "sleepy":
    case "pupil": {
      pen.fillEllipse(x, y, rx, ry, palette.sclera);
      pen.strokeEllipse(x, y, rx, ry, pen.style.thickness * 0.72);
      const irisR = Math.min(rx, ry) * (style === "sleepy" ? 0.55 : 0.62);
      if (style === "pupil") {
        pen.fillEllipse(px, py, irisR, irisR, palette.iris);
      }
      const prx = irisR * 0.55;
      const pry = irisR * 0.62;
      pen.fillEllipse(px, py, prx, pry, palette.ink);
      highlightDot(pen, px, py, rx, highlight, palette.sclera);
      return;
    }
    default:
      assertNever(style);
  }
}

function highlightDot(
  pen: InkPen,
  px: number,
  py: number,
  rx: number,
  highlight: number,
  color: string,
) {
  const hx = px - rx * highlight * 0.55;
  const hy = py - rx * highlight * 0.5;
  pen.ctx.save();
  pen.ctx.globalAlpha *= 0.92;
  pen.fillEllipse(hx, hy, rx * 0.13, rx * 0.1, color);
  pen.ctx.restore();
}

function drawLids(
  pen: InkPen,
  x: number,
  y: number,
  rx: number,
  ry: number,
  blink: number,
  lidWeight: number,
  lashes: number,
) {
  if (blink < 0.08 && lidWeight < 0.2) return;
  const drop = Math.max(lidWeight, blink) * ry * 1.15;
  const left: Point = { x: x - rx * 1.02, y: y - ry * 0.15 };
  const right: Point = { x: x + rx * 1.02, y: y - ry * 0.12 };
  const mid: Point = { x: x, y: y - ry + drop };
  pen.curve(left, mid, right, pen.style.thickness * (1 + blink * 0.4));
  if (blink > 0.72) {
    pen.curve(
      { x: x - rx, y: y + ry * 0.15 },
      { x: x, y: y + ry * 0.55 },
      { x: x + rx, y: y + ry * 0.12 },
      pen.style.thickness * 0.9,
    );
  }
  if (lashes > 0 && blink < 0.6) {
    for (let i = 0; i < lashes; i++) {
      const t = (i + 0.5) / lashes;
      const along = sampleQuad(left, mid, right, lashes)[i]!;
      const nx = along.x + (t - 0.5) * 2;
      const ny = along.y - 5 - t;
      pen.line(along, { x: nx, y: ny }, pen.style.thickness * 0.4);
    }
  }
}

function drawBags(pen: InkPen, x: number, y: number, rx: number, ry: number) {
  pen.curve(
    { x: x - rx * 0.7, y: y + ry * 0.75 },
    { x: x, y: y + ry * 1.15 },
    { x: x + rx * 0.7, y: y + ry * 0.75 },
    pen.style.thickness * 0.45,
  );
}

function drawBrows(
  pen: InkPen,
  creature: Creature,
  placed: { x: number; y: number; rx: number; ry: number }[],
) {
  const eyes = creature.face.eyes;
  for (let i = 0; i < placed.length; i++) {
    const e = placed[i]!;
    const side = e.x < placed.reduce((s, p) => s + p.x, 0) / placed.length ? -1 : 1;
    const ang = eyes.browAngle * side;
    const lift = e.y - e.ry * (1.15 + eyes.browArc);
    const half = e.rx * 0.95 * eyes.browSpread;
    const a: Point = { x: e.x - half, y: lift + ang * 6 };
    const b: Point = { x: e.x + half, y: lift - ang * 6 };
    const c: Point = { x: e.x, y: lift - 4 - eyes.browArc * 8 };
    pen.curve(a, c, b, pen.style.thickness * 0.85);
  }
}

/**
 * Isolated eye drawer. Same Eye data + animation state → ink.
 * Iterate this file without touching body/hair generators.
 */
export function drawEyes(
  pen: InkPen,
  creature: Creature,
  anchors: Anchors,
  anim: AnimState,
  frame: Frame,
): { x: number; y: number; rx: number; ry: number }[] {
  const placed = placedEyes(creature, anchors, frame);
  const style = creature.face.eyes.style;
  const blink = anim.blinkAmount;

  for (const p of placed) {
    const open = Math.max(0.07, 1 - blink * 0.93);
    const ry = p.ry * open;
    const y = p.y + (p.ry - ry) * 0.35;

    if (blink > 0.88) {
      pen.line({ x: p.x - p.rx, y: p.y }, { x: p.x + p.rx, y: p.y + 1 }, pen.style.thickness * 1.05);
      continue;
    }

    drawStyle(pen, style, p.x, y, p.rx, ry, creature, anim.glanceX, anim.glanceY, p.eye.highlight);
    drawLids(pen, p.x, y, p.rx, ry, blink, p.eye.lidWeight, p.eye.lashes);
    if (p.eye.bags) drawBags(pen, p.x, y, p.rx, ry);
  }

  if (style !== "cross") drawBrows(pen, creature, placed);
  return placed;
}

export function eyeBounds(placed: { x: number; y: number; rx: number; ry: number }[]): {
  cx: number;
  cy: number;
  s: number;
} {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of placed) {
    minX = Math.min(minX, p.x - p.rx);
    maxX = Math.max(maxX, p.x + p.rx);
    minY = Math.min(minY, p.y - p.ry * 1.6);
    maxY = Math.max(maxY, p.y + p.ry * 1.4);
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const s = Math.max(maxX - minX, maxY - minY) * 1.45;
  return { cx, cy, s };
}
