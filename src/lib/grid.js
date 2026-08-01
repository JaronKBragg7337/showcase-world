export const GRID = {
  schemaVersion: '0.1.0',
  units: 'meters',
  upAxis: 'Y',
  northAxis: '-Z',
  eastAxis: '+X',
  cellSize: 4,
  levelHeight: 3,
  origin: { x: -160, y: 0, z: -128 },
  levelPrefix: 'L',
  columnPrefix: 'H',
  rowPrefix: 'R',
  columnAxis: 'worldX',
  rowAxis: 'worldZ',
  sceneBounds: { min: { x: -160, y: 0, z: -128 }, max: { x: 160, y: 108, z: 128 } },
};

export function formatGridLabel(level, column, row) {
  return `${GRID.levelPrefix}${Math.max(0, level)}-${GRID.columnPrefix}${String(Math.max(0, column)).padStart(2, '0')}-${GRID.rowPrefix}${String(Math.max(0, row)).padStart(2, '0')}`;
}

export function gridAddressFromWorld(position) {
  const column = Math.floor((position.x - GRID.origin.x) / GRID.cellSize);
  const row = Math.floor((position.z - GRID.origin.z) / GRID.cellSize);
  const level = Math.floor((position.y - GRID.origin.y) / GRID.levelHeight);
  return { level, column, row, label: formatGridLabel(level, column, row) };
}

export function worldFromGrid(address, eyeHeight = 1.65) {
  return {
    x: GRID.origin.x + (address.column + 0.5) * GRID.cellSize,
    y: GRID.origin.y + address.level * GRID.levelHeight + eyeHeight,
    z: GRID.origin.z + (address.row + 0.5) * GRID.cellSize,
  };
}

export function parseGridLabel(value) {
  const match = value.trim().toUpperCase().match(/^L(-?\d+)-H(-?\d+)-R(-?\d+)$/);
  if (!match) return null;
  const level = Number(match[1]);
  const column = Number(match[2]);
  const row = Number(match[3]);
  return { level, column, row, label: formatGridLabel(level, column, row) };
}
