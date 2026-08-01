import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GRID, gridAddressFromWorld, parseGridLabel, worldFromGrid } from './lib/grid.js';
import { issueColor, validateLayout } from './lib/validation.js';
import './styles.css';

const app = document.querySelector('#app');

app.innerHTML = `
  <main class="app-shell">
    <section class="viewport-shell" aria-label="Northstar District 3D city viewport">
      <canvas id="world" aria-label="Interactive Three.js city scene"></canvas>
      <div class="viewport-vignette" aria-hidden="true"></div>
      <div class="viewport-hud viewport-hud-top">
        <span class="hud-chip"><i class="live-dot"></i> LIVE / THREE.JS</span>
        <span class="hud-chip hud-chip-muted" id="nav-status">SHOWCASE CAMERA</span>
      </div>
      <div class="viewport-hud viewport-hud-bottom">
        <span id="camera-readout">CAM 00.0 / 00.0 / 00.0</span>
        <span id="grid-readout">L0-H40-R32</span>
        <span id="fps-readout">60 FPS</span>
      </div>
      <div class="boot-screen" id="boot-screen">
        <div class="boot-mark">N</div>
        <p class="eyebrow">TESSERA CITY ATLAS / BUILD 01</p>
        <h2>Assembling Northstar District</h2>
        <p class="boot-copy" id="boot-copy">Grounding the road grid and loading surface cards…</p>
        <div class="boot-progress"><span id="boot-progress-bar"></span></div>
        <span class="boot-detail" id="boot-detail">0 / 27 modules</span>
      </div>
      <div class="reticle" aria-hidden="true"></div>
    </section>

    <aside class="command-deck">
      <header class="topbar">
        <div class="brand-lockup">
          <div class="brand-mark">N</div>
          <div>
            <p class="eyebrow">TESSERA CITY ATLAS</p>
            <h1>Northstar District</h1>
          </div>
        </div>
        <button class="icon-button" id="source-button" type="button" title="Download source dossier" aria-label="Download source dossier">↗</button>
      </header>

      <section class="intro-block">
        <p class="eyebrow">A MATERIAL-FIRST CITY STUDY</p>
        <h2>Real surfaces.<br><em>Reliable placement.</em></h2>
        <p class="intro-copy">A downtown-scale world assembled on a declared grid, then wrapped in photographed surfaces so every street, wall, roof and planter reads as a place.</p>
        <div class="intro-actions">
          <button class="primary-button" id="tour-button" type="button"><span>▶</span> Play city pass</button>
          <button class="secondary-button" id="inspection-button" type="button">Inspection mode</button>
        </div>
      </section>

      <nav class="mode-tabs" aria-label="Camera navigation mode">
        <button class="mode-tab is-active" data-nav="showcase" type="button">Showcase</button>
        <button class="mode-tab" data-nav="walk" type="button">Walk mode</button>
        <button class="mode-tab" data-nav="tour" type="button">Auto pass</button>
      </nav>

      <section class="deck-section scene-section">
        <div class="section-heading"><div><p class="eyebrow">SCENE CONTROL</p><h3>View the whole city</h3></div><span class="live-count" id="record-count">0 assets</span></div>
        <div class="preset-grid">
          <button class="preset-card is-active" data-preset="overview" type="button"><span class="preset-icon">◒</span><b>Overview</b><small>Skyline / 360°</small></button>
          <button class="preset-card" data-preset="street" type="button"><span class="preset-icon">⌁</span><b>Street level</b><small>Walk the avenue</small></button>
          <button class="preset-card" data-preset="roofline" type="button"><span class="preset-icon">△</span><b>Roofline</b><small>Find the core</small></button>
        </div>
        <label class="field-label" for="lighting-select">Atmosphere<select class="select-control" id="lighting-select"><option value="blue-hour">Blue hour</option><option value="daylight">Daylight</option><option value="night">Night inspection</option></select></label>
      </section>

      <section class="deck-section inspect-section">
        <div class="section-heading"><div><p class="eyebrow">INSPECTION LAYERS</p><h3>See the contract</h3></div><span class="count-badge" id="issue-count">0 open</span></div>
        <div class="toggle-list">
          <label class="toggle-row"><span><i class="toggle-icon grid-icon">+</i><b>World grid</b><small>4m cells / H-R address</small></span><input id="grid-toggle" type="checkbox" /><i class="switch"></i></label>
          <label class="toggle-row"><span><i class="toggle-icon label-icon">ID</i><b>Asset labels</b><small>Stable ID + grid address</small></span><input id="labels-toggle" type="checkbox" /><i class="switch"></i></label>
          <label class="toggle-row"><span><i class="toggle-icon proxy-icon">□</i><b>Collision proxies</b><small>Walkable bounds / support</small></span><input id="proxies-toggle" type="checkbox" /><i class="switch"></i></label>
          <label class="toggle-row"><span><i class="toggle-icon issue-icon">!</i><b>Issue markers</b><small>Floating / buried / clash</small></span><input id="issues-toggle" type="checkbox" checked /><i class="switch"></i></label>
        </div>
        <div class="validation-strip"><span class="status-dot"></span><div><b id="validation-status">VALIDATED</b><small id="validation-summary">Running grounding, grid and collision checks…</small></div><span class="validation-score" id="validation-score">—</span></div>
      </section>

      <section class="deck-section selected-section" id="selected-section">
        <div class="section-heading"><div><p class="eyebrow">SELECTED RECORD</p><h3 id="selected-title">Nothing selected</h3></div><button class="clear-button" id="clear-selection" type="button">Clear</button></div>
        <div class="selected-meta" id="selected-meta">Click a building, road prop or kit module in the viewport.</div>
        <div class="selected-grid" id="selected-grid">
          <span><small>GRID</small><b>—</b></span><span><small>SIZE</small><b>—</b></span><span><small>SURFACE</small><b>—</b></span><span><small>STATUS</small><b>—</b></span>
        </div>
      </section>

      <section class="deck-section sources-section">
        <div class="section-heading"><div><p class="eyebrow">SOURCE LINEAGE</p><h3>What is in this build</h3></div><span class="live-count" id="loaded-count">loading</span></div>
        <div class="source-list">
          <div><span class="source-swatch swatch-surface"></span><span><b>Surface Material Lab</b><small>16 CC0 photo maps / derived relief</small></span></div>
          <div><span class="source-swatch swatch-cinematic"></span><span><b>Cinematic Inspection Lab</b><small>stable IDs / grid / QA language</small></span></div>
          <div><span class="source-swatch swatch-tessera"></span><span><b>Tessera + ModKit</b><small>placement contract / 3D modules</small></span></div>
        </div>
      </section>

      <footer class="deck-footer"><span><i class="status-dot"></i> <b id="footer-status">NORTHSTAR / READY</b></span><span>WASD · Q/E · SHIFT</span><span id="draw-readout">DRAW —</span></footer>
    </aside>

    <div class="toast" id="toast" role="status"></div>
    <div class="walk-help" id="walk-help"><b>WALK MODE</b><span>Click the city to capture the cursor</span><span>WASD move · Q/E rise/fall · Shift sprint · Esc release</span></div>
  </main>
`;

const $ = (selector) => document.querySelector(selector);
const canvas = $('#world');
const bootScreen = $('#boot-screen');
const bootCopy = $('#boot-copy');
const bootDetail = $('#boot-detail');
const bootProgressBar = $('#boot-progress-bar');

const state = {
  inspection: false,
  gridVisible: false,
  labelsVisible: false,
  proxiesVisible: false,
  issuesVisible: true,
  navMode: 'showcase',
  lighting: 'blue-hour',
  selectedId: null,
  tourPlaying: false,
  quality: 'high',
};

const scene = new THREE.Scene();
scene.background = new THREE.Color('#081116');
scene.fog = new THREE.Fog('#081116', 120, 430);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const assetUrl = (path) => `${import.meta.env.BASE_URL}${path}`;

const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 800);
camera.position.set(104, 74, 112);
camera.rotation.order = 'YXZ';
const orbit = new OrbitControls(camera, canvas);
orbit.enableDamping = true;
orbit.dampingFactor = 0.065;
orbit.enablePan = true;
orbit.minDistance = 10;
orbit.maxDistance = 360;
orbit.maxPolarAngle = Math.PI * 0.48;
orbit.target.set(0, 16, 0);

