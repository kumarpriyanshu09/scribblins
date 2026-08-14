import type { Rng } from "./rng.ts";
import type { InkStyle, Point } from "./types.ts";

export function chaikin(points: Point[], closed: boolean, iterations = 1): Point[] {
  let pts = points;
  for (let n = 0; n < iterations; n++) {
    const next: Point[] = [];
    const len = pts.length;
    const count = closed ? len : len - 1;
    if (!closed) next.push(pts[0]!);
    for (let i = 0; i < count; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % len]!;
      next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      next.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    if (!closed) next.push(pts[len - 1]!);
    pts = next;
  }
  return pts;
}

export function sampleQuad(a: Point, c: Point, b: Point, n = 10): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push({
      x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    });
  }
  return pts;
}

export function sampleCubic(a: Point, c1: Point, c2: Point, b: Point, n = 12): Point[] {
  const pts: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push({
      x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
      y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y,
    });
  }
  return pts;
}

export function sampleSuperellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  n: number,
  harmonics: { freq: number; amp: number; phase: number }[],
  segments = 28,
  rot = 0,
): Point[] {
  const pts: Point[] = [];
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2 - Math.PI / 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const m = Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, 1 / n);
    let r = 1 / Math.max(0.35, m);
    for (const h of harmonics) {
      r += h.amp * Math.cos(h.freq * theta + h.phase);
    }
    r = Math.max(0.55, r);
    const lx = c * rx * r;
    const ly = s * ry * r;
    pts.push({
      x: cx + lx * cosR - ly * sinR,
      y: cy + lx * sinR + ly * cosR,
    });
  }
  return pts;
}

export function jitterPoints(points: Point[], rng: Rng, roughness: number, closed: boolean): Point[] {
  return points.map((p, i) => {
    const prev = points[(i - 1 + points.length) % points.length]!;
    const next = points[(i + 1) % points.length]!;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len;
    const py = dx / len;
    const off = (rng() - 0.5) * roughness * 2;
    const along = (rng() - 0.5) * roughness * 0.45;
    if (!closed && (i === 0 || i === points.length - 1)) {
      return { x: p.x + (rng() - 0.5) * roughness * 0.3, y: p.y + (rng() - 0.5) * roughness * 0.3 };
    }
    return { x: p.x + px * off + (dx / len) * along, y: p.y + py * off + (dy / len) * along };
  });
}

export function centroid(points: Point[]): Point {
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p.x;
    y += p.y;
  }
  const n = points.length || 1;
  return { x: x / n, y: y / n };
}

export function scaleAbout(points: Point[], origin: Point, s: number): Point[] {
  return points.map((p) => ({
    x: origin.x + (p.x - origin.x) * s,
    y: origin.y + (p.y - origin.y) * s,
  }));
}

function pathFrom(ctx: CanvasRenderingContext2D, points: Point[], closed: boolean) {
  ctx.beginPath();
  ctx.moveTo(points[0]!.x, points[0]!.y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i]!.x, points[i]!.y);
  if (closed) ctx.closePath();
}

