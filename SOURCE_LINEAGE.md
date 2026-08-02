# Source lineage

Northstar District is a new standalone project. It does not import the source
applications wholesale; it reuses the portable assets and reimplements the
runtime ideas needed for a city-scale showcase.

## Surface Material Lab

Used for the runtime base-color maps and material-card vocabulary. The app keeps
the source material IDs (`MAT-ASPHALT-0001`, `MAT-CONCRETE-0003`, etc.) on
selected asset records and applies repeat, roughness, and lightweight bump
response at runtime. Original 2048px JPGs are preserved under
`public/assets/materials/source`; desktop uses 1024px WebP derivatives from
`public/assets/materials`, while the mobile preset uses separate 512px WebP
derivatives from `public/assets/materials/mobile`.

## Cinematic Inspection Lab

Used for stable record IDs, `L0-H##-R##` grid addressing, Beauty versus
Inspection presentation, selection/issue language, and the idea that a camera
view should be backed by machine-readable scene data. The city uses a larger
4m cell because it is aligned to the modular kit's authored scale.

## Tessera Worldkit

Used for the placement-contract mindset: explicit support/grounding, measured
bounds, occupancy/collision proxy visibility, and a catalog-backed GLB load
path. Selected Tessera meshes are included under `public/assets/tessera`.

## ModKit

Used for the 4m modular building/prop grammar and selected GLBs under
`public/assets/modkit`. Modules are re-clad with the Surface Material Lab maps
inside the showcase so the geometry kit reads as part of one city rather than a
flat gray asset browser.