const hemiLight = new THREE.HemisphereLight(0xbad9e9, 0x0e1519, 1.55);
const sunLight = new THREE.DirectionalLight(0xffc48e, 3.8);
sunLight.position.set(-90, 150, 55);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -180;
sunLight.shadow.camera.right = 180;
sunLight.shadow.camera.top = 180;
sunLight.shadow.camera.bottom = -180;
sunLight.shadow.bias = -0.0007;
const fillLight = new THREE.DirectionalLight(0x5894b7, 1.5);
fillLight.position.set(100, 70, -120);
const cityGlow = new THREE.PointLight(0xf38d54, 42, 140, 2);
cityGlow.position.set(0, 25, 0);
scene.add(hemiLight, sunLight, fillLight, cityGlow);

const worldRoot = new THREE.Group();
worldRoot.name = 'NORTHSTAR-DISTRICT';
const infrastructureRoot = new THREE.Group();
infrastructureRoot.name = 'infrastructure';
const buildingRoot = new THREE.Group();
buildingRoot.name = 'buildings';
const propRoot = new THREE.Group();
propRoot.name = 'props';
const loadedRoot = new THREE.Group();
loadedRoot.name = 'kit-modules';
const gridRoot = new THREE.Group();
gridRoot.name = 'inspection-grid';
const labelRoot = new THREE.Group();
labelRoot.name = 'inspection-labels';
const proxyRoot = new THREE.Group();
proxyRoot.name = 'collision-proxies';
const issueRoot = new THREE.Group();
issueRoot.name = 'issue-markers';
const selectionRoot = new THREE.Group();
selectionRoot.name = 'selection';
worldRoot.add(infrastructureRoot, buildingRoot, propRoot, loadedRoot, gridRoot, labelRoot, proxyRoot, issueRoot, selectionRoot);
scene.add(worldRoot);

const materialCatalog = {
  asphalt: { name: 'Dark Weathered Asphalt', id: 'MAT-ASPHALT-0001', file: 'dark-asphalt.jpg', roughness: 0.92, bump: 0.09, source: 'Surface Material Lab / CC0-1.0' },
  parking: { name: 'Parking Lot Asphalt', id: 'MAT-ASPHALT-0002', file: 'parking-lot-asphalt.jpg', roughness: 0.86, bump: 0.06, source: 'Surface Material Lab / CC0-1.0' },
  coarseAsphalt: { name: 'Coarse Asphalt Aggregate', id: 'MAT-ASPHALT-0003', file: 'coarse-asphalt.jpg', roughness: 0.95, bump: 0.14, source: 'Surface Material Lab / CC0-1.0' },
  sidewalk: { name: 'Fine Concrete Slab', id: 'MAT-CONCRETE-0002', file: 'sidewalk-concrete.jpg', roughness: 0.92, bump: 0.055, source: 'Surface Material Lab / CC0-1.0' },
  paversA: { name: 'Concrete Pavers A', id: 'MAT-CONCRETE-0003', file: 'concrete-pavers-a.jpg', roughness: 0.9, bump: 0.07, source: 'Surface Material Lab / CC0-1.0' },
  paversB: { name: 'Concrete Pavers B', id: 'MAT-CONCRETE-0004', file: 'concrete-pavers-b.jpg', roughness: 0.88, bump: 0.07, source: 'Surface Material Lab / CC0-1.0' },
  scored: { name: 'Scored Concrete Pavers', id: 'MAT-CONCRETE-0005', file: 'scored-concrete-pavers.jpg', roughness: 0.9, bump: 0.07, source: 'Surface Material Lab / CC0-1.0' },
  brick: { name: 'Weathered Tan Brick Wall', id: 'MAT-BRICK-0001', file: 'brick-wall.jpg', roughness: 0.89, bump: 0.11, source: 'Surface Material Lab / CC0-1.0' },
  redBrick: { name: 'Red Brick Pavers', id: 'MAT-BRICK-0002', file: 'red-brick-pavers.jpg', roughness: 0.84, bump: 0.1, source: 'Surface Material Lab / CC0-1.0' },
  roughBrick: { name: 'Rough Tan Brick Pavers', id: 'MAT-BRICK-0003', file: 'rough-brick-pavers.jpg', roughness: 0.88, bump: 0.13, source: 'Surface Material Lab / CC0-1.0' },
  wood: { name: 'Weathered Wood Pole', id: 'MAT-WOOD-0001', file: 'wood-weathered.jpg', roughness: 0.9, bump: 0.14, source: 'Surface Material Lab / CC0-1.0' },
  bark: { name: 'Lichen Bark', id: 'MAT-BARK-0001', file: 'lichen-bark.jpg', roughness: 0.91, bump: 0.18, source: 'Surface Material Lab / CC0-1.0' },
  ground: { name: 'Mixed Rock Soil Ground', id: 'MAT-ROCK-0001', file: 'mixed-rock-soil.jpg', roughness: 0.97, bump: 0.16, source: 'Surface Material Lab / CC0-1.0' },
  stone: { name: 'Pale Weathered Pavers', id: 'MAT-STONE-0001', file: 'pale-pavers.jpg', roughness: 0.88, bump: 0.09, source: 'Surface Material Lab / CC0-1.0' },
  broadleaf: { name: 'Silver-Green Broadleaf', id: 'MAT-VEGETATION-0001', file: 'broadleaf.jpg', roughness: 0.8, bump: 0.03, source: 'Surface Material Lab / CC0-1.0' },
  carpet: { name: 'Gray Loop Carpet', id: 'MAT-FABRIC-0001', file: 'loop-carpet.jpg', roughness: 0.95, bump: 0.04, source: 'Surface Material Lab / CC0-1.0' },
  concrete: { name: 'Fine Concrete Slab', id: 'MAT-CONCRETE-0002', file: 'sidewalk-concrete.jpg', roughness: 0.92, bump: 0.055, source: 'Surface Material Lab / CC0-1.0' },
  rock: { name: 'Mixed Rock Soil Ground', id: 'MAT-ROCK-0001', file: 'mixed-rock-soil.jpg', roughness: 0.97, bump: 0.16, source: 'Surface Material Lab / CC0-1.0' },
};

const textureLoader = new THREE.TextureLoader();
const baseTextures = new Map();
const baseTexturePromises = new Map();
const materialCache = new Map();
const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

function baseTexture(key) {
  if (!baseTextures.has(key)) {
    const meta = materialCatalog[key];
    let resolveTexture;
    const ready = new Promise((resolve) => { resolveTexture = resolve; });
    const texture = textureLoader.load(
      assetUrl(`assets/materials/${meta.file}`),
      (loadedTexture) => {
        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        loadedTexture.needsUpdate = true;
        resolveTexture(loadedTexture);
      },
      undefined,
      (error) => {
        console.warn(`Surface map ${meta.file} unavailable; using procedural fallback`, error);
        const fallback = proceduralTexture('surface-fallback');
        texture.image = fallback.image;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        resolveTexture(texture);
      },
    );
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(8, maxAnisotropy);
    baseTextures.set(key, texture);
    baseTexturePromises.set(key, ready);
  }
  return baseTextures.get(key);
}

function waitForBaseTexture(key) {
  baseTexture(key);
  return baseTexturePromises.get(key);
}

function texturedMaterial(key, repeatX = 1, repeatY = 1, variant = '') {
  const meta = materialCatalog[key] ?? materialCatalog.sidewalk;
  const cacheKey = `${key}:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}:${variant}`;
  if (materialCache.has(cacheKey)) return materialCache.get(cacheKey);
  const map = baseTexture(key).clone();
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = Math.min(8, maxAnisotropy);
  const bumpMap = map.clone();
  bumpMap.colorSpace = THREE.NoColorSpace;
  const material = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: meta.bump,
    roughness: meta.roughness,
    metalness: 0.02,
    color: '#ffffff',
  });
  material.userData.surface = { ...meta, repeat: [repeatX, repeatY] };
  materialCache.set(cacheKey, material);
  return material;
}

function proceduralTexture(type) {
  const canvasTextureKey = `procedural:${type}`;
  if (baseTextures.has(canvasTextureKey)) return baseTextures.get(canvasTextureKey);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 256, 128);
  if (type === 'glass') {
    gradient.addColorStop(0, '#122d43');
    gradient.addColorStop(0.48, '#2d6f86');
    gradient.addColorStop(0.52, '#173146');
    gradient.addColorStop(1, '#08151e');
  } else {
    gradient.addColorStop(0, '#f5a35f');
    gradient.addColorStop(1, '#713449');
  }
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 128);
  context.globalAlpha = 0.2;
  for (let x = -128; x < 384; x += 32) {
    context.fillStyle = '#ffffff';
    context.fillRect(x, 0, 1, 128);
  }
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 1);
  baseTextures.set(canvasTextureKey, texture);
  return texture;
}

