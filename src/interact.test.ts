import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  cameraNudgeFromKey,
  navDelta,
  navFromKey,
  passedDragThreshold,
} from "./interact.ts";

describe("navFromKey", () => {
  it("maps arrows onto the tray grid", () => {
    assert.deepEqual(navFromKey("ArrowLeft"), "left");
    assert.deepEqual(navFromKey("ArrowRight"), "right");
    assert.deepEqual(navFromKey("ArrowUp"), "up");
    assert.deepEqual(navFromKey("ArrowDown"), "down");
    assert.equal(navFromKey("j"), null);
    assert.equal(navFromKey("a"), null);
  });

  it("moves focus by column then row", () => {
    assert.deepEqual(navDelta("left"), { dCol: -1, dRow: 0 });
    assert.deepEqual(navDelta("right"), { dCol: 1, dRow: 0 });
    assert.deepEqual(navDelta("up"), { dCol: 0, dRow: -1 });
    assert.deepEqual(navDelta("down"), { dCol: 0, dRow: 1 });
  });
});

describe("cameraNudgeFromKey", () => {
  it("uses WASD to look and -/= to zoom", () => {
    assert.ok(cameraNudgeFromKey("a")!.azimuth > 0);
    assert.ok(cameraNudgeFromKey("d")!.azimuth < 0);
    assert.ok(cameraNudgeFromKey("w")!.polar < 0);
    assert.ok(cameraNudgeFromKey("s")!.polar > 0);
    assert.ok(cameraNudgeFromKey("=")!.dolly < 0);
    assert.ok(cameraNudgeFromKey("-")!.dolly > 0);
    assert.equal(cameraNudgeFromKey("ArrowLeft"), null);
  });
});

describe("passedDragThreshold", () => {
  it("ignores tiny pointer jitter so a click can still inspect", () => {
    assert.equal(passedDragThreshold(2, 2), false);
    assert.equal(passedDragThreshold(8, 0), true);
  });
});
