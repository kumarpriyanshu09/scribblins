import { sampleSuperellipse } from "../ink.ts";
import type { InkPen } from "../ink.ts";
import type { Anchors, AnimState, Creature, Point } from "../types.ts";

export function bodySilhouette(creature: Creature, anchors: Anchors, anim: AnimState): Point[] {
  const squash = 1 + anim.breath * creature.personality.breathAmp * 0.4;
  return sampleSuperellipse(
    anchors.bodyCenter.x,
    anchors.bodyCenter.y,
    anchors.bodyRadiusX * (1 + creature.body.belly * 0.15) * (2 - squash),
    anchors.bodyRadiusY * squash,
    creature.body.superN,
    creature.body.harmonics,
    30,
    creature.body.lean * 0.35 + anim.sway,
  );
}

export function headSilhouette(creature: Creature, anchors: Anchors): Point[] {
  return sampleSuperellipse(
    anchors.headCenter.x,
    anchors.headCenter.y,
    anchors.headRadiusX,
    anchors.headRadiusY,
    creature.head.superN,
    creature.head.harmonics,
    26,
    creature.head.tilt + creature.body.lean * 0.2,
  );
}

export function drawShadow(pen: InkPen, anchors: Anchors, creature: Creature) {
  const w = anchors.bodyRadiusX * 1.35;
  const h = Math.max(8, anchors.bodyRadiusY * 0.12);
  pen.ctx.save();
  pen.ctx.globalAlpha *= 0.22;
  pen.fillEllipse(anchors.bodyCenter.x, anchors.ground + 4, w, h, creature.palette.ink);
  pen.ctx.restore();
}

export function drawLegs(pen: InkPen, creature: Creature, anchors: Anchors) {
  const { palette } = creature;
  const stubby = creature.body.type === "blob" || creature.body.type === "squat";
  for (let i = 0; i < 2; i++) {
    const hip = anchors.hips[i]!;
    const foot = stubby
      ? {
          x: anchors.bodyCenter.x + (i === 0 ? -1 : 1) * anchors.bodyRadiusX * 0.32,
          y: anchors.bodyCenter.y + anchors.bodyRadiusY * 0.88,
        }
      : anchors.feet[i]!;
    if (!stubby) {
      const knee: Point = {
        x: hip.x * 0.45 + foot.x * 0.55 + (i === 0 ? -4 : 4),
        y: hip.y * 0.4 + foot.y * 0.6,
      };
      pen.curve(hip, knee, foot, creature.ink.thickness * 0.95);
    }
    const fw = stubby ? 11 : 9.5;
    const fh = stubby ? 6 : 5.5;
    pen.fillEllipse(foot.x, foot.y, fw, fh, palette.fill);
    pen.strokeEllipse(foot.x, foot.y, fw, fh, creature.ink.thickness * 0.7);
  }
}

export function drawArms(pen: InkPen, creature: Creature, anchors: Anchors, anim: AnimState) {
  if (!creature.extras.arms) return;
  for (let i = 0; i < 2; i++) {
    const sh = anchors.shoulders[i]!;
    const side = i === 0 ? -1 : 1;
    const hand: Point = {
      x: sh.x + side * (18 + anim.sway * 40),
      y: sh.y + 28 + anim.breath * 4,
    };
    const mid: Point = {
      x: sh.x + side * 16,
      y: sh.y + 14,
    };
    pen.curve(sh, mid, hand, creature.ink.thickness * 0.85);
    pen.fillEllipse(hand.x, hand.y, 6, 5, creature.palette.fill);
    pen.strokeEllipse(hand.x, hand.y, 6, 5, creature.ink.thickness * 0.55);
  }
}

export function drawNeck(pen: InkPen, creature: Creature, anchors: Anchors) {
  if (creature.head.neck <= 0.005 && creature.body.type === "blob") return;
  const top = {
    x: anchors.headCenter.x,
    y: anchors.headCenter.y + anchors.headRadiusY * 0.55,
  };
  const bot = {
    x: anchors.bodyCenter.x,
    y: anchors.bodyCenter.y - anchors.bodyRadiusY * 0.55,
  };
  const w = Math.min(anchors.headRadiusX, anchors.bodyRadiusX) * 0.45;
  const pts: Point[] = [
    { x: bot.x - w, y: bot.y },
    { x: top.x - w * 0.75, y: top.y },
    { x: top.x + w * 0.75, y: top.y },
    { x: bot.x + w, y: bot.y },
  ];
  if (creature.ink.watercolor) {
    pen.watercolor(pts, creature.palette.fill, creature.palette.fillShadow);
  } else {
    pen.fillBlob(pts, creature.palette.fill);
  }
  pen.strokeBlob(pts, creature.ink.thickness * 0.75);
}

export function drawBody(pen: InkPen, creature: Creature, anchors: Anchors, anim: AnimState): Point[] {
  const pts = bodySilhouette(creature, anchors, anim);
  if (creature.ink.watercolor) {
    pen.watercolor(pts, creature.palette.fill, creature.palette.fillShadow);
  } else {
    pen.fillBlob(pts, creature.palette.fill);
  }
  if (creature.ink.hatch) {
    pen.hatchBlob(pts, creature.palette.fillShadow);
  }
  pen.strokeBlob(pts);
  return pts;
}

export function drawHead(pen: InkPen, creature: Creature, anchors: Anchors): Point[] {
  const pts = headSilhouette(creature, anchors);
  if (creature.ink.watercolor) {
    pen.watercolor(pts, creature.palette.fill, creature.palette.fillShadow);
  } else {
    pen.fillBlob(pts, creature.palette.fill);
  }
  if (creature.ink.hatch) {
    pen.hatchBlob(pts, creature.palette.fillShadow);
  }
  pen.strokeBlob(pts);
  return pts;
}
