import { assertNever } from "../never.ts";
import type { InkPen } from "../ink.ts";
import type { Anchors, AnimState, Creature, Point } from "../types.ts";

export function drawTail(pen: InkPen, creature: Creature, anchors: Anchors, anim: AnimState) {
  const t = creature.extras.tail;
  switch (t.style) {
    case "none":
      return;
    case "stub":
      pen.curve(
        { x: anchors.bodyCenter.x + anchors.bodyRadiusX * 0.6, y: anchors.bodyCenter.y + 8 },
        { x: anchors.bodyCenter.x + anchors.bodyRadiusX * 0.9, y: anchors.bodyCenter.y + 18 },
        { x: anchors.bodyCenter.x + anchors.bodyRadiusX * 0.7, y: anchors.bodyCenter.y + 28 },
        pen.style.thickness,
      );
      return;
    case "curve":
    case "tufted": {
      const sway = anim.sway * 50;
      const a: Point = { x: anchors.bodyCenter.x + anchors.bodyRadiusX * 0.55, y: anchors.bodyCenter.y + 10 };
      const c: Point = {
        x: a.x + t.length * 180 + sway,
        y: a.y - t.length * 40,
      };
      const b: Point = { x: a.x + t.length * 90 + sway * 1.4, y: a.y + t.length * 80 };
      pen.curve(a, c, b, pen.style.thickness * 0.95);
      if (t.style === "tufted") {
        for (let i = 0; i < 4; i++) {
          pen.line(b, { x: b.x + 8 + i * 2, y: b.y + 6 - i * 4 }, pen.style.thickness * 0.45);
        }
      }
      return;
    }
    default:
      assertNever(t.style);
  }
}

export function drawEars(pen: InkPen, creature: Creature, anchors: Anchors) {
  const e = creature.extras.ears;
  switch (e.style) {
    case "none":
      return;
    case "round":
    case "nub":
    case "point":
    case "droop": {
      const size = e.size * 320;
      for (const side of [-1, 1] as const) {
        const s = size * (side === -1 ? 1 : 1 - e.asymmetric);
        const x = anchors.headCenter.x + side * anchors.headRadiusX * 0.82;
        const y = anchors.headCenter.y - anchors.headRadiusY * 0.15;
        if (e.style === "round") {
          pen.fillEllipse(x, y - s * 0.2, s * 0.45, s * 0.55, creature.palette.fill);
          pen.strokeEllipse(x, y - s * 0.2, s * 0.45, s * 0.55, pen.style.thickness * 0.7);
        } else if (e.style === "nub") {
          pen.fillEllipse(x, y, s * 0.28, s * 0.22, creature.palette.fill);
          pen.strokeEllipse(x, y, s * 0.28, s * 0.22, pen.style.thickness * 0.6);
        } else if (e.style === "point") {
          const tip: Point = { x: x + side * s * 0.15, y: y - s * 1.1 };
          const a: Point = { x: x - side * s * 0.05, y: y + s * 0.1 };
          const b: Point = { x: x + side * s * 0.35, y: y + s * 0.2 };
          pen.fillBlob([a, tip, b], creature.palette.fill);
          pen.strokeBlob([a, tip, b], pen.style.thickness * 0.7);
        } else {
          const tip: Point = { x: x + side * s * 0.4, y: y + s * e.droop * 1.4 };
          const c: Point = { x: x + side * s * 0.8, y: y + s * 0.2 };
          pen.curve({ x, y }, c, tip, pen.style.thickness * 0.9);
          pen.fillEllipse(tip.x, tip.y, s * 0.22, s * 0.18, creature.palette.fill);
          pen.strokeEllipse(tip.x, tip.y, s * 0.22, s * 0.18, pen.style.thickness * 0.55);
        }
      }
      return;
    }
    default:
      assertNever(e.style);
  }
}

export function drawHorns(pen: InkPen, creature: Creature, anchors: Anchors) {
  const h = creature.extras.horns;
  switch (h.style) {
    case "none":
      return;
    case "unicorn": {
      const tip = { x: anchors.crown.x, y: anchors.crown.y - h.length * 220 };
      pen.line({ x: anchors.crown.x - 4, y: anchors.crown.y + 4 }, tip, pen.style.thickness * 0.9);
      pen.line({ x: anchors.crown.x + 4, y: anchors.crown.y + 4 }, tip, pen.style.thickness * 0.9);
      return;
    }
    case "short":
    case "curve":
    case "antler": {
      const n = h.count;
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
        const base: Point = {
          x: anchors.crown.x + t * anchors.headRadiusX * 0.55,
          y: anchors.crown.y + 10,
        };
        const tip: Point = {
          x: base.x + t * h.length * 40,
          y: base.y - h.length * 200,
        };
        const ctrl: Point = {
          x: base.x + t * h.curve * 50,
          y: base.y - h.length * 90,
        };
        pen.curve(base, ctrl, tip, pen.style.thickness * 0.9);
        if (h.style === "antler") {
          const br: Point = { x: ctrl.x + t * 18, y: ctrl.y - 12 };
          pen.line(ctrl, br, pen.style.thickness * 0.6);
        }
      }
      return;
    }
    default:
      assertNever(h.style);
  }
}

