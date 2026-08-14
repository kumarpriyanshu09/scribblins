import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cyrb53, mixSeed, mulberry32, parseSeed } from "./rng.ts";

describe("mulberry32", () => {
  it("is deterministic for a seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 20 }, () => a());
    const seqB = Array.from({ length: 20 }, () => b());
    assert.deepEqual(seqA, seqB);
  });

  it("stays in 0..1", () => {
    const rng = mulberry32(1);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      assert.ok(v >= 0 && v < 1);
    }
  });

  it("diverges across seeds", () => {
    const a = mulberry32(1)();
    const b = mulberry32(2)();
    assert.notEqual(a, b);
  });
});

describe("cyrb53 / parseSeed", () => {
  it("hashes strings stably", () => {
    assert.equal(cyrb53("blotkin"), cyrb53("blotkin"));
    assert.notEqual(cyrb53("blotkin"), cyrb53("blotkin!"));
  });

  it("parses numeric seeds", () => {
    assert.equal(parseSeed("12345"), 12345);
  });
});

describe("mixSeed", () => {
  it("is deterministic and sensitive", () => {
    assert.equal(mixSeed(9, 3), mixSeed(9, 3));
    assert.notEqual(mixSeed(9, 3), mixSeed(9, 4));
  });
});
