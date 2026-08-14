# Scribblins

Seed-born sketchy ink creatures. One number (or string) determines the whole beast. Canvas draws wobbly ink; Three.js stands them on a paper-lined cabinet. No image assets.

Same seed → identical creature. Animations (breath, blink, glance, boil) are independent per creature and hardcoded by body type.

## Run

```bash
npm install
npm test
npm run dev
```

Open the URL Vite prints. Drag to look around, click a creature, press **space** for a new menagerie, **j** for the jury board (full / face / eyes crops).

Share a page with `#s=your-seed`. Jury view: `#s=your-seed&view=jury`.

## Architecture

- `src/rng.ts` — mulberry32 + cyrb53
- `src/generate.ts` — modular params: body, head, isolated `generateEyes`, face, extras, accessories, personality
- `src/ink.ts` — subdivided wobbly strokes, watercolor fills, hatches
- `src/draw/eyes.ts` — isolated eye drawer (iterate without touching the body)
- `src/animate.ts` — deterministic clocks from time + seed (no frame-rate RNG)
- `src/cabinet.ts` — Three.js sprites + CanvasTexture, redraw on boil/blink/glance
