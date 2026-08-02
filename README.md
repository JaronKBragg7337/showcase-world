# Showcase World / Northstar District

Showcase World is a standalone Three.js showcase built as a material-first,
inspection-ready downtown. It combines real photographed Surface Material Lab
maps with a deterministic city grid, stable asset IDs, collision proxies, and
curated CC0 GLB modules from Tessera Worldkit and ModKit.

## Live showcase

[Open Showcase World](https://jaronkbragg7337.github.io/showcase-world/)

The public demo runs without an account or local installation. The source and
inspection contracts remain available in this repository for reproduction and
extension.

## What is here

- A 320m × 256m downtown canvas with 24 blocks, multiple road corridors,
  sidewalks, crossings, street lights, trees, vehicles, a civic plaza, and a
  varied high-rise core.
- 16 runtime surface maps from Surface Material Lab, wrapped onto roads,
  sidewalks, walls, roofs, trees, planters, and kit modules. Original photos
  stay preserved separately; desktop receives 1024px WebP derivatives and the
  mobile preset receives 512px derivatives. Roughness and bump response remain
  lightweight browser estimates, matching the source lab's prototype stance.
- Performance presets batch repeated roads, windows, buildings, trees,
  vehicles, and streetlights. Mobile disables diagnostic layers until
  Inspection mode is requested, caps pixel ratio at 1, and uses lightweight
  textured materials with static shadows disabled.
- Showcase camera presets, a cinematic city pass, and first-person walk mode.
  Walk mode uses `WASD`, `Q/E`, and `Shift`; click the viewport to capture the
  cursor and press `Esc` to release it.
- Beauty / Inspection mode switching. The inspection layer exposes 4m grid
  cells, `L0-H##-R##` addresses, stable asset IDs, visible bounds, collision
  proxies, selection records, and a deterministic validation report.
- A source dossier download and runtime-state export so a screenshot can be
  accompanied by the exact scene contract that produced it.

## Run it

```bash
npm install
npm run dev
```

Then open the Vite URL. For a production build:

```bash
npm run build
npm run test:layout
```

The `public/assets` directory is intentionally self-contained. Nothing in the
runtime depends on the sibling source repositories being present after this
project is copied or published.

## Source lineage and licenses

See [`SOURCE_LINEAGE.md`](SOURCE_LINEAGE.md) and
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). The new project code is
MIT-licensed. The supplied Surface Material Lab source maps are documented by
their repository as CC0-1.0 user-authored photographs; Tessera assets are
CC0-1.0 with 0BSD code; ModKit assets are CC0-1.0.

This is a showcase and validation layer, not a game engine. The runtime keeps
the city deliberately deterministic so an agent or developer can reproduce a
scene, locate an object by grid address, and inspect the exact record before
adding more content.
