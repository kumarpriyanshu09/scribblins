import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getAnimState } from "./animate.ts";
import { generateCreature } from "./generate.ts";

describe("independent animation clocks", () => {
  it("is a pure function of creature + time", () => {
    const c = generateCreature(42);
    assert.deepEqual(getAnimState(c, 3.2), getAnimState(c, 3.2));
  });

  it("does not synchronize blinks across seeds", () => {
    const a = getAnimState(generateCreature(10), 4.0);
    const b = getAnimState(generateCreature(11), 4.0);
    const sameBlink = Math.abs(a.blinkAmount - b.blinkAmount) < 1e-9 && a.blinkAmount > 0;
    const sameGlance = a.glanceX === b.glanceX && a.glanceY === b.glanceY;
    assert.equal(sameBlink && sameGlance, false);
  });

  it("boil frame cycles 0..5", () => {
    const c = generateCreature(3);
    const frames = new Set<number>();
    for (let t = 0; t < 4; t += 0.05) frames.add(getAnimState(c, t).boilFrame);
    assert.deepEqual([...frames].sort(), [0, 1, 2, 3, 4, 5]);
  });
});
