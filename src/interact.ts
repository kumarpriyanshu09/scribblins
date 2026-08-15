import { assertNever } from "./never.ts";

export const DRAG_THRESHOLD_PX = 8;

export type NavDir = "left" | "right" | "up" | "down";

export function navDelta(dir: NavDir): { dCol: number; dRow: number } {
  switch (dir) {
    case "left":
      return { dCol: -1, dRow: 0 };
    case "right":
      return { dCol: 1, dRow: 0 };
    case "up":
      return { dCol: 0, dRow: -1 };
    case "down":
      return { dCol: 0, dRow: 1 };
    default:
      return assertNever(dir);
  }
}

export function navFromKey(key: string): NavDir | null {
  switch (key) {
    case "ArrowLeft":
      return "left";
    case "ArrowRight":
      return "right";
    case "ArrowUp":
      return "up";
    case "ArrowDown":
      return "down";
    default:
      return null;
  }
}

export type CameraNudge = { azimuth: number; polar: number; dolly: number };

export function cameraNudgeFromKey(key: string): CameraNudge | null {
  const step = 0.045;
  const zoom = 0.06;
  switch (key) {
    case "a":
    case "A":
      return { azimuth: step, polar: 0, dolly: 0 };
    case "d":
    case "D":
      return { azimuth: -step, polar: 0, dolly: 0 };
    case "w":
    case "W":
      return { azimuth: 0, polar: -step, dolly: 0 };
    case "s":
    case "S":
      return { azimuth: 0, polar: step, dolly: 0 };
    case "=":
    case "+":
      return { azimuth: 0, polar: 0, dolly: -zoom };
    case "-":
    case "_":
      return { azimuth: 0, polar: 0, dolly: zoom };
    default:
      return null;
  }
}

export function passedDragThreshold(dx: number, dy: number, threshold = DRAG_THRESHOLD_PX): boolean {
  return dx * dx + dy * dy >= threshold * threshold;
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLSelectElement) return true;
  return target.isContentEditable;
}