export function drawHair(pen: InkPen, creature: Creature, anchors: Anchors) {
  const h = creature.extras.hair;
  switch (h.style) {
    case "none":
      return;
    case "tuft":
    case "wisps":
    case "spikes":
    case "scribble":
    case "mohawk": {
      const n = h.style === "mohawk" ? Math.min(h.count, 7) : h.count;
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
        const spread = h.style === "mohawk" ? 0.18 : 0.85;
        const base: Point = {
          x: anchors.crown.x + t * anchors.headRadiusX * spread,
          y: anchors.crown.y + 14,
        };
        const len = h.length * 180 * (h.style === "wisps" ? 1.3 : 1);
        const tip: Point = {
          x: base.x + t * 8,
          y: base.y - len,
        };
        if (h.style === "spikes") {
          const a = { x: base.x - 4, y: base.y };
          const b = { x: base.x + 4, y: base.y };
          pen.fillBlob([a, tip, b], creature.palette.accent);
          pen.strokeBlob([a, tip, b], pen.style.thickness * 0.6);
        } else if (h.style === "scribble") {
          const c = { x: base.x + (i % 2 === 0 ? 10 : -10), y: base.y - len * 0.5 };
          pen.curve(base, c, { x: tip.x + 6, y: tip.y + 4 }, pen.style.thickness * 0.55);
        } else {
          const c = { x: base.x + t * 14, y: base.y - len * 0.45 };
          pen.curve(base, c, tip, pen.style.thickness * (h.style === "wisps" ? 0.45 : 0.75));
        }
      }
      return;
    }
    default:
      assertNever(h.style);
  }
}

export function drawAntennae(pen: InkPen, creature: Creature, anchors: Anchors, anim: AnimState) {
  const a = creature.extras.antennae;
  if (a.count <= 0) return;
  for (let i = 0; i < a.count; i++) {
    const side = a.count === 1 ? 0 : i === 0 ? -1 : 1;
    const base: Point = {
      x: anchors.crown.x + side * anchors.headRadiusX * 0.25,
      y: anchors.crown.y + 2,
    };
    const sway = Math.sin(anim.time * 2.2 + creature.personality.swayPhase + i) * 14;
    const tip: Point = {
      x: base.x + side * 10 + sway,
      y: base.y - a.length * 200,
    };
    const c: Point = { x: base.x + sway * 0.6, y: base.y - a.length * 90 };
    pen.curve(base, c, tip, pen.style.thickness * 0.55);
    if (a.bulbs) {
      pen.fillEllipse(tip.x, tip.y, 4.5, 4.2, creature.palette.accent);
      pen.strokeEllipse(tip.x, tip.y, 4.5, 4.2, pen.style.thickness * 0.45);
    }
  }
}

