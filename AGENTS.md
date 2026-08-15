# AGENTS.md

## Cursor Cloud specific instructions

Scribblins is a single frontend-only Vite + TypeScript single-page app (Three.js + Canvas 2D). There is no backend, database, auth, or environment variables. See `README.md` for gameplay/controls and `package.json` scripts for the canonical commands.

- Dev server: `npm run dev` (Vite on `0.0.0.0:5173`). `vite.config.ts` sets `allowedHosts: true`, so it works behind the Cloud proxy.
- Tests: `npm test`. Uses `node --experimental-strip-types`, so it requires Node >= 22.6 (the VM's Node satisfies this). No server needed.
- Build: `npm run build` (runs `tsc --noEmit` type-check, then `vite build`). There is no separate lint script; type-checking via the build is the closest equivalent.
- The app is seed-driven via the URL hash, e.g. `http://localhost:5173/#s=your-seed` (jury view: `#s=your-seed&view=jury`). Useful for reproducible manual testing without any UI clicks.
- A `favicon.ico` 404 in the browser console is expected and harmless (no favicon is shipped).
