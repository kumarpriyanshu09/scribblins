import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as THREE from "three";
import { SPRITE_BASE_SCALE } from "./shelf.ts";
import { CREATURE_H, CREATURE_W, GROUND_Y_RATIO } from "./draw/layout.ts";
import { generateCreature } from "./generate.ts";
import {
  bodyDepthRatio,
  buildFigure,
  canvasLen,
  canvasToLocal,
  disposeFigure,
  localToUv,
  superellipsoidGeometry,
  superellipsoidPoint,
} from "./figure.ts";

function inkMap(): THREE.DataTexture {
  const map = new THREE.DataTexture(new Uint8Array([255, 220, 180, 255]), 1, 1);
  map.needsUpdate = true;
  return map;
}

function boundsOf(root: THREE.Object3D): THREE.Box3 {
  return new THREE.Box3().setFromObject(root);
}

describe("superellipsoidPoint", () => {
  it("places the n=2 equator front on +Z", () => {
    const p = superellipsoidPoint(0, Math.PI / 2, 0, 0, 0, 1, 1, 2, 2, []);
    assert.ok(Math.abs(p.x) < 1e-6, `x ${p.x}`);
    assert.ok(Math.abs(p.y) < 1e-6, `y ${p.y}`);
    assert.ok(Math.abs(p.z - 2) < 1e-5, `z ${p.z}`);
  });

  it("places the top pole on +Y", () => {
    const p = superellipsoidPoint(0, 0, 0, 0, 0, 1, 3, 1, 2, []);
    assert.ok(Math.abs(p.x) < 1e-6);
    assert.ok(Math.abs(p.y - 3) < 1e-5, `y ${p.y}`);
    assert.ok(Math.abs(p.z) < 1e-6);
  });
});

describe("superellipsoidGeometry", () => {
  it("has volume in Z, not a paper plane", () => {
    const geo = superellipsoidGeometry(0, 0.4, 0, 0.3, 0.35, 0.28, 2, [], 16, 10);
    geo.computeBoundingBox();
    const box = geo.boundingBox!;
    const depth = box.max.z - box.min.z;
    const width = box.max.x - box.min.x;
    assert.ok(depth > 0.4, `depth ${depth}`);
    assert.ok(depth / width > 0.7, `depth/width ${depth / width}`);
    geo.dispose();
  });
});

describe("canvas mapping", () => {
  it("puts the ground line at local y = 0", () => {
    const p = canvasToLocal(CREATURE_W / 2, CREATURE_H * GROUND_Y_RATIO);
    assert.ok(Math.abs(p.x) < 1e-9);
    assert.ok(Math.abs(p.y) < 1e-9);
  });

  it("maps feet UVs to the canvas ground band", () => {
    const uv = localToUv(0, 0);
    assert.equal(uv.u, 0.5);
    assert.ok(Math.abs(uv.v - (1 - GROUND_Y_RATIO)) < 1e-9);
  });

  it("scales canvas pixels into world units", () => {
    assert.equal(canvasLen(CREATURE_W), SPRITE_BASE_SCALE);
  });
});

describe("bodyDepthRatio", () => {
  it("makes blobs rounder than lanky beasts", () => {
    assert.ok(bodyDepthRatio("blob") > bodyDepthRatio("lanky"));
    assert.ok(bodyDepthRatio("squat") >= bodyDepthRatio("pear"));
  });
});

describe("buildFigure", () => {
  it("builds a pick-up-able volume from the same seed twice", () => {
    const creature = generateCreature(2088277953);
    const a = buildFigure(creature, inkMap());
    const b = buildFigure(creature, inkMap());
    const boxA = boundsOf(a.volume);
    const depth = boxA.max.z - boxA.min.z;
    const height = boxA.max.y - boxA.min.y;
    assert.ok(depth > 0.15, `depth ${depth}`);
    assert.ok(height > 0.4, `height ${height}`);
    assert.ok(boxA.min.y < 0.12, `feet should sit near the shelf, minY ${boxA.min.y}`);
    assert.equal(a.volume.children.length, b.volume.children.length);
    disposeFigure(a.volume);
    disposeFigure(b.volume);
  });

  it("gives blobs and other bodies real depth", () => {
    let blob = generateCreature(1);
    let other = generateCreature(1);
    for (let i = 0; i < 200 && blob.body.type !== "blob"; i++) blob = generateCreature(10 + i);
    for (let i = 0; i < 200 && other.body.type === "blob"; i++) other = generateCreature(400 + i);
    assert.equal(blob.body.type, "blob");
    assert.notEqual(other.body.type, "blob");
    const blobFig = buildFigure(blob, inkMap());
    const otherFig = buildFigure(other, inkMap());
    const blobDepth = boundsOf(blobFig.volume).max.z - boundsOf(blobFig.volume).min.z;
    const otherDepth = boundsOf(otherFig.volume).max.z - boundsOf(otherFig.volume).min.z;
    assert.ok(blobDepth > 0.18, `blob depth ${blobDepth}`);
    assert.ok(otherDepth > 0.12, `other depth ${otherDepth}`);
    disposeFigure(blobFig.volume);
    disposeFigure(otherFig.volume);
  });
});
