import { GROUND_Y_RATIO } from "./draw/layout.ts";

/** Matches CREATURE_H / CREATURE_W so shelf spacing can stay canvas-free. */
const SPRITE_ASPECT = 400 / 320;

export const COLS = 5;
export const ROWS = 3;
export const COUNT = COLS * ROWS;

export const SHELF = {
  width: 12.4,
  thickness: 0.1,
  depth: 1.18,
  z: 0.16,
  y0: 0.34,
  rowPitch: 2.28,
  colPitch: 1.58,
  postX: 6.12,
} as const;

export const SPRITE_BASE_SCALE = 1.22;

/** THREE.Sprite.center Y — canvas ground line sits on the shelf top. */
export const SPRITE_ANCHOR_Y = 1 - GROUND_Y_RATIO;

export type Vec2 = { x: number; y: number };
export type Vec3 = { x: number; y: number; z: number };

export function colOf(index: number): number {
  return index % COLS;
}

export function rowOf(index: number): number {
  return Math.floor(index / COLS);
}

export function slotIndex(col: number, row: number): number {
  return row * COLS + col;
}

export function shelfBoardY(row: number): number {
  return SHELF.y0 + (ROWS - 1 - row) * SHELF.rowPitch;
}

export function shelfTopY(row: number): number {
  return shelfBoardY(row) + SHELF.thickness / 2;
}

export function boardFrontZ(): number {
  return SHELF.z + SHELF.depth / 2;
}

/** Stand just in front of the tray so ink is never inside the wood volume. */
export function creatureStandZ(): number {
  return boardFrontZ() + 0.07;
}

export function slotX(col: number): number {
  return (col - (COLS - 1) / 2) * SHELF.colPitch;
}

export function slotPose(index: number): Vec3 {
  const col = colOf(index);
  const row = rowOf(index);
  return {
    x: slotX(col),
    y: shelfTopY(row),
    z: creatureStandZ(),
  };
}

export function nearestSlotIndex(x: number, y: number): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < COUNT; i++) {
    const p = slotPose(i);
    const dx = x - p.x;
    const dy = y - p.y;
    const d = dx * dx + dy * dy * 0.72;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

export function neighborSlot(index: number, dCol: number, dRow: number): number | null {
  const col = colOf(index) + dCol;
  const row = rowOf(index) + dRow;
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return slotIndex(col, row);
}

export function wrapNeighborSlot(index: number, dCol: number, dRow: number): number {
  const col = ((colOf(index) + dCol) % COLS + COLS) % COLS;
  const row = ((rowOf(index) + dRow) % ROWS + ROWS) % ROWS;
  return slotIndex(col, row);
}

export function cycleSlot(index: number | null, dir: number): number {
  const from = index ?? (dir >= 0 ? -1 : 0);
  return ((from + dir) % COUNT + COUNT) % COUNT;
}

export function clampToCabinet(x: number, y: number): Vec2 {
  const maxX = SHELF.width / 2 - 0.55;
  const minY = shelfTopY(ROWS - 1) - 0.25;
  const maxY = shelfTopY(0) + 1.7;
  return {
    x: Math.min(maxX, Math.max(-maxX, x)),
    y: Math.min(maxY, Math.max(minY, y)),
  };
}

export function spriteWorldHeight(scale = SPRITE_BASE_SCALE): number {
  return scale * SPRITE_ASPECT;
}

/** Height of ink above the shelf when the sprite is feet-anchored. */
export function spriteHeightAboveShelf(scale = SPRITE_BASE_SCALE): number {
  return spriteWorldHeight(scale) * GROUND_Y_RATIO;
}

/**
 * Swap cubbies. `slots[i]` is the tray index occupied by item `i`.
 * Dropping onto an occupied cubby swaps the two beasts.
 */
export function swapSlotAssignments(slots: number[], itemIndex: number, targetSlot: number): number[] {
  const next = slots.slice();
  const from = next[itemIndex];
  if (from === undefined || from === targetSlot) return next;
  const occupant = next.findIndex((slot, i) => slot === targetSlot && i !== itemIndex);
  next[itemIndex] = targetSlot;
  if (occupant >= 0) next[occupant] = from;
  return next;
}
