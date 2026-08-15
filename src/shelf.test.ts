import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GROUND_Y_RATIO } from "./draw/layout.ts";
import {
  COLS,
  COUNT,
  ROWS,
  SHELF,
  SPRITE_ANCHOR_Y,
  SPRITE_BASE_SCALE,
  boardFrontZ,
  clampToCabinet,
  colOf,
  creatureStandZ,
  nearestSlotIndex,
  neighborSlot,
  rowOf,
  slotPose,
  spriteHeightAboveShelf,
  swapSlotAssignments,
  wrapNeighborSlot,
  cycleSlot,
} from "./shelf.ts";

describe("shelf layout", () => {
  it("keeps a 5×3 cabinet", () => {
    assert.equal(COUNT, COLS * ROWS);
    assert.equal(COUNT, 15);
  });

  it("anchors sprites at the drawn ground line", () => {
    assert.equal(SPRITE_ANCHOR_Y, 1 - GROUND_Y_RATIO);
  });

  it("stands creatures on the tray surface, not inside the wood volume's front face", () => {
    assert.ok(creatureStandZ() < boardFrontZ());
    assert.ok(creatureStandZ() > boardFrontZ() - SHELF.depth);
  });

  it("fits a feet-anchored sprite between shelves", () => {
    const above = spriteHeightAboveShelf(SPRITE_BASE_SCALE);
    assert.ok(above < SHELF.rowPitch - 0.2, `sprite ${above} vs pitch ${SHELF.rowPitch}`);
  });

  it("places feet on the shelf top", () => {
    for (let i = 0; i < COUNT; i++) {
      const row = rowOf(i);
      const pose = slotPose(i);
      assert.equal(pose.y, SHELF.y0 + (ROWS - 1 - row) * SHELF.rowPitch + SHELF.thickness / 2);
      assert.equal(pose.z, creatureStandZ());
    }
  });

  it("finds the slot under a pose", () => {
    for (let i = 0; i < COUNT; i++) {
      const p = slotPose(i);
      assert.equal(nearestSlotIndex(p.x, p.y), i);
    }
  });

  it("prefers the closer cubby when between columns", () => {
    const a = slotPose(1);
    const b = slotPose(2);
    const mid = (a.x + b.x) / 2 + 0.05;
    const hit = nearestSlotIndex(mid, a.y);
    assert.ok(hit === 1 || hit === 2);
  });

  it("blocks neighbor steps at the cabinet edge", () => {
    assert.equal(neighborSlot(0, -1, 0), null);
    assert.equal(neighborSlot(0, 0, -1), null);
    assert.equal(neighborSlot(COUNT - 1, 1, 0), null);
    assert.equal(neighborSlot(COUNT - 1, 0, 1), null);
    assert.equal(neighborSlot(1, 1, 0), 2);
    assert.equal(neighborSlot(1, 0, 1), 1 + COLS);
  });

  it("wraps keyboard cycling around the tray", () => {
    assert.equal(wrapNeighborSlot(0, -1, 0), COLS - 1);
    assert.equal(wrapNeighborSlot(COLS - 1, 1, 0), 0);
    assert.equal(wrapNeighborSlot(0, 0, -1), (ROWS - 1) * COLS);
  });

  it("cycles tab order across every cubby", () => {
    assert.equal(cycleSlot(null, 1), 0);
    assert.equal(cycleSlot(COUNT - 1, 1), 0);
    assert.equal(cycleSlot(0, -1), COUNT - 1);
  });

  it("clamps drags to the cabinet face", () => {
    const p = clampToCabinet(99, 99);
    assert.ok(p.x < 8);
    assert.ok(p.y < 10);
    const q = clampToCabinet(-99, -99);
    assert.ok(q.x > -8);
    assert.ok(q.y > -1);
  });
});

describe("swapSlotAssignments", () => {
  it("is a no-op on the same cubby", () => {
    const slots = [0, 1, 2];
    assert.deepEqual(swapSlotAssignments(slots, 0, 0), [0, 1, 2]);
  });

  it("moves into an empty cubby without touching others", () => {
    const slots = [0, 2, 1];
    assert.deepEqual(swapSlotAssignments(slots, 0, 4), [4, 2, 1]);
  });

  it("swaps when the target cubby is occupied", () => {
    const slots = [0, 1, 2, 3];
    assert.deepEqual(swapSlotAssignments(slots, 0, 2), [2, 1, 0, 3]);
  });

  it("does not mutate the input", () => {
    const slots = [0, 1];
    swapSlotAssignments(slots, 0, 1);
    assert.deepEqual(slots, [0, 1]);
  });
});

describe("slot indexing", () => {
  it("maps col/row of every cubby", () => {
    for (let i = 0; i < COUNT; i++) {
      assert.equal(colOf(i) + rowOf(i) * COLS, i);
    }
  });
});
