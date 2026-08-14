import { mixSeed, mulberry32 } from "./rng.ts";
import type { AnimState, BodyType, Creature, Personality } from "./types.ts";
import { assertNever } from "./never.ts";

function hashDir(index: number, salt: number): number {
  const rng = mulberry32(mixSeed(index + 1, salt));
  const mode = rng();
  if (mode < 0.22) return 0;
  if (mode < 0.55) return rng() < 0.5 ? -0.85 : 0.85;
  return (rng() * 2 - 1) * 0.7;
}

function hashDirY(index: number, salt: number): number {
  const rng = mulberry32(mixSeed(index + 17, salt));
  if (rng() < 0.55) return 0;
  return (rng() * 2 - 1) * 0.4;
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function saccade(
  time: number,
  interval: number,
  phase: number,
  hold: number,
  salt: number,
  axis: "x" | "y",
): number {
  const t = time + phase;
  const i = Math.floor(t / interval);
  const local = t - i * interval;
  const from = axis === "x" ? hashDir(i, salt) : hashDirY(i, salt);
  const to = axis === "x" ? hashDir(i + 1, salt) : hashDirY(i + 1, salt);
  const saccadeDur = (1 - hold) * interval;
  const holdDur = interval - saccadeDur;
  if (local < holdDur) return from;
  const u = easeInOut((local - holdDur) / Math.max(0.04, saccadeDur));
  return from + (to - from) * u;
}

function blinkEnvelope(time: number, p: Personality): number {
  const t = time + p.blinkPhase;
  const cycle = Math.floor(t / p.blinkInterval);
  let local = t - cycle * p.blinkInterval;
  const dur = p.blinkDuration;
  if (p.doubleBlink && cycle % 7 === 0) {
    if (local < dur) {
      const u = local / dur;
      return u < 0.45 ? u / 0.45 : 1 - (u - 0.45) / 0.55;
    }
    local -= dur + 0.09;
    if (local < 0 || local > dur * 0.85) return 0;
    const u = local / (dur * 0.85);
    return u < 0.45 ? u / 0.45 : 1 - (u - 0.45) / 0.55;
  }
  if (local > dur) return 0;
  const u = local / dur;
  return u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6;
}

export function bodyMotion(type: BodyType): {
  squashX: number;
  squashY: number;
  sway: number;
  headBob: number;
} {
  switch (type) {
    case "blob":
      return { squashX: 1, squashY: 1.15, sway: 0.03, headBob: 0.25 };
    case "pear":
      return { squashX: 0.45, squashY: 0.7, sway: 0.02, headBob: 1 };
    case "squat":
      return { squashX: 0.7, squashY: 1.25, sway: 0.015, headBob: 0.2 };
    case "bean":
      return { squashX: 0.5, squashY: 0.6, sway: 0.08, headBob: 0.55 };
    case "lanky":
      return { squashX: 0.35, squashY: 0.45, sway: 0.1, headBob: 0.7 };
    case "block":
      return { squashX: 0.25, squashY: 0.35, sway: 0.008, headBob: 0.15 };
    default:
      return assertNever(type);
  }
}

export function getAnimState(creature: Creature, time: number): AnimState {
  const p = creature.personality;
  const motion = bodyMotion(creature.body.type);
  const breath = Math.sin(time * p.breathSpeed + p.breathPhase);
  const salt = creature.seed;
  return {
    time,
    breath,
    blinkAmount: blinkEnvelope(time, p),
    glanceX: saccade(time, p.glanceInterval, p.glancePhase, p.glanceHold, salt, "x"),
    glanceY: saccade(time, p.glanceInterval * 1.17, p.glancePhase + 2.1, p.glanceHold, mixSeed(salt, 99), "y"),
    sway: Math.sin(time * p.swaySpeed + p.swayPhase) * motion.sway,
    boilFrame: Math.floor(time * p.boilSpeed + p.boilPhase) % 6,
    weight: Math.sin(time * p.swaySpeed * 0.65 + p.swayPhase + 1.2),
    headBob: breath * motion.headBob,
  };
}

export function spriteBreathScale(creature: Creature, anim: AnimState): { x: number; y: number } {
  const motion = bodyMotion(creature.body.type);
  const a = creature.personality.breathAmp;
  return {
    x: 1 + anim.breath * a * motion.squashX,
    y: 1 - anim.breath * a * motion.squashY,
  };
}
