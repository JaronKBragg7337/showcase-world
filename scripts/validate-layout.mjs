import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { formatGridLabel, gridAddressFromWorld, parseGridLabel, worldFromGrid } from '../src/lib/grid.js';

const root = resolve(import.meta.dirname, '..');
const grid = JSON.parse(readFileSync(resolve(root, 'GRID.json'), 'utf8'));
const address = gridAddressFromWorld({ x: 0, y: 0, z: 0 });
assert.equal(address.label, 'L0-H40-R32');
assert.deepEqual(parseGridLabel('L0-H40-R32'), address);
assert.equal(formatGridLabel(0, 40, 32), 'L0-H40-R32');
const eye = worldFromGrid(address);
assert.equal(eye.y, 1.65);
assert.equal(grid.sceneBounds.min.x, -160);
assert.equal(grid.sceneBounds.max.x, 160);

const requiredAssets = [
  'public/assets/materials/dark-asphalt.webp',
  'public/assets/materials/sidewalk-concrete.webp',
  'public/assets/materials/brick-wall.webp',
  'public/assets/materials/broadleaf.webp',
  'public/assets/materials/mobile/dark-asphalt.webp',
  'public/assets/materials/source/dark-asphalt.jpg',
  'public/assets/tessera/catalog.json',
  'public/assets/tessera/wall.straight.4m.glb',
  'public/assets/modkit/SM_Wall_Damaged_4m.glb',
  'public/assets/modkit/SM_Roof_Pitched_4m.glb'
];
requiredAssets.forEach((asset) => assert.ok(existsSync(resolve(root, asset)), `missing ${asset}`));

const catalog = JSON.parse(readFileSync(resolve(root, 'public/assets/tessera/catalog.json'), 'utf8'));
assert.equal(catalog.schema, 'tessera.catalog/1');
assert.ok(catalog.assets.length >= 22);
console.log(`layout contract passed · ${catalog.assets.length} Tessera records · ${requiredAssets.length} required runtime assets`);