export class InkPen {
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    private rng: Rng,
    readonly style: InkStyle,
    readonly color: string,
  ) {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
  }

  reseed(rng: Rng) {
    this.rng = rng;
  }

  private wobble(points: Point[], closed: boolean, extra = 1): Point[] {
    const j = jitterPoints(points, this.rng, this.style.roughness * extra, closed);
    return chaikin(j, closed, 1);
  }

  fillBlob(points: Point[], color: string, inset = 0.97) {
    const c = centroid(points);
    const inner = scaleAbout(this.wobble(points, true, 0.55), c, inset);
    this.ctx.fillStyle = color;
    pathFrom(this.ctx, inner, true);
    this.ctx.fill();
  }

  watercolor(points: Point[], color: string, shadow: string) {
    const c = centroid(points);
    const a = this.ctx.globalAlpha;
    this.ctx.globalAlpha = a * 0.5;
    this.fillBlob(
      points.map((p) => ({ x: p.x + 2.2, y: p.y + 1.6 })),
      shadow,
      0.98,
    );
    this.ctx.globalAlpha = a * 0.88;
    this.fillBlob(scaleAbout(points, c, 0.99), color, 0.985);
    this.ctx.globalAlpha = a;
  }

  strokeBlob(points: Point[], width = this.style.thickness) {
    const { ctx } = this;
    const passes = this.style.passes;
    const skip = new Set<number>();
    if (this.style.gaps > 0) {
      for (let g = 0; g < this.style.gaps; g++) {
        skip.add(Math.floor(this.rng() * points.length));
      }
    }
    for (let pass = 0; pass < passes; pass++) {
      const wob = this.wobble(points, true, pass === 0 ? 1 : 0.7);
      ctx.strokeStyle = this.color;
      ctx.lineWidth = width * (pass === 0 ? 1.05 : 0.62) * (0.85 + this.rng() * this.style.thicknessVar);
      ctx.beginPath();
      let drawing = false;
      for (let i = 0; i < wob.length; i++) {
        const p = wob[i]!;
        if (skip.has(i % points.length)) {
          if (drawing) ctx.stroke();
          ctx.beginPath();
          drawing = false;
          continue;
        }
        if (!drawing) {
          ctx.moveTo(p.x, p.y);
          drawing = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
      if (drawing) {
        if (skip.size === 0) ctx.closePath();
        ctx.stroke();
      }
    }
  }

  hatchBlob(points: Point[], color: string) {
    const { ctx } = this;
    const c = centroid(points);
    ctx.save();
    pathFrom(ctx, this.wobble(points, true, 0.35), true);
    ctx.clip();
    ctx.globalAlpha *= 0.42;
    const shadow = scaleAbout(
      points.map((p) => ({ x: p.x - 6, y: p.y + 8 })),
      { x: c.x - 10, y: c.y + 12 },
      0.58,
    );
    this.fillBlob(shadow, color, 0.96);
    ctx.restore();
    ctx.save();
    pathFrom(ctx, this.wobble(points, true, 0.3), true);
    ctx.clip();
    ctx.globalAlpha *= 0.2;
    const edge = c;
    for (let i = 0; i < 7; i++) {
      const p = points[Math.floor((i / 7) * points.length)]!;
      if (p.x > edge.x + 2 && p.y < edge.y - 2) continue;
      this.line(p, { x: p.x - 10 - i, y: p.y + 8 }, 0.7);
    }
    ctx.restore();
  }

  line(a: Point, b: Point, width = this.style.thickness) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const segs = Math.max(4, Math.round(len / 9));
    const pts: Point[] = [];
    const over = (this.rng() - 0.35) * 0.04 * len;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      pts.push({
        x: a.x + dx * t + (dx / len) * over * t,
        y: a.y + dy * t + (dy / len) * over * t,
      });
    }
    const wob = this.wobble(pts, false, 1);
    this.ctx.strokeStyle = this.color;
    this.ctx.lineWidth = width * (0.85 + this.rng() * this.style.thicknessVar);
    pathFrom(this.ctx, wob, false);
    this.ctx.stroke();
  }

  curve(a: Point, c: Point, b: Point, width = this.style.thickness) {
    const pts = sampleQuad(a, c, b, 10);
    const wob = this.wobble(pts, false, 1);
    this.ctx.strokeStyle = this.color;
    this.ctx.lineWidth = width * (0.85 + this.rng() * this.style.thicknessVar);
    pathFrom(this.ctx, wob, false);
    this.ctx.stroke();
  }

  fillEllipse(cx: number, cy: number, rx: number, ry: number, color: string, rot = 0) {
    const segs = rx < 16 ? 11 : 18;
    const pts = sampleSuperellipse(cx, cy, rx, ry, 2, [], segs, rot);
    if (rx < 16) {
      const j = jitterPoints(pts, this.rng, Math.max(0.35, this.style.roughness * 0.45), true);
      const c = centroid(j);
      const inner = scaleAbout(j, c, 0.98);
      this.ctx.fillStyle = color;
      pathFrom(this.ctx, inner, true);
      this.ctx.fill();
      return;
    }
    this.fillBlob(pts, color, 0.98);
  }

  strokeEllipse(cx: number, cy: number, rx: number, ry: number, width?: number, rot = 0) {
    const pts = sampleSuperellipse(cx, cy, rx, ry, 2, [], 18, rot);
    this.strokeBlob(pts, width ?? this.style.thickness * 0.75);
  }

  scribbleDot(x: number, y: number, r: number, color: string) {
    this.fillEllipse(x, y, r, r * (0.85 + this.rng() * 0.25), color);
    this.strokeEllipse(x, y, r, r * 0.9, Math.max(0.8, this.style.thickness * 0.45));
  }
}
