import { assertNever } from "../never.ts";
import type { InkPen } from "../ink.ts";
import type { Frame } from "./layout.ts";
import type { Anchors, Creature, MouthStyle, Point } from "../types.ts";

function mouthAnchor(creature: Creature, anchors: Anchors): Point {
  return {
    x: anchors.headCenter.x,
    y: anchors.headCenter.y + creature.face.mouth.y * anchors.headRadiusY * 2,
  };
}

export function drawBlush(pen: InkPen, creature: Creature, anchors: Anchors, _frame: Frame) {
  if (creature.face.blush <= 0) return;
  const r = anchors.headRadiusX * 0.16 * (0.7 + creature.face.blush);
  const y = anchors.headCenter.y + creature.face.mouth.y * anchors.headRadiusY * 0.7;
  const dx = anchors.headRadiusX * 0.52;
  pen.ctx.save();
  pen.ctx.globalAlpha *= 0.35;
  pen.fillEllipse(anchors.headCenter.x - dx, y, r, r * 0.7, creature.palette.blush);
  pen.fillEllipse(anchors.headCenter.x + dx, y, r * 0.95, r * 0.68, creature.palette.blush);
  pen.ctx.restore();
}

export function drawNose(pen: InkPen, creature: Creature, anchors: Anchors, _frame: Frame) {
  const n = creature.face.nose;
  const x = anchors.headCenter.x;
  const y = anchors.headCenter.y + n.y * anchors.headRadiusY * 2;
  switch (n.style) {
    case "none":
      return;
    case "dot":
      pen.scribbleDot(x, y, 2.4, creature.palette.ink);
      return;
    case "tick":
      pen.line({ x: x - 1, y: y - 3 }, { x: x + 2, y: y + 4 }, pen.style.thickness * 0.55);
      return;
    case "l":
      pen.line({ x: x - 1, y: y - 4 }, { x: x, y: y + 4 }, pen.style.thickness * 0.6);
      pen.line({ x: x, y: y + 4 }, { x: x + 6, y: y + 3 }, pen.style.thickness * 0.55);
      return;
    default:
      assertNever(n.style);
  }
}

export function drawMouth(pen: InkPen, creature: Creature, anchors: Anchors, _frame: Frame) {
  const m = creature.face.mouth;
  const o = mouthAnchor(creature, anchors);
  const w = m.width * anchors.headRadiusX * 2;
  const style: MouthStyle = m.style;
  switch (style) {
    case "none":
      return;
    case "line":
      pen.line({ x: o.x - w, y: o.y }, { x: o.x + w, y: o.y + 1 }, pen.style.thickness * 0.8);
      return;
    case "smile":
      pen.curve(
        { x: o.x - w, y: o.y },
        { x: o.x, y: o.y + 8 + m.open * 10 },
        { x: o.x + w, y: o.y },
        pen.style.thickness * 0.85,
      );
      return;
    case "frown":
      pen.curve(
        { x: o.x - w, y: o.y + 4 },
        { x: o.x, y: o.y - 6 },
        { x: o.x + w, y: o.y + 4 },
        pen.style.thickness * 0.85,
      );
      return;
    case "o":
      pen.fillEllipse(o.x, o.y, w * 0.45, w * 0.38 * (0.7 + m.open), creature.palette.ink);
      pen.strokeEllipse(o.x, o.y, w * 0.45, w * 0.38 * (0.7 + m.open), pen.style.thickness * 0.65);
      return;
    case "cat":
      pen.curve(
        { x: o.x - w, y: o.y + 2 },
        { x: o.x, y: o.y - 2 },
        { x: o.x + w, y: o.y + 2 },
        pen.style.thickness * 0.8,
      );
      pen.line({ x: o.x, y: o.y - 1 }, { x: o.x, y: o.y + 6 }, pen.style.thickness * 0.5);
      return;
    case "w":
      pen.line({ x: o.x - w, y: o.y }, { x: o.x - w * 0.4, y: o.y + 6 }, pen.style.thickness * 0.7);
      pen.line({ x: o.x - w * 0.4, y: o.y + 6 }, { x: o.x, y: o.y }, pen.style.thickness * 0.7);
      pen.line({ x: o.x, y: o.y }, { x: o.x + w * 0.4, y: o.y + 6 }, pen.style.thickness * 0.7);
      pen.line({ x: o.x + w * 0.4, y: o.y + 6 }, { x: o.x + w, y: o.y }, pen.style.thickness * 0.7);
      return;
    case "squiggle":
      pen.curve({ x: o.x - w, y: o.y }, { x: o.x - w * 0.3, y: o.y + 7 }, { x: o.x, y: o.y }, pen.style.thickness * 0.7);
      pen.curve({ x: o.x, y: o.y }, { x: o.x + w * 0.3, y: o.y - 6 }, { x: o.x + w, y: o.y + 2 }, pen.style.thickness * 0.7);
      return;
    case "fangs": {
      pen.curve(
        { x: o.x - w, y: o.y },
        { x: o.x, y: o.y + 5 },
        { x: o.x + w, y: o.y },
        pen.style.thickness * 0.8,
      );
      const tooth = w * 0.22;
      for (const sx of [-0.4, 0.4]) {
        const tx = o.x + w * sx;
        pen.line({ x: tx - tooth * 0.4, y: o.y + 2 }, { x: tx, y: o.y + 10 + m.open * 6 }, pen.style.thickness * 0.55);
        pen.line({ x: tx, y: o.y + 10 + m.open * 6 }, { x: tx + tooth * 0.4, y: o.y + 2 }, pen.style.thickness * 0.55);
      }
      return;
    }
    default:
      assertNever(style);
  }
}
