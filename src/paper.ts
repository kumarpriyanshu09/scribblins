import { mixSeed, mulberry32 } from "./rng.ts";

function noise2(rng: () => number, w: number, h: number, scale: number): Float32Array {
  const gw = Math.ceil(w / scale) + 2;
  const gh = Math.ceil(h / scale) + 2;
  const grid = new Float32Array(gw * gh);
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const fx = x / scale;
      const fy = y / scale;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const sx = tx * tx * (3 - 2 * tx);
      const sy = ty * ty * (3 - 2 * ty);
      const a = grid[y0 * gw + x0]!;
      const b = grid[y0 * gw + x0 + 1]!;
      const c = grid[(y0 + 1) * gw + x0]!;
      const d = grid[(y0 + 1) * gw + x0 + 1]!;
      out[y * w + x] = a * (1 - sx) * (1 - sy) + b * sx * (1 - sy) + c * (1 - sx) * sy + d * sx * sy;
    }
  }
  return out;
}

export function drawPaper(ctx: CanvasRenderingContext2D, seed: number) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const rng = mulberry32(seed);
  const base = ctx.createLinearGradient(0, 0, w * 0.2, h);
  base.addColorStop(0, "#efe2c6");
  base.addColorStop(0.5, "#e7d5b4");
  base.addColorStop(1, "#ddc8a0");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const n1 = noise2(rng, w, h, 18);
  const n2 = noise2(rng, w, h, 7);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < w * h; i++) {
    const g = (n1[i]! - 0.5) * 18 + (n2[i]! - 0.5) * 10;
    const o = i * 4;
    d[o] = Math.max(0, Math.min(255, d[o]! + g * 0.9));
    d[o + 1] = Math.max(0, Math.min(255, d[o + 1]! + g * 0.75));
    d[o + 2] = Math.max(0, Math.min(255, d[o + 2]! + g * 0.45));
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = "rgba(90, 70, 40, 0.08)";
  ctx.lineWidth = 1;
  const step = 28 + rng() * 6;
  for (let y = 40; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + rng() * 1.5);
    ctx.lineTo(w, y + rng() * 1.5);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(160, 60, 50, 0.18)";
  ctx.beginPath();
  ctx.moveTo(w * 0.07, 0);
  ctx.lineTo(w * 0.07 + 2, h);
  ctx.stroke();

  if (rng() > 0.35) {
    ctx.fillStyle = `rgba(140, 90, 40, ${0.05 + rng() * 0.07})`;
    ctx.beginPath();
    ctx.ellipse(rng() * w, rng() * h, 40 + rng() * 70, 28 + rng() * 40, rng() * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawWood(ctx: CanvasRenderingContext2D, seed: number) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const rng = mulberry32(mixSeed(seed, 77));
  ctx.fillStyle = "#5c3b22";
  ctx.fillRect(0, 0, w, h);
  const n = noise2(rng, w, h, 12);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const grain = Math.sin(x * 0.08 + n[i]! * 6) * 12 + (n[i]! - 0.5) * 20;
      const o = i * 4;
      d[o] = 92 + grain;
      d[o + 1] = 58 + grain * 0.7;
      d[o + 2] = 32 + grain * 0.4;
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function makeTextureCanvas(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2d context");
  paint(ctx);
  return c;
}
