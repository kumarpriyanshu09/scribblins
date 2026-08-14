import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateCreature, generateEyes } from "./generate.ts";
import { mulberry32 } from "./rng.ts";

describe("generateCreature", () => {
  it("same seed → identical params", () => {
    const a = generateCreature(2088277953);
    const b = generateCreature(2088277953);
    assert.deepEqual(a, b);
  });

  it("different seeds diverge", () => {
    const a = generateCreature(1);
    const b = generateCreature(2);
    assert.notDeepEqual(a, b);
  });

  it("hides hair under hats so tags match the picture", () => {
    let found = false;
    for (let i = 0; i < 400; i++) {
      const c = generateCreature(8000 + i);
      const hat = c.accessories.some((a) => a.kind === "hat");
      if (!hat) continue;
      found = true;
      assert.equal(c.extras.hair.style, "none");
      assert.equal(c.extras.antennae.count, 0);
    }
    assert.equal(found, true);
  });

  it("covers body types across a crowd", () => {
    const types = new Set<string>();
    const eyes = new Set<string>();
    for (let i = 0; i < 80; i++) {
      const c = generateCreature(1000 + i * 97);
      types.add(c.body.type);
      eyes.add(c.face.eyes.style);
      assert.ok(c.face.eyes.count >= 1 && c.face.eyes.count <= 3);
    }
    assert.ok(types.size >= 5, `only ${[...types]}`);
    assert.ok(eyes.size >= 5, `only ${[...eyes]}`);
  });
});

describe("generateEyes (isolated)", () => {
  it("is a pure function of rng + head", () => {
    const head = generateCreature(9).head;
    const a = generateEyes(mulberry32(77), head);
    const b = generateEyes(mulberry32(77), head);
    assert.deepEqual(a, b);
  });
});
