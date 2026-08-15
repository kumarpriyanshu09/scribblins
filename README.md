# Scribblins

Seed-born sketchy ink creatures. One number (or string) determines the whole beast. Canvas draws wobbly ink; Three.js stands them as chubby clay figurines on a paper-lined cabinet. No image assets.

Same seed → identical creature. Animations (breath, blink, glance, boil) are independent per creature and hardcoded by body type. Orbit the cabinet: they keep their volume instead of spinning like paper cutouts.

## Run

```bash
npm install
npm test
npm run dev
```

Open the URL Vite prints.

## Looking around

- **Drag a creature** to pick it up; drop it on another cubby to swap
- **Drag empty wood** to orbit the cabinet; right-drag or two-finger to pan; scroll to zoom
- **Arrows** move the gold ring; **shift+arrows** scoot that creature into a neighbor cubby
- **Tab** cycles, **WASD** looks, **+/-** zoom, **R** resets the view
- **Click** a creature to inspect; **double-click** leans in; empty double-click resets
- **Space** hatches a new menagerie, **J** opens the jury board, **?** shows the full map

Share a page with `#s=your-seed`. Jury view: `#s=your-seed&view=jury`.

## Architecture

- `src/rng.ts` — mulberry32 + cyrb53
- `src/generate.ts` — modular params: body, head, isolated `generateEyes`, face, extras, accessories, personality
- `src/ink.ts` — subdivided wobbly strokes, watercolor fills, hatches
- `src/draw/eyes.ts` — isolated eye drawer (iterate without touching the body)
- `src/animate.ts` — deterministic clocks from time + seed (no frame-rate RNG)
- `src/shelf.ts` — cubby math: feet on the tray, nearest slot, swaps
- `src/figure.ts` — 3D superellipsoid volumes from the same body params, ink painted on the front
- `src/cabinet.ts` — Three.js figurines + CanvasTexture, standing on shelves
- `src/interact.ts` — pointer threshold and keyboard map