function glassMaterial() {
  if (materialCache.has('glass')) return materialCache.get('glass');
  const material = new THREE.MeshStandardMaterial({
    map: proceduralTexture('glass'),
    color: '#b6edff',
    emissive: '#0c2f4c',
    emissiveIntensity: 0.6,
    roughness: 0.18,
    metalness: 0.2,
    transparent: true,
    opacity: 0.88,
  });
  materialCache.set('glass', material);
  return material;
}

function solidMaterial(color, options = {}) {
  const key = `solid:${color}:${JSON.stringify(options)}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.08, ...options });
  materialCache.set(key, material);
  return material;
}

function emissiveMaterial(color, intensity = 1.5) {
  return solidMaterial(color, { color, emissive: color, emissiveIntensity: intensity, roughness: 0.24, metalness: 0.06 });
}

function clearGroup(group) {
  while (group.children.length) group.remove(group.children[group.children.length - 1]);
}

function boundsFor(x, y, z, width, height, depth) {
  return {
    min: { x: x - width / 2, y, z: z - depth / 2 },
    max: { x: x + width / 2, y: y + height, z: z + depth / 2 },
  };
}

function cloneBounds(bounds) {
  return { min: { ...bounds.min }, max: { ...bounds.max } };
}

function formatMeters(value) {
  return `${value.toFixed(1)}m`;
}

function makeLabelSprite(text, color = '#78e6da', scale = 1) {
  const canvasLabel = document.createElement('canvas');
  canvasLabel.width = 720;
  canvasLabel.height = 150;
  const context = canvasLabel.getContext('2d');
  context.clearRect(0, 0, canvasLabel.width, canvasLabel.height);
  context.fillStyle = 'rgba(5, 13, 18, 0.86)';
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.roundRect(8, 10, canvasLabel.width - 16, canvasLabel.height - 20, 16);
  context.fill();
  context.stroke();
  context.fillStyle = color;
  context.font = '700 28px ui-monospace, SFMono-Regular, Consolas, monospace';
  context.textBaseline = 'middle';
  context.fillText(text, 28, canvasLabel.height / 2);
  const texture = new THREE.CanvasTexture(canvasLabel);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false }));
  sprite.scale.set(5.2 * scale, 1.08 * scale, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function makeLine(from, to, color = 0x68d9d2, opacity = 0.8) {
  const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest: false });
  return new THREE.Line(geometry, material);
}

const records = [];
const recordById = new Map();
const interactiveObjects = [];
const buildingAnchors = [];
const treeAnchors = [];

function addRecord({ id, name, category, source, materialKey, x, y = 0, z, width, height, depth, solid = true, parentId = null, intersectionGroup = 'buildings' }) {
  const bounds = boundsFor(x, y, z, width, height, depth);
  const position = { x, y, z };
  const record = {
    id,
    name,
    category,
    parentId,
    source,
    materialKey,
    position,
    size: { x: width, y: height, z: depth },
    bounds,
    collisionProxy: cloneBounds(bounds),
    grid: gridAddressFromWorld(position),
    groundY: y,
    solid,
    intersectionGroup,
    validationStatus: 'PENDING',
    provenance: { sourceClass: source, authoring: 'Northstar City Builder', license: materialCatalog[materialKey]?.source ?? 'CC0-1.0', sourcePath: materialCatalog[materialKey]?.file ?? null },
  };
  records.push(record);
  recordById.set(id, record);
  return record;
}

function markInteractive(mesh, record) {
  mesh.userData.assetId = record.id;
  mesh.userData.grid = record.grid.label;
  mesh.name = record.id;
  interactiveObjects.push(mesh);
}

function addTexturedBox(parent, geometry, material, position, record, options = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? true;
  if (record) markInteractive(mesh, record);
  parent.add(mesh);
  return mesh;
}

function createGround() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(370, 310), texturedMaterial('ground', 44, 36, 'ground-plane'));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  infrastructureRoot.add(ground);
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(320, 0.12, 256), texturedMaterial('parking', 42, 34, 'city-foundation'));
  foundation.position.y = 0.02;
  foundation.castShadow = false;
  foundation.receiveShadow = true;
  infrastructureRoot.add(foundation);
}

const ROAD_WIDTH = 12;
const SIDEWALK_WIDTH = 3;
const X_ROADS = [-144, -96, -48, 0, 48, 96, 144];
const Z_ROADS = [-112, -64, -16, 32, 80];
const CITY_WIDTH = GRID.sceneBounds.max.x - GRID.sceneBounds.min.x;
const CITY_DEPTH = GRID.sceneBounds.max.z - GRID.sceneBounds.min.z;

function addRoadNetwork() {
  const roadPaint = solidMaterial('#e9c38e', { roughness: 0.72, metalness: 0.02 });
  const roadPaintCool = solidMaterial('#b8d6d7', { roughness: 0.72, metalness: 0.02 });
  for (const x of X_ROADS) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH, 0.18, CITY_DEPTH), texturedMaterial('asphalt', 1.8, CITY_DEPTH / 5.8, `road-x-${x}`));
    road.position.set(x, 0.07, 0);
    road.receiveShadow = true;
    infrastructureRoot.add(road);
    for (let z = GRID.sceneBounds.min.z + 8; z < GRID.sceneBounds.max.z - 4; z += 12) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 5.3), roadPaint);
      dash.position.set(x, 0.18, z);
      infrastructureRoot.add(dash);
    }
    for (const side of [-1, 1]) {
      const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(SIDEWALK_WIDTH, 0.24, CITY_DEPTH), texturedMaterial(side === 1 ? 'paversA' : 'sidewalk', 1.4, CITY_DEPTH / 4.2, `sidewalk-x-${side}`));
      sidewalk.position.set(x + side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2), 0.21, 0);
      sidewalk.receiveShadow = true;
      infrastructureRoot.add(sidewalk);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, CITY_DEPTH), texturedMaterial('stone', 0.6, CITY_DEPTH / 3.5, `curb-x-${side}`));
      curb.position.set(x + side * (ROAD_WIDTH / 2 + 0.12), 0.3, 0);
      curb.receiveShadow = true;
      infrastructureRoot.add(curb);
    }
  }
  for (const z of Z_ROADS) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(CITY_WIDTH, 0.18, ROAD_WIDTH), texturedMaterial('parking', CITY_WIDTH / 5.8, 1.8, `road-z-${z}`));
    road.position.set(0, 0.075, z);
    road.receiveShadow = true;
    infrastructureRoot.add(road);
    for (let x = GRID.sceneBounds.min.x + 8; x < GRID.sceneBounds.max.x - 4; x += 12) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.025, 0.14), roadPaintCool);
      dash.position.set(x, 0.18, z);
      infrastructureRoot.add(dash);
    }
    for (const side of [-1, 1]) {
      const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(CITY_WIDTH, 0.24, SIDEWALK_WIDTH), texturedMaterial(side === 1 ? 'scored' : 'paversB', CITY_WIDTH / 4.2, 1.4, `sidewalk-z-${side}`));
      sidewalk.position.set(0, 0.21, z + side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2));
      sidewalk.receiveShadow = true;
      infrastructureRoot.add(sidewalk);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(CITY_WIDTH, 0.35, 0.28), texturedMaterial('stone', CITY_WIDTH / 3.5, 0.6, `curb-z-${side}`));
      curb.position.set(0, 0.3, z + side * (ROAD_WIDTH / 2 + 0.12));
      curb.receiveShadow = true;
      infrastructureRoot.add(curb);
    }
  }
  for (const x of X_ROADS) {
    for (const z of Z_ROADS) {
      for (let stripe = -3; stripe <= 3; stripe += 1) {
        const northStripe = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.04, 5.2), solidMaterial('#cfe1db', { roughness: 0.74 }));
        northStripe.position.set(x + stripe * 1.05, 0.19, z - 8.2);
        infrastructureRoot.add(northStripe);
        const eastStripe = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.04, 0.82), solidMaterial('#cfe1db', { roughness: 0.74 }));
        eastStripe.position.set(x + 8.2, 0.19, z + stripe * 1.05);
        infrastructureRoot.add(eastStripe);
      }
      addStreetLight(x - 8.6, z - 8.6, 0.5);
      addStreetLight(x + 8.6, z + 8.6, 2.2);
    }
  }
}

function addStreetLight(x, z, phase = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0.34, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 4.4, 8), texturedMaterial('wood', 0.7, 2.2, 'streetlight-pole'));
  pole.position.y = 2.2;
  pole.castShadow = true;
  group.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.08), solidMaterial('#2b3d42', { metalness: 0.76, roughness: 0.3 }));
  arm.position.set(0.32, 4.25, 0);
  group.add(arm);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), emissiveMaterial(phase > 1 ? '#ffd18c' : '#9de9e6', 2.3));
  lamp.position.set(0.67, 4.18, 0);
  group.add(lamp);
  const light = new THREE.PointLight(phase > 1 ? 0xffb46e : 0x7ee8dc, 0.55, 8, 2);
  light.position.set(0.67, 4.08, 0);
  group.add(light);
  propRoot.add(group);
}

let randomSeed = 91731;
function seededRandom() {
  randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
  return randomSeed / 4294967296;
}

const windowGeometry = new THREE.BoxGeometry(1, 1, 1);
const windowBatch = new THREE.InstancedMesh(windowGeometry, glassMaterial(), 12000);
windowBatch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
windowBatch.castShadow = false;
windowBatch.receiveShadow = false;
buildingRoot.add(windowBatch);
let windowInstanceCount = 0;
const windowMatrix = new THREE.Matrix4();
const windowQuaternion = new THREE.Quaternion();
const windowPosition = new THREE.Vector3();
const windowScale = new THREE.Vector3();

function addWindowBand(x, y, z, width, height, depth, rotationY = 0) {
  if (windowInstanceCount >= 12000) return;
  windowPosition.set(x, y, z);
  windowQuaternion.setFromEuler(new THREE.Euler(0, rotationY, 0));
  windowScale.set(width, height, depth);
  windowMatrix.compose(windowPosition, windowQuaternion, windowScale);
  windowBatch.setMatrixAt(windowInstanceCount, windowMatrix);
  windowInstanceCount += 1;
}

function createTree(x, z, variant = 0) {
  const id = `VEG-TREE-${String(treeAnchors.length + 1).padStart(3, '0')}`;
  const height = 5.2 + (variant % 3) * 0.8;
  const record = addRecord({ id, name: 'Northstar broadleaf street tree', category: 'vegetation', source: 'surface-material-lab', materialKey: 'bark', x, y: 0, z, width: 3.4, height, depth: 3.4, solid: false, intersectionGroup: 'vegetation' });
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, height * 0.63, 9), texturedMaterial('bark', 0.75, 2.2, `trunk-${variant}`));
  trunk.position.y = height * 0.31;
  trunk.castShadow = true;
  group.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.65 + variant * 0.08, 1), texturedMaterial('broadleaf', 1.4, 1.1, `crown-${variant}`));
  crown.position.y = height * 0.72;
  crown.scale.set(1.05, 1.18, 1.05);
  crown.castShadow = true;
  group.add(crown);
  const pit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 3.2), texturedMaterial('stone', 1.2, 1.2, `tree-pit-${variant}`));
  pit.position.y = 0.36;
  pit.receiveShadow = true;
  group.add(pit);
  markInteractive(crown, record);
  propRoot.add(group);
  treeAnchors.push({ record, group });
}

function createCar(x, z, rotationY, color, id) {
  const record = addRecord({ id, name: 'Street vehicle proxy', category: 'vehicle', source: 'northstar-procedural', materialKey: 'parking', x, y: 0.22, z, width: 2.2, height: 0.85, depth: 4.5, solid: false, intersectionGroup: 'vehicle' });
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 4.5), solidMaterial(color, { roughness: 0.33, metalness: 0.38 }));
  body.position.y = 0.55;
  body.castShadow = true;
  group.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, 2.15), glassMaterial());
  cabin.position.set(0, 0.95, -0.12);
  cabin.castShadow = true;
  group.add(cabin);
  markInteractive(body, record);
  propRoot.add(group);
}

function createBuilding(x, z, width, depth, height, materialKey, number, variant = 0) {
  const id = `BLD-${String(number).padStart(4, '0')}`;
  const record = addRecord({ id, name: `${materialCatalog[materialKey].name} tower`, category: height > 36 ? 'high-rise' : 'building', source: 'surface-material-lab + northstar-procedural', materialKey, x, y: 0, z, width: width + 0.8, height: height + 0.72, depth: depth + 0.8 });
  const group = new THREE.Group();
  group.name = id;
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, 0.28, depth + 0.8), texturedMaterial('concrete', 1.8, 1.8, `foundation-${variant}`));
  foundation.position.y = 0.14;
  foundation.castShadow = false;
  foundation.receiveShadow = true;
  markInteractive(foundation, record);
  group.add(foundation);
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), texturedMaterial(materialKey, Math.max(1.6, width / 3.4), Math.max(2.2, height / 3.2), `body-${materialKey}-${variant}`));
  body.position.y = 0.28 + height / 2;
  body.castShadow = height > 24;
  body.receiveShadow = true;
  markInteractive(body, record);
  group.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.96, 0.36, depth + 0.96), texturedMaterial(variant % 2 ? 'scored' : 'stone', 1.4, 1.4, `roof-${variant}`));
  roof.position.y = 0.28 + height + 0.18;
  roof.castShadow = height > 24;
  roof.receiveShadow = true;
  markInteractive(roof, record);
  group.add(roof);

  const floorCount = Math.max(2, Math.floor(height / 3.1));
  const floorStep = height / (floorCount + 0.25);
  for (let floor = 0; floor < floorCount; floor += 1) {
    const windowY = 0.84 + floor * floorStep;
    const windowHeight = Math.min(0.9, floorStep * 0.48);
    addWindowBand(x, windowY, z - depth / 2 - 0.045, width * (variant % 3 === 0 ? 0.76 : 0.66), windowHeight, 0.06, 0);
    addWindowBand(x, windowY, z + depth / 2 + 0.045, width * 0.7, windowHeight, 0.06, 0);
    addWindowBand(x - width / 2 - 0.045, windowY, z, depth * 0.66, windowHeight, 0.06, Math.PI / 2);
    addWindowBand(x + width / 2 + 0.045, windowY, z, depth * 0.66, windowHeight, 0.06, Math.PI / 2);
    if (floor > 0 && floor % 4 === 0) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.07, depth + 0.12), texturedMaterial('paversB', 2, 2, `floor-band-${variant}`));
      band.position.set(0, windowY - floorStep * 0.38, 0);
      band.castShadow = true;
      group.add(band);
    }
  }

  if (height > 38) {
    const crown = new THREE.Mesh(new THREE.BoxGeometry(width * 0.55, 0.08, depth * 0.55), emissiveMaterial(variant % 2 ? '#ef9b66' : '#79e4dd', 1.4));
    crown.position.y = height + 0.52;
    crown.castShadow = true;
    group.add(crown);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 8), solidMaterial('#2e4149', { metalness: 0.82, roughness: 0.28 }));
    mast.position.y = height + 2.55;
    group.add(mast);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), emissiveMaterial('#ff7e69', 3.2));
    beacon.position.y = height + 4.7;
    group.add(beacon);
  }
  if (height < 25 && variant % 2 === 0) {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(width * 0.66, 0.16, 0.84), texturedMaterial('redBrick', 1.4, 1, `awning-${variant}`));
    awning.position.set(0, Math.min(8, height * 0.42), -depth / 2 - 0.42);
    awning.castShadow = true;
    group.add(awning);
  }
  group.position.set(x, 0, z);
  buildingRoot.add(group);
  buildingAnchors.push({ record, group, width, depth, height });
  return record;
}

function createCityBlocks() {
  const buildingMaterials = ['brick', 'paversA', 'scored', 'redBrick', 'roughBrick', 'paversB'];
  let buildingNumber = 1;
  let blockNumber = 1;
  for (let xi = 0; xi < X_ROADS.length - 1; xi += 1) {
    for (let zi = 0; zi < Z_ROADS.length - 1; zi += 1) {
      const centerX = (X_ROADS[xi] + X_ROADS[xi + 1]) / 2;
      const centerZ = (Z_ROADS[zi] + Z_ROADS[zi + 1]) / 2;
      const coreFactor = Math.max(0, 1 - Math.hypot(centerX / 160, centerZ / 128));
      const lotHeight = 13 + seededRandom() * 17 + coreFactor * 18;
      const towerHeight = 18 + seededRandom() * 18 + coreFactor * 64;
      const rearHeight = 10 + seededRandom() * 14 + coreFactor * 10;
      const materialOffset = (blockNumber + xi * 2 + zi) % buildingMaterials.length;
      const lots = [
        { dx: -9, dz: -8, width: 14, depth: 13, height: towerHeight, material: buildingMaterials[materialOffset] },
        { dx: 9, dz: 5, width: 11, depth: 14, height: lotHeight, material: buildingMaterials[(materialOffset + 2) % buildingMaterials.length] },
        { dx: -5, dz: 10, width: 9, depth: 7, height: rearHeight, material: buildingMaterials[(materialOffset + 4) % buildingMaterials.length] },
      ];
      for (const lot of lots) {
        createBuilding(centerX + lot.dx, centerZ + lot.dz, lot.width, lot.depth, lot.height, lot.material, buildingNumber, (blockNumber + buildingNumber) % 5);
        buildingNumber += 1;
      }
      if ((xi + zi) % 2 === 0) {
        createTree(centerX - 14.3, centerZ - 14.3, blockNumber % 3);
        createTree(centerX + 14.3, centerZ + 14.3, (blockNumber + 1) % 3);
      }
      if (blockNumber % 3 !== 0) {
        createCar(centerX - 14.2, centerZ + 6.8, Math.PI / 2, blockNumber % 2 ? '#cf7968' : '#5bb8ae', `VEH-${String(blockNumber).padStart(3, '0')}`);
      }
      blockNumber += 1;
    }
  }
  createTree(-116, 102, 1);
  createTree(117, -97, 2);
}

function addCivicPlaza() {
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(30, 0.22, 24), texturedMaterial('stone', 5.5, 4.2, 'civic-plaza'));
  plaza.position.set(0, 0.19, -40);
  plaza.receiveShadow = true;
  infrastructureRoot.add(plaza);
  const water = new THREE.Mesh(new THREE.BoxGeometry(10, 0.13, 5), solidMaterial('#327d96', { color: '#327d96', emissive: '#0d4658', emissiveIntensity: 0.45, roughness: 0.12, metalness: 0.35 }));
  water.position.set(0, 0.37, -40);
  infrastructureRoot.add(water);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.1, 8, 48), emissiveMaterial('#76e5d5', 1.2));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.48, -40);
  infrastructureRoot.add(ring);
  for (let index = 0; index < 5; index += 1) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.56, 2.4), texturedMaterial('brick', 1.2, 1.2, `plaza-planter-${index}`));
    planter.position.set(-12 + index * 6, 0.48, -51.5);
    planter.receiveShadow = true;
    infrastructureRoot.add(planter);
    createTree(-12 + index * 6, -51.5, index % 3);
  }
}

function createDiagnosticGrid() {
  clearGroup(gridRoot);
  const grid = new THREE.GridHelper(CITY_WIDTH, CITY_WIDTH / GRID.cellSize, 0x78e6da, 0x1c4b51);
  grid.position.set(0, 0.055, 0);
  const materials = Array.isArray(grid.material) ? grid.material : [grid.material];
  materials.forEach((material) => { material.transparent = true; material.opacity = 0.34; material.depthTest = false; });
  gridRoot.add(grid);
  for (let column = 0; column <= CITY_WIDTH / GRID.cellSize; column += 4) {
    const x = GRID.origin.x + column * GRID.cellSize;
    const label = makeLabelSprite(`H${String(column).padStart(2, '0')}`, '#6cbfc2', 0.52);
    label.position.set(x, 0.25, GRID.sceneBounds.min.z + 0.7);
    gridRoot.add(label);
  }
  for (let row = 0; row <= CITY_DEPTH / GRID.cellSize; row += 4) {
    const z = GRID.origin.z + row * GRID.cellSize;
    const label = makeLabelSprite(`R${String(row).padStart(2, '0')}`, '#6cbfc2', 0.52);
    label.position.set(GRID.sceneBounds.min.x + 0.9, 0.25, z);
    gridRoot.add(label);
  }
  const compass = new THREE.Group();
  compass.position.set(GRID.sceneBounds.min.x + 8, 0.2, GRID.sceneBounds.min.z + 8);
  compass.add(new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(), 6, 0x6ed8d2, 1, 0.6));
  compass.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 6, 0xf0b45d, 1, 0.6));
  const north = makeLabelSprite('NORTH', '#6ed8d2', 0.62);
  north.position.set(0, 0.7, -6.8);
  compass.add(north);
  const east = makeLabelSprite('EAST', '#f0b45d', 0.62);
  east.position.set(7.6, 0.7, 0);
  compass.add(east);
  gridRoot.add(compass);
}

function createDiagnosticOverlays(report) {
  clearGroup(labelRoot);
  clearGroup(proxyRoot);
  clearGroup(issueRoot);
  for (const record of records) {
    const color = record.category === 'high-rise' ? '#f3aa69' : record.category === 'vegetation' ? '#7fe2a8' : '#78e6da';
    const bounds = new THREE.Box3(new THREE.Vector3(record.bounds.min.x, record.bounds.min.y, record.bounds.min.z), new THREE.Vector3(record.bounds.max.x, record.bounds.max.y, record.bounds.max.z));
    if (record.category !== 'vehicle' || record.id.endsWith('001')) {
      const helper = new THREE.Box3Helper(bounds, new THREE.Color(color));
      helper.material.transparent = true;
      helper.material.opacity = 0.52;
      helper.material.depthTest = false;
      proxyRoot.add(helper);
    }
    const labelPosition = new THREE.Vector3((record.bounds.min.x + record.bounds.max.x) / 2, record.bounds.max.y + 1.3, (record.bounds.min.z + record.bounds.max.z) / 2);
    const label = makeLabelSprite(`${record.id} · ${record.grid.label}`, color, record.category === 'high-rise' ? 0.78 : 0.56);
    label.position.copy(labelPosition);
    labelRoot.add(label);
    if (record.collisionProxy) {
      const proxyBounds = new THREE.Box3(new THREE.Vector3(record.collisionProxy.min.x, record.collisionProxy.min.y, record.collisionProxy.min.z), new THREE.Vector3(record.collisionProxy.max.x, record.collisionProxy.max.y, record.collisionProxy.max.z));
      const proxyHelper = new THREE.Box3Helper(proxyBounds, new THREE.Color(0x6d9fff));
      proxyHelper.material.transparent = true;
      proxyHelper.material.opacity = 0.3;
      proxyHelper.material.depthTest = false;
      proxyRoot.add(proxyHelper);
    }
  }
  for (const issue of report.issues) {
    const record = recordById.get(issue.assetId);
    if (!record) continue;
    const markerPosition = new THREE.Vector3((record.bounds.min.x + record.bounds.max.x) / 2, record.bounds.max.y + 1.9, (record.bounds.min.z + record.bounds.max.z) / 2);
    const marker = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 10), new THREE.MeshBasicMaterial({ color: issueColor(issue.severity), depthTest: false }));
    marker.position.copy(markerPosition);
    marker.renderOrder = 30;
    issueRoot.add(marker);
    const markerLabel = makeLabelSprite(`${issue.issueId} · ${issue.type}`, issue.severity === 'CRITICAL' ? '#ff5470' : '#ff9068', 0.64);
    markerLabel.position.set(markerPosition.x, markerPosition.y + 1.15, markerPosition.z);
    issueRoot.add(markerLabel);
  }
  updateOverlayVisibility();
  renderSelection();
}

function updateOverlayVisibility() {
  gridRoot.visible = state.gridVisible;
  labelRoot.visible = state.labelsVisible;
  proxyRoot.visible = state.proxiesVisible;
  issueRoot.visible = state.issuesVisible && state.inspection;
}

function renderSelection() {
  clearGroup(selectionRoot);
  const record = state.selectedId ? recordById.get(state.selectedId) : null;
  if (!record) return;
  const box = new THREE.Box3(new THREE.Vector3(record.bounds.min.x, record.bounds.min.y, record.bounds.min.z), new THREE.Vector3(record.bounds.max.x, record.bounds.max.y, record.bounds.max.z));
  const helper = new THREE.Box3Helper(box, new THREE.Color(0xfff1a8));
  helper.material.transparent = true;
  helper.material.opacity = 1;
  helper.material.depthTest = false;
  selectionRoot.add(helper);
  const anchor = new THREE.Vector3((record.bounds.min.x + record.bounds.max.x) / 2, record.bounds.max.y + 0.2, (record.bounds.min.z + record.bounds.max.z) / 2);
  selectionRoot.add(makeLine(anchor, new THREE.Vector3(anchor.x, 0.2, anchor.z), 0xfff1a8, 0.9));
}

function updateSelectionPanel() {
  const record = state.selectedId ? recordById.get(state.selectedId) : null;
  if (!record) {
    $('#selected-title').textContent = 'Nothing selected';
    $('#selected-meta').textContent = 'Click a building, road prop or kit module in the viewport.';
    $('#selected-grid').innerHTML = '<span><small>GRID</small><b>—</b></span><span><small>SIZE</small><b>—</b></span><span><small>SURFACE</small><b>—</b></span><span><small>STATUS</small><b>—</b></span>';
    return;
  }
  $('#selected-title').textContent = record.name;
  $('#selected-meta').textContent = `${record.id} · ${record.category.toUpperCase()} · ${record.source}`;
  $('#selected-grid').innerHTML = `<span><small>GRID</small><b>${record.grid.label}</b></span><span><small>SIZE</small><b>${formatMeters(record.size.x)} × ${formatMeters(record.size.y)} × ${formatMeters(record.size.z)}</b></span><span><small>SURFACE</small><b>${materialCatalog[record.materialKey]?.id ?? 'KIT MODULE'}</b></span><span><small>STATUS</small><b class="pass-text">${record.validationStatus}</b></span>`;
}

let latestReport = null;
function runValidation() {
  latestReport = validateLayout(records, GRID.sceneBounds);
  records.forEach((record) => { record.validationStatus = latestReport.issues.some((issue) => issue.assetId === record.id) ? 'REVIEW' : 'GROUNDED'; });
  const count = latestReport.counts.errors;
  $('#issue-count').textContent = `${count} open`;
  $('#validation-status').textContent = latestReport.status === 'passed' ? 'VALIDATED' : 'REVIEW REQUIRED';
  $('#validation-summary').textContent = count ? `${count} blocking issue${count === 1 ? '' : 's'} need attention.` : `${latestReport.counts.records} records / all grounding and proxy checks pass.`;
  $('#validation-score').textContent = count ? `${count}` : '100%';
  $('#record-count').textContent = `${records.length} assets`;
  $('#footer-status').textContent = count ? 'NORTHSTAR / REVIEW' : 'NORTHSTAR / VALIDATED';
  createDiagnosticOverlays(latestReport);
  updateSelectionPanel();
  return latestReport;
}

function setInspectionMode(enabled) {
  state.inspection = enabled;
  if (enabled) {
    state.gridVisible = true;
    state.labelsVisible = true;
    state.proxiesVisible = true;
    $('#inspection-button').textContent = 'Beauty mode';
    $('#inspection-button').classList.add('is-active');
  } else {
    state.gridVisible = false;
    state.labelsVisible = false;
    state.proxiesVisible = false;
    $('#inspection-button').textContent = 'Inspection mode';
    $('#inspection-button').classList.remove('is-active');
  }
  $('#grid-toggle').checked = state.gridVisible;
  $('#labels-toggle').checked = state.labelsVisible;
  $('#proxies-toggle').checked = state.proxiesVisible;
  updateOverlayVisibility();
  showToast(enabled ? 'Inspection layers on · grid, IDs, proxies' : 'Beauty presentation restored');
}

const cameraPresets = {
  overview: { position: [112, 86, 126], target: [0, 17, 0], fov: 48 },
  street: { position: [-31, 2.4, -48], target: [-4, 5.5, -9], fov: 58 },
  roofline: { position: [38, 56, 72], target: [0, 28, 0], fov: 46 },
};

function setCameraPreset(name) {
  const preset = cameraPresets[name];
  if (!preset) return;
  state.navMode = 'showcase';
  state.tourPlaying = false;
  orbit.enabled = true;
  camera.position.set(...preset.position);
  camera.fov = preset.fov;
  camera.updateProjectionMatrix();
  orbit.target.set(...preset.target);
  orbit.update();
  document.querySelectorAll('.preset-card').forEach((button) => button.classList.toggle('is-active', button.dataset.preset === name));
  setNavMode('showcase');
  showToast(`${name[0].toUpperCase()}${name.slice(1)} camera applied`);
}

const tourStops = [
  { position: new THREE.Vector3(126, 78, 132), target: new THREE.Vector3(0, 22, 0), duration: 7 },
  { position: new THREE.Vector3(76, 42, 82), target: new THREE.Vector3(18, 30, 0), duration: 6 },
  { position: new THREE.Vector3(-64, 24, 58), target: new THREE.Vector3(-10, 12, -24), duration: 6 },
  { position: new THREE.Vector3(-112, 56, -76), target: new THREE.Vector3(0, 26, 20), duration: 7 },
  { position: new THREE.Vector3(44, 18, -96), target: new THREE.Vector3(0, 10, -40), duration: 5 },
];
let tourIndex = 0;
let tourElapsed = 0;
let tourFromPosition = tourStops[0].position.clone();
let tourFromTarget = tourStops[0].target.clone();

function beginTour() {
  state.tourPlaying = true;
  state.navMode = 'tour';
  orbit.enabled = false;
  tourIndex = 0;
  tourElapsed = 0;
  tourFromPosition.copy(camera.position);
  tourFromTarget.copy(orbit.target);
  setNavMode('tour');
  $('#tour-button').innerHTML = '<span>Ⅱ</span> Pause city pass';
}

function stopTour() {
  state.tourPlaying = false;
  state.navMode = 'showcase';
  orbit.enabled = true;
  setNavMode('showcase');
  $('#tour-button').innerHTML = '<span>▶</span> Play city pass';
}

function updateTour(delta) {
  if (!state.tourPlaying) return;
  const stop = tourStops[tourIndex];
  tourElapsed += delta;
  const progress = THREE.MathUtils.smoothstep(Math.min(tourElapsed / stop.duration, 1), 0, 1);
  camera.position.lerpVectors(tourFromPosition, stop.position, progress);
  orbit.target.lerpVectors(tourFromTarget, stop.target, progress);
  camera.lookAt(orbit.target);
  if (progress >= 1) {
    tourIndex = (tourIndex + 1) % tourStops.length;
    tourElapsed = 0;
    tourFromPosition.copy(camera.position);
    tourFromTarget.copy(orbit.target);
  }
}

function setNavMode(mode) {
  state.navMode = mode;
  state.tourPlaying = mode === 'tour';
  orbit.enabled = mode === 'showcase';
  document.querySelectorAll('.mode-tab').forEach((button) => button.classList.toggle('is-active', button.dataset.nav === mode));
  $('#nav-status').textContent = mode === 'showcase' ? 'SHOWCASE CAMERA' : mode === 'walk' ? 'WALK MODE / POINTER LOCK' : 'AUTO CITY PASS';
  $('#walk-help').classList.toggle('is-visible', mode === 'walk');
  if (mode === 'walk') {
    state.tourPlaying = false;
    camera.position.set(-31, 1.75, -48);
    camera.rotation.set(0, 0.2, 0);
    camera.fov = 68;
    camera.updateProjectionMatrix();
  }
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('is-visible');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('is-visible'), 2800);
}

function downloadJson(payload, filename) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function downloadSourceDossier() {
  downloadJson({
    project: 'tessera-city-showcase',
    scene: 'NORTHSTAR-DISTRICT',
    grid: GRID,
    sources: [
      { repository: 'surface-material-lab', url: 'https://github.com/JaronKBragg7337/surface-material-lab', license: 'MIT code / CC0-1.0 supplied user-authored source photos', runtimeMaterials: Object.values(materialCatalog).map((material) => ({ id: material.id, name: material.name, file: material.file })) },
      { repository: 'cinematic-inspection-lab', url: 'https://github.com/JaronKBragg7337/cinematic-inspection-lab', license: 'CC0-1.0', concepts: ['stable IDs', 'grid labels', 'inspection mode', 'grounding and issue language'] },
      { repository: 'tessera-worldkit', url: 'https://github.com/JaronKBragg7337/tessera-worldkit', license: '0BSD code / CC0-1.0 assets', concepts: ['placement contract', 'support datum', 'occupancy/collision proxy'] },
      { repository: 'asset-pack-ue-threejs-blender-unity', url: 'https://github.com/JaronKBragg7337/asset-pack-ue-threejs-blender-unity', license: 'CC0-1.0', concepts: ['modular GLB kit', '4m module discipline', 'procedural prop language'] },
    ],
    generatedAt: new Date().toISOString(),
  }, 'NORTHSTAR-SOURCE-DOSSIER.json');
  showToast('Source dossier downloaded');
}

function captureImage() {
  renderer.render(scene, camera);
  const anchor = document.createElement('a');
  anchor.download = `NORTHSTAR-${state.inspection ? 'INSPECTION' : 'BEAUTY'}.png`;
  anchor.href = renderer.domElement.toDataURL('image/png');
  anchor.click();
  showToast('Viewport capture downloaded');
}

function exportRuntimeState() {
  downloadJson({
    schemaVersion: '0.1.0',
    sceneId: 'NORTHSTAR-DISTRICT',
    grid: GRID,
    mode: state,
    camera: { position: camera.position.toArray(), target: orbit.target.toArray(), fov: camera.fov },
    validation: latestReport,
    selectedAssetId: state.selectedId,
  }, 'NORTHSTAR-RUNTIME-STATE.json');
  showToast('Runtime state downloaded');
}

function updateLighting(value) {
  state.lighting = value;
  const presets = {
    'blue-hour': { sky: '#081116', fog: '#081116', hemi: 1.55, sun: 2.2, sunColor: 0xffb37d, fill: 1.8, glow: 38, exposure: 1.12 },
    daylight: { sky: '#88a9bd', fog: '#88a9bd', hemi: 2.2, sun: 4.8, sunColor: 0xffe0bb, fill: 1.0, glow: 14, exposure: 1.0 },
    night: { sky: '#04070b', fog: '#04070b', hemi: 0.65, sun: 0.45, sunColor: 0x5a83a6, fill: 0.82, glow: 64, exposure: 1.25 },
  };
  const preset = presets[value] ?? presets['blue-hour'];
  scene.background.set(preset.sky);
  scene.fog.color.set(preset.fog);
  hemiLight.intensity = preset.hemi;
  sunLight.intensity = preset.sun;
  sunLight.color.setHex(preset.sunColor);
  fillLight.intensity = preset.fill;
  cityGlow.intensity = preset.glow;
  renderer.toneMappingExposure = preset.exposure;
  showToast(`${value.replace('-', ' ')} atmosphere applied`);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function selectFromPointer(event) {
  if (state.navMode === 'walk' && document.pointerLockElement === canvas) return;
  const bounds = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
  pointer.y = -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(interactiveObjects, true);
  const hit = hits.find((item) => item.object.userData.assetId);
  if (!hit) return;
  state.selectedId = hit.object.userData.assetId;
  renderSelection();
  updateSelectionPanel();
  const record = recordById.get(state.selectedId);
  showToast(`${record?.id ?? state.selectedId} selected · ${record?.grid.label ?? ''}`);
}

const keys = new Set();
let pointerLocked = false;
let yaw = 0.2;
let pitch = 0;
function canOccupy(position) {
  const radius = 0.48;
  for (const record of records) {
    if (!record.solid || record.category === 'vegetation' || record.category === 'vehicle' || record.parentId) continue;
    const bounds = record.collisionProxy;
    if (position.y < bounds.min.y - 1 || position.y > bounds.max.y + 0.4) continue;
    const closestX = THREE.MathUtils.clamp(position.x, bounds.min.x, bounds.max.x);
    const closestZ = THREE.MathUtils.clamp(position.z, bounds.min.z, bounds.max.z);
    if ((position.x - closestX) ** 2 + (position.z - closestZ) ** 2 < radius * radius) return false;
  }
  return true;
}

function updateWalk(delta) {
  if (state.navMode !== 'walk') return;
  camera.rotation.set(pitch, yaw, 0);
  const forward = new THREE.Vector3(Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
  const move = new THREE.Vector3();
  if (keys.has('KeyW')) move.add(forward);
  if (keys.has('KeyS')) move.sub(forward);
  if (keys.has('KeyD')) move.add(right);
  if (keys.has('KeyA')) move.sub(right);
  if (move.lengthSq() > 0) {
    const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 24 : 12;
    move.normalize().multiplyScalar(speed * delta);
    const xCandidate = camera.position.clone();
    xCandidate.x += move.x;
    if (canOccupy(xCandidate)) camera.position.x = xCandidate.x;
    const zCandidate = camera.position.clone();
    zCandidate.z += move.z;
    if (canOccupy(zCandidate)) camera.position.z = zCandidate.z;
  }
  if (keys.has('KeyQ')) camera.position.y -= 12 * delta;
  if (keys.has('KeyE')) camera.position.y += 12 * delta;
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, GRID.sceneBounds.min.x + 1, GRID.sceneBounds.max.x - 1);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, GRID.sceneBounds.min.z + 1, GRID.sceneBounds.max.z - 1);
  camera.position.y = THREE.MathUtils.clamp(camera.position.y, 1.55, GRID.sceneBounds.max.y - 2);
}

canvas.addEventListener('click', (event) => {
  if (state.navMode === 'walk' && document.pointerLockElement !== canvas) canvas.requestPointerLock();
  selectFromPointer(event);
});
document.addEventListener('pointerlockchange', () => { pointerLocked = document.pointerLockElement === canvas; });
window.addEventListener('mousemove', (event) => {
  if (!pointerLocked || state.navMode !== 'walk') return;
  yaw -= event.movementX * 0.0022;
  pitch -= event.movementY * 0.0022;
  pitch = THREE.MathUtils.clamp(pitch, -Math.PI / 2.05, Math.PI / 2.05);
});
window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) return;
  if (state.navMode === 'walk') keys.add(event.code);
  if (event.code === 'KeyI') setInspectionMode(!state.inspection);
  if (event.code === 'KeyG') { state.gridVisible = !state.gridVisible; $('#grid-toggle').checked = state.gridVisible; updateOverlayVisibility(); }
  if (event.code === 'Escape') { keys.clear(); if (state.navMode === 'walk') document.exitPointerLock?.(); }
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
});
window.addEventListener('keyup', (event) => keys.delete(event.code));

document.querySelectorAll('.mode-tab').forEach((button) => button.addEventListener('click', () => {
  const mode = button.dataset.nav;
  if (mode === 'tour') {
    if (state.tourPlaying) stopTour(); else beginTour();
  } else setNavMode(mode);
}));
document.querySelectorAll('.preset-card').forEach((button) => button.addEventListener('click', () => setCameraPreset(button.dataset.preset)));
$('#tour-button').addEventListener('click', () => { if (state.tourPlaying) stopTour(); else beginTour(); });
$('#inspection-button').addEventListener('click', () => setInspectionMode(!state.inspection));
$('#source-button').addEventListener('click', downloadSourceDossier);
$('#lighting-select').addEventListener('change', (event) => updateLighting(event.target.value));
$('#grid-toggle').addEventListener('change', (event) => { state.gridVisible = event.target.checked; updateOverlayVisibility(); });
$('#labels-toggle').addEventListener('change', (event) => { state.labelsVisible = event.target.checked; updateOverlayVisibility(); });
$('#proxies-toggle').addEventListener('change', (event) => { state.proxiesVisible = event.target.checked; updateOverlayVisibility(); });
$('#issues-toggle').addEventListener('change', (event) => { state.issuesVisible = event.target.checked; updateOverlayVisibility(); });
$('#clear-selection').addEventListener('click', () => { state.selectedId = null; renderSelection(); updateSelectionPanel(); });
$('#validation-status').addEventListener('click', () => { runValidation(); showToast('Validation re-run · deterministic report refreshed'); });

await Promise.all(Object.keys(materialCatalog).map(waitForBaseTexture));
createGround();
addRoadNetwork();
createCityBlocks();
addCivicPlaza();
createDiagnosticGrid();
latestReport = runValidation();
updateLighting('blue-hour');
setCameraPreset('overview');

const loader = new GLTFLoader();
const tesseraFileNames = [
  'wall.straight.4m.glb', 'wall.corner.4m.glb', 'wall.window.4m.glb', 'wall.doorway.4m.glb', 'floor.slab.4m.glb', 'column.3m.glb', 'beam.4m.glb', 'railing.4m.glb', 'roof.panel.4m.glb', 'stair.straight.4m.glb', 'prop.crate.small.glb',
];
const modkitFileNames = [
  'SM_Wall_Damaged_4m.glb', 'SM_Wall_Reinforced_4m.glb', 'SM_Wall_Window_4m.glb', 'SM_Wall_Doorway_4m.glb', 'SM_Roof_Flat_4m.glb', 'SM_Roof_Pitched_4m.glb', 'SM_Roof_Trim_4m.glb', 'SM_Pillar_3m.glb', 'SM_Stairs_4m.glb', 'SM_Railing_4m.glb', 'SM_Barrel.glb', 'SM_Crate_Stack.glb', 'SM_Rubble_Pile.glb', 'SM_Pipe_2m.glb', 'SM_Vent_Wall.glb', 'SM_Sign_Wall.glb', 'SM_Pallet.glb',
];

async function loadKitModules() {
  let tesseraCatalog = null;
  try {
    tesseraCatalog = await fetch(assetUrl('assets/tessera/catalog.json')).then((response) => {
      if (!response.ok) throw new Error(`catalog request failed (${response.status})`);
      return response.json();
    });
  } catch {
    tesseraCatalog = { assets: [] };
  }
  const templates = new Map();
  const total = tesseraFileNames.length + modkitFileNames.length;
  let loaded = 0;
  const loadOne = async (file, source, materialKey) => {
    try {
      const gltf = await loader.loadAsync(assetUrl(`assets/${source}/${file}`));
      const root = gltf.scene;
      root.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
        object.material = texturedMaterial(materialKey, 1.4, 1.4, `kit-${source}-${file}`);
      });
      templates.set(file, { root, source, materialKey });
    } catch (error) {
      console.warn(`Module ${file} unavailable`, error);
    } finally {
      loaded += 1;
      bootProgressBar.style.width = `${Math.round((loaded / total) * 100)}%`;
      bootDetail.textContent = `${loaded} / ${total} modules`;
    }
  };
  await Promise.all([
    ...tesseraFileNames.map((file) => loadOne(file, 'tessera', 'paversB')),
    ...modkitFileNames.map((file) => loadOne(file, 'modkit', 'brick')),
  ]);

  const placements = [
    { file: 'wall.straight.4m.glb', source: 'tessera', position: [-14, 0.34, -53], rotation: Math.PI / 2, material: 'stone', name: 'Tessera civic wall' },
    { file: 'wall.corner.4m.glb', source: 'tessera', position: [-10, 0.34, -53], rotation: Math.PI, material: 'stone', name: 'Tessera civic corner' },
    { file: 'wall.window.4m.glb', source: 'tessera', position: [10, 0.34, -53], rotation: Math.PI, material: 'brick', name: 'Tessera window module' },
    { file: 'wall.doorway.4m.glb', source: 'tessera', position: [14, 0.34, -53], rotation: Math.PI, material: 'brick', name: 'Tessera doorway module' },
    { file: 'column.3m.glb', source: 'tessera', position: [-8, 0.34, -47], rotation: 0, material: 'concrete', name: 'Tessera support column' },
    { file: 'beam.4m.glb', source: 'tessera', position: [0, 3.2, -53], rotation: 0, material: 'concrete', name: 'Tessera beam' },
    { file: 'railing.4m.glb', source: 'tessera', position: [7, 0.34, -47], rotation: 0, material: 'metal', name: 'Tessera railing' },
    { file: 'roof.panel.4m.glb', source: 'tessera', position: [12, 3.8, -47], rotation: 0, material: 'redBrick', name: 'Tessera roof panel' },
    { file: 'SM_Wall_Damaged_4m.glb', source: 'modkit', position: [-6.98, 10.4, 10], rotation: Math.PI / 2, material: 'roughBrick', name: 'ModKit damaged facade' },
    { file: 'SM_Wall_Reinforced_4m.glb', source: 'modkit', position: [6.98, 15.2, 10], rotation: -Math.PI / 2, material: 'scored', name: 'ModKit reinforced facade' },
    { file: 'SM_Roof_Pitched_4m.glb', source: 'modkit', position: [42, 12.4, -30], rotation: 0, material: 'redBrick', name: 'ModKit pitched roof' },
    { file: 'SM_Roof_Trim_4m.glb', source: 'modkit', position: [46, 10.2, -29], rotation: 0, material: 'stone', name: 'ModKit roof trim' },
    { file: 'SM_Pillar_3m.glb', source: 'modkit', position: [50, 0.34, -34], rotation: 0, material: 'concrete', name: 'ModKit pillar' },
    { file: 'SM_Stairs_4m.glb', source: 'modkit', position: [54, 0.34, -34], rotation: Math.PI / 2, material: 'paversA', name: 'ModKit stairs' },
    { file: 'SM_Railing_4m.glb', source: 'modkit', position: [57, 0.34, -33], rotation: Math.PI / 2, material: 'stone', name: 'ModKit railing' },
    { file: 'SM_Vent_Wall.glb', source: 'modkit', position: [-63.5, 8.4, 42], rotation: Math.PI / 2, material: 'brick', name: 'ModKit wall vent' },
    { file: 'SM_Pipe_2m.glb', source: 'modkit', position: [-60, 7.6, 42], rotation: 0, material: 'wood', name: 'ModKit pipe run' },
    { file: 'SM_Sign_Wall.glb', source: 'modkit', position: [26.4, 6.2, 22], rotation: -Math.PI / 2, material: 'redBrick', name: 'ModKit sign wall' },
    { file: 'SM_Rubble_Pile.glb', source: 'modkit', position: [-112, 0.34, 42], rotation: 0, material: 'rock', name: 'ModKit rubble pile' },
    { file: 'SM_Crate_Stack.glb', source: 'modkit', position: [-108, 0.34, 42], rotation: 0.2, material: 'wood', name: 'ModKit crate stack' },
    { file: 'SM_Pallet.glb', source: 'modkit', position: [-104, 0.34, 42], rotation: 0, material: 'wood', name: 'ModKit pallet' },
    { file: 'SM_Barrel.glb', source: 'modkit', position: [-101, 0.34, 42], rotation: 0, material: 'wood', name: 'ModKit barrel' },
  ];
  for (let index = 0; index < placements.length; index += 1) {
    const placement = placements[index];
    const template = templates.get(placement.file);
    if (!template) continue;
    const root = template.root.clone(true);
    root.position.set(...placement.position);
    root.rotation.y = placement.rotation;
    root.traverse((object) => {
      if (!object.isMesh) return;
      object.material = texturedMaterial(placement.material === 'metal' ? 'stone' : placement.material, 1.2, 1.2, `placement-${placement.file}`);
      object.castShadow = true;
      object.receiveShadow = true;
    });
    const size = placement.source === 'tessera' ? { width: 4, height: placement.file.includes('column') ? 3 : placement.file.includes('beam') ? 0.4 : 3, depth: 0.3 } : { width: 4, height: placement.file.includes('Pillar') ? 3 : 2.7, depth: 0.42 };
    const id = `${placement.source === 'tessera' ? 'TESSERA' : 'MODKIT'}-${String(index + 1).padStart(3, '0')}`;
    const record = addRecord({ id, name: placement.name, category: 'kit module', source: placement.source === 'tessera' ? 'tessera-worldkit / CC0' : 'asset-pack-ue-threejs-blender-unity / CC0', materialKey: placement.material === 'metal' ? 'stone' : placement.material, x: placement.position[0], y: placement.position[1], z: placement.position[2], width: size.width, height: size.height, depth: size.depth, solid: false, parentId: null, intersectionGroup: 'kit' });
    root.userData.assetId = record.id;
    root.traverse((object) => { if (object.isMesh) markInteractive(object, record); });
    loadedRoot.add(root);
  }
  runValidation();
  const catalogCount = tesseraCatalog?.assets?.length ?? 0;
  $('#loaded-count').textContent = `${templates.size} GLBs loaded`;
  bootCopy.textContent = `City grid live · ${catalogCount} Tessera catalog records indexed · photographed surfaces wrapped.`;
  bootDetail.textContent = `${templates.size} / ${total} modules ready`;
  window.setTimeout(() => bootScreen.classList.add('is-hidden'), 520);
}

void loadKitModules();

let lastTime = performance.now();
let fpsFrames = 0;
let fpsWindowStart = lastTime;
function resize() {
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
window.addEventListener('resize', resize);
resize();

function animate(now) {
  const delta = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  updateWalk(delta);
  updateTour(delta);
  if (state.navMode === 'showcase') orbit.update();
  cityGlow.position.x = Math.sin(now * 0.00014) * 25;
  cityGlow.position.z = Math.cos(now * 0.00012) * 25;
  renderer.render(scene, camera);
  fpsFrames += 1;
  if (now - fpsWindowStart > 1000) {
    const fps = Math.round((fpsFrames * 1000) / (now - fpsWindowStart));
    $('#fps-readout').textContent = `${fps} FPS`;
    fpsFrames = 0;
    fpsWindowStart = now;
  }
  const gridPosition = gridAddressFromWorld(camera.position);
  $('#camera-readout').textContent = `CAM ${camera.position.x.toFixed(1)} / ${camera.position.y.toFixed(1)} / ${camera.position.z.toFixed(1)}`;
  $('#grid-readout').textContent = gridPosition.label;
  $('#draw-readout').textContent = `DRAW ${renderer.info.render.calls}`;
}
renderer.setAnimationLoop(animate);

window.NORTHSTAR = {
  GRID,
  records,
  validate: runValidation,
  parseGridLabel,
  worldFromGrid,
  state,
  scene,
};