export function drawAccessories(
  pen: InkPen,
  creature: Creature,
  anchors: Anchors,
  placedEyes: { x: number; y: number; rx: number; ry: number }[],
) {
  for (const acc of creature.accessories) {
    switch (acc.kind) {
      case "none":
        break;
      case "hat":
        drawHat(pen, creature, anchors, acc.hat);
        break;
      case "glasses":
        drawGlasses(pen, creature, placedEyes);
        break;
      case "patch": {
        const e = placedEyes[acc.eyeIndex] ?? placedEyes[0];
        if (e) {
          pen.fillEllipse(e.x, e.y, e.rx * 1.15, e.ry * 1.15, creature.palette.ink);
          pen.strokeEllipse(e.x, e.y, e.rx * 1.15, e.ry * 1.15, pen.style.thickness * 0.6);
          pen.line(
            { x: e.x - e.rx * 1.2, y: e.y - e.ry * 0.2 },
            { x: anchors.headCenter.x + (e.x < anchors.headCenter.x ? -1 : 1) * anchors.headRadiusX, y: e.y - 4 },
            pen.style.thickness * 0.5,
          );
        }
        break;
      }
      case "scarf": {
        const y = anchors.chin.y + 4;
        pen.curve(
          { x: anchors.headCenter.x - anchors.headRadiusX * 0.7, y },
          { x: anchors.headCenter.x, y: y + 8 },
          { x: anchors.headCenter.x + anchors.headRadiusX * 0.7, y: y + 2 },
          pen.style.thickness * 1.4,
        );
        pen.ctx.strokeStyle = creature.palette.accent;
        pen.curve(
          { x: anchors.headCenter.x + 6, y: y + 4 },
          { x: anchors.headCenter.x + 16, y: y + 28 },
          { x: anchors.headCenter.x + 8, y: y + 42 },
          pen.style.thickness * 1.1,
        );
        pen.ctx.strokeStyle = creature.palette.ink;
        break;
      }
      case "bow": {
        const x = anchors.headCenter.x + anchors.headRadiusX * 0.7;
        const y = anchors.headCenter.y - anchors.headRadiusY * 0.2;
        pen.fillEllipse(x - 7, y, 7, 5, creature.palette.accent);
        pen.fillEllipse(x + 7, y, 7, 5, creature.palette.accent);
        pen.strokeEllipse(x - 7, y, 7, 5, pen.style.thickness * 0.5);
        pen.strokeEllipse(x + 7, y, 7, 5, pen.style.thickness * 0.5);
        pen.scribbleDot(x, y, 2.2, creature.palette.ink);
        break;
      }
      default:
        assertNever(acc);
    }
  }
}

function drawHat(
  pen: InkPen,
  creature: Creature,
  anchors: Anchors,
  hat: "beanie" | "top" | "cone" | "flower",
) {
  const x = anchors.crown.x;
  const y = anchors.crown.y + 6;
  switch (hat) {
    case "beanie": {
      const pts: Point[] = [
        { x: x - anchors.headRadiusX * 0.75, y: y + 8 },
        { x: x - anchors.headRadiusX * 0.55, y: y - 18 },
        { x: x, y: y - 26 },
        { x: x + anchors.headRadiusX * 0.55, y: y - 18 },
        { x: x + anchors.headRadiusX * 0.75, y: y + 8 },
      ];
      pen.fillBlob(pts, creature.palette.accent);
      pen.strokeBlob(pts, pen.style.thickness * 0.85);
      return;
    }
    case "top": {
      pen.line(
        { x: x - anchors.headRadiusX * 0.85, y: y },
        { x: x + anchors.headRadiusX * 0.85, y: y },
        pen.style.thickness * 1.1,
      );
      const brim: Point[] = [
        { x: x - 16, y: y },
        { x: x - 14, y: y - 36 },
        { x: x + 14, y: y - 36 },
        { x: x + 16, y: y },
      ];
      pen.fillBlob(brim, creature.palette.ink);
      pen.strokeBlob(brim, pen.style.thickness * 0.7);
      return;
    }
    case "cone": {
      const pts: Point[] = [
        { x: x - 16, y: y + 4 },
        { x: x, y: y - 38 },
        { x: x + 16, y: y + 4 },
      ];
      pen.fillBlob(pts, creature.palette.accent);
      pen.strokeBlob(pts, pen.style.thickness * 0.8);
      return;
    }
    case "flower": {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        pen.fillEllipse(x + Math.cos(a) * 8, y - 10 + Math.sin(a) * 7, 5, 4, creature.palette.accent);
      }
      pen.scribbleDot(x, y - 10, 3, creature.palette.fill);
      return;
    }
    default:
      assertNever(hat);
  }
}

function drawGlasses(
  pen: InkPen,
  creature: Creature,
  placed: { x: number; y: number; rx: number; ry: number }[],
) {
  if (placed.length === 0) return;
  if (placed.length === 1) {
    const e = placed[0]!;
    pen.strokeEllipse(e.x, e.y, e.rx * 1.25, e.ry * 1.2, pen.style.thickness * 0.7);
    return;
  }
  const a = placed[0]!;
  const b = placed[1]!;
  pen.strokeEllipse(a.x, a.y, a.rx * 1.22, a.ry * 1.18, pen.style.thickness * 0.65);
  pen.strokeEllipse(b.x, b.y, b.rx * 1.22, b.ry * 1.18, pen.style.thickness * 0.65);
  pen.line({ x: a.x + a.rx * 1.15, y: a.y }, { x: b.x - b.rx * 1.15, y: b.y }, pen.style.thickness * 0.55);
  void creature;
}
