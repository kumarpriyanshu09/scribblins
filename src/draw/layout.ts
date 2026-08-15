import { assertNever } from "../never.ts";
import type { Anchors, AnimState, Creature, Point } from "../types.ts";

/** Drawn feet sit this far down the creature canvas (0 = top). */
export const GROUND_Y_RATIO = 0.875;
export const LABEL_Y_RATIO = 0.86;
export const CREATURE_W = 320;
export const CREATURE_H = 400;

export type Frame = {
  w: number;
  h: number;
  cx: number;
  ground: number;
};

export function frameOf(w: number, h: number): Frame {
  return { w, h, cx: w / 2, ground: h * GROUND_Y_RATIO };
}

function rot(p: Point, origin: Point, a: number): Point {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const x = p.x - origin.x;
  const y = p.y - origin.y;
  return { x: origin.x + x * c - y * s, y: origin.y + x * s + y * c };
}

export function layoutAnchors(creature: Creature, anim: AnimState, frame: Frame): Anchors {
  const { body, head } = creature;
  const bw = body.width * frame.w;
  const bh = body.height * frame.h;
  const hw = head.width * frame.w;
  const hh = head.height * frame.h;
  const lean = body.lean + anim.sway + anim.weight * 0.03;

  let bodyCy: number;
  let headCy: number;
  switch (body.type) {
    case "blob":
      bodyCy = frame.ground - bh * 0.46;
      headCy = bodyCy - bh * 0.04 - anim.headBob * 4;
      break;
    case "pear":
      bodyCy = frame.ground - bh * 0.42;
      headCy = bodyCy - bh * 0.35 - hh * (0.38 - head.overlap) - head.neck * frame.h - anim.headBob * 5;
      break;
    case "squat":
      bodyCy = frame.ground - bh * 0.48;
      headCy = bodyCy - bh * 0.28 - hh * (0.35 - head.overlap) - anim.headBob * 3;
      break;
    case "bean":
      bodyCy = frame.ground - bh * 0.48;
      headCy = bodyCy - bh * 0.38 - hh * (0.3 - head.overlap) - anim.headBob * 4;
      break;
    case "lanky":
      bodyCy = frame.ground - bh * 0.48;
      headCy = bodyCy - bh * 0.55 - hh * (0.4 - head.overlap) - head.neck * frame.h - anim.headBob * 6;
      break;
    case "block":
      bodyCy = frame.ground - bh * 0.5;
      headCy = bodyCy - bh * 0.48 - hh * (0.38 - head.overlap) - anim.headBob * 3;
      break;
    default:
      return assertNever(body.type);
  }

  const bodyCenter: Point = { x: frame.cx + head.offsetX * frame.w * 0.2, y: bodyCy };
  const headCenter: Point = {
    x: frame.cx + head.offsetX * frame.w + anim.glanceX * 2.2,
    y: headCy,
  };

  const origin: Point = { x: frame.cx, y: frame.ground };
  const tilt = lean;
  const bc = rot(bodyCenter, origin, tilt);
  const hc = rot(headCenter, origin, tilt + head.tilt * 0.35);

  const hipSpan = bw * 0.28;
  const footSpan = bw * 0.32;
  const weight = anim.weight;
  const feet: [Point, Point] = [
    rot({ x: frame.cx - footSpan, y: frame.ground + Math.max(0, -weight) * 2.5 }, origin, tilt * 0.25),
    rot({ x: frame.cx + footSpan, y: frame.ground + Math.max(0, weight) * 2.5 }, origin, tilt * 0.25),
  ];
  const hips: [Point, Point] = [
    rot({ x: bodyCenter.x - hipSpan, y: bodyCenter.y + bh * 0.32 }, origin, tilt),
    rot({ x: bodyCenter.x + hipSpan, y: bodyCenter.y + bh * 0.32 }, origin, tilt),
  ];
  const shoulders: [Point, Point] = [
    rot({ x: bodyCenter.x - bw * 0.38, y: bodyCenter.y - bh * 0.18 }, origin, tilt),
    rot({ x: bodyCenter.x + bw * 0.38, y: bodyCenter.y - bh * 0.18 }, origin, tilt),
  ];
  const crown = { x: hc.x, y: hc.y - hh * 0.5 };
  const chin = { x: hc.x, y: hc.y + hh * 0.48 };

  return {
    bodyCenter: bc,
    headCenter: hc,
    crown,
    chin,
    hips,
    shoulders,
    feet,
    bodyRadiusX: bw / 2,
    bodyRadiusY: bh / 2,
    headRadiusX: hw / 2,
    headRadiusY: hh / 2,
    ground: frame.ground,
  };
}

export function faceFocus(anchors: Anchors): { cx: number; cy: number; s: number } {
  return {
    cx: anchors.headCenter.x,
    cy: anchors.headCenter.y + anchors.headRadiusY * 0.05,
    s: Math.max(anchors.headRadiusX, anchors.headRadiusY) * 2.35,
  };
}

export function eyesFocus(anchors: Anchors, creature: Creature): { cx: number; cy: number; s: number } {
  const eyes = creature.face.eyes.list;
  let x = 0;
  let y = 0;
  for (const e of eyes) {
    x += anchors.headCenter.x + e.x * 320;
    y += anchors.headCenter.y + (e.y + creature.face.featureY) * 400;
  }
  const n = eyes.length || 1;
  const maxR = Math.max(...eyes.map((e) => e.rx), 0.04);
  return { cx: x / n, cy: y / n, s: maxR * 320 * 6.5 };
}
