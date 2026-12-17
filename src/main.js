import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildFurniture } from './furniture.js';

// ---------- Scene & Renderer ----------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();

// Subtle procedural environment map for glass & metal reflections
const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environment = envTex;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 350);

// ---------- Sky Dome & Ground Context ----------
const skyGeo = new THREE.SphereGeometry(220, 32, 20);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    topColor: { value: new THREE.Color('#4a7eb5') },
    horizonColor: { value: new THREE.Color('#f4d5b1') },
    bottomColor: { value: new THREE.Color('#c8baa8') },
  },
  vertexShader: `
    varying vec3 vWorldPosition;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPosition = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 topColor;
    uniform vec3 horizonColor;
    uniform vec3 bottomColor;
    varying vec3 vWorldPosition;
    void main() {
      float h = normalize(vWorldPosition).y;
      vec3 col = h >= 0.0
        ? mix(horizonColor, topColor, pow(h, 0.55))
        : mix(horizonColor, bottomColor, pow(-h, 0.5));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
const skyDome = new THREE.Mesh(skyGeo, skyMat);
scene.add(skyDome);
scene.fog = new THREE.FogExp2('#e7d8c6', 0.0045);

// Surrounding architectural site plane (sits just below ground slab at y = -0.18)
const siteGroup = new THREE.Group();
const lawnGeo = new THREE.PlaneGeometry(240, 240);
const lawnMat = new THREE.MeshStandardMaterial({ color: '#6b7d5c', roughness: 0.95, metalness: 0.0 });
const lawn = new THREE.Mesh(lawnGeo, lawnMat);
lawn.rotation.x = -Math.PI / 2;
lawn.position.y = -0.22;
lawn.receiveShadow = true;
siteGroup.add(lawn);

const plazaGeo = new THREE.BoxGeometry(48, 0.08, 48);
const plazaMat = new THREE.MeshStandardMaterial({ color: '#cec4b6', roughness: 0.85, metalness: 0.0 });
const plaza = new THREE.Mesh(plazaGeo, plazaMat);
plaza.position.set(1.0, -0.20, -4.0);
plaza.receiveShadow = true;
siteGroup.add(plaza);
scene.add(siteGroup);

// ---------- Lighting Presets ----------
const hemiLight = new THREE.HemisphereLight('#fff4e4', '#8e8477', 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#ffe4c2', 2.4);
sunLight.position.set(28, 32, 22);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 110;
const d = 32;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.025;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight('#b9d4f2', 0.55);
fillLight.position.set(-24, 18, -20);
scene.add(fillLight);

const LIGHTING_PRESETS = [
  {
    name: '☀ Golden Hour',
    top: '#4a7eb5', horizon: '#f4d5b1', bottom: '#c8baa8', fog: '#e7d8c6',
    sunColor: '#ffe0b5', sunInt: 2.5, sunPos: [28, 26, 22],
    hemiInt: 0.85, fillInt: 0.5, exposure: 1.08,
  },
  {
    name: '🌤 Midday',
    top: '#2e78c7', horizon: '#cfe6f7', bottom: '#d2cfc9', fog: '#dbe8f3',
    sunColor: '#fffaf0', sunInt: 2.7, sunPos: [16, 44, 18],
    hemiInt: 1.05, fillInt: 0.65, exposure: 1.05,
  },
  {
    name: '🌙 Twilight',
    top: '#0c162b', horizon: '#2e3c5e', bottom: '#161b26', fog: '#1b2438',
    sunColor: '#9eb8e8', sunInt: 0.9, sunPos: [-22, 18, 24],
    hemiInt: 0.55, fillInt: 0.45, exposure: 0.95,
  },
];
let currentLightIdx = 0;

function applyLighting(idx) {
  currentLightIdx = idx % LIGHTING_PRESETS.length;
  const p = LIGHTING_PRESETS[currentLightIdx];
  skyMat.uniforms.topColor.value.set(p.top);
  skyMat.uniforms.horizonColor.value.set(p.horizon);
  skyMat.uniforms.bottomColor.value.set(p.bottom);
  scene.fog.color.set(p.fog);
  sunLight.color.set(p.sunColor);
  sunLight.intensity = p.sunInt;
  sunLight.position.set(...p.sunPos);
  hemiLight.intensity = p.hemiInt;
  fillLight.intensity = p.fillInt;
  renderer.toneMappingExposure = p.exposure;
  document.getElementById('btn-light').textContent = p.name;
}

// ---------- Architectural PBR Materials ----------
const MATS = {
  wallExterior: new THREE.MeshStandardMaterial({ color: '#f3eee7', roughness: 0.84, metalness: 0.02 }),
  wallInterior: new THREE.MeshStandardMaterial({ color: '#eae3d9', roughness: 0.86, metalness: 0.01 }),
  floorMain: new THREE.MeshStandardMaterial({ color: '#d7c6b0', roughness: 0.56, metalness: 0.04 }),
  floorTerrace: new THREE.MeshStandardMaterial({ color: '#dfd6c8', roughness: 0.72, metalness: 0.02 }),
  poolBasin: new THREE.MeshStandardMaterial({ color: '#1b7a8c', roughness: 0.25, metalness: 0.1 }),
  roof: new THREE.MeshStandardMaterial({ color: '#383e46', roughness: 0.78, metalness: 0.08 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: '#cde7f5',
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.34,
    reflectivity: 0.92,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  railingGlass: new THREE.MeshPhysicalMaterial({
    color: '#d8effa',
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.3,
    reflectivity: 0.88,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  mullion: new THREE.MeshStandardMaterial({ color: '#242830', roughness: 0.32, metalness: 0.74 }),
  stair: new THREE.MeshStandardMaterial({ color: '#cbb9a1', roughness: 0.5, metalness: 0.04 }),
  doorWood: new THREE.MeshStandardMaterial({ color: '#7a5438', roughness: 0.44, metalness: 0.06 }),
  fallback: new THREE.MeshStandardMaterial({ color: '#ddd6cc', roughness: 0.75, metalness: 0.05 }),
};

// ---------- Model Loading & Categorization ----------
const wallColliders = [];
const walkableMeshes = [];
const minimapPolys = { walls: [], floors: [] };
let modelBounds = new THREE.Box3();
let waterMesh = null;
let furnitureGroup = null;

function classifyNodeName(name) {
  const n = (name || '').toLowerCase();
  if (n.includes('glazed') || n.includes('m_fixed')) return 'glass';
  if (n.includes('railing glass')) return 'railingGlass';
  if (n.includes('mullion') || n.includes('railing 1100') || n.includes('top rail') || n.includes('stringer')) return 'mullion';
  if (n.includes('basic roof')) return 'roof';
  if (n.includes('basic wall')) return n.includes('300mm') ? 'wallExterior' : 'wallInterior';
  if (n.includes('floor')) return 'floor';
  if (n.includes('stair') || n.includes('monolithic') || n.includes('non-monolithic') || n.includes('landing')) return 'stair';
  if (n.includes('door') || n.includes('porte') || n.includes('single-flush')) return 'doorWood';
  return 'fallback';
}

const loaderEl = document.getElementById('loader');
const statusEl = document.getElementById('loader-status');
const progressEl = document.getElementById('progress-bar');

const gltfLoader = new GLTFLoader();
gltfLoader.load(
  './models/floorplan.glb',
  (gltf) => {
    const root = gltf.scene;
    root.updateMatrixWorld(true);

    root.traverse((obj) => {
      if (!obj.isMesh) return;
      const cat = classifyNodeName(obj.name || obj.parent?.name || '');
      const box = new THREE.Box3().setFromObject(obj);

      if (cat === 'floor') {
        if (box.max.y < -0.5) {
          obj.material = MATS.poolBasin;
        } else if (box.max.y > 0.25 && box.max.y < 0.6) {
          obj.material = MATS.floorTerrace;
        } else {
          obj.material = MATS.floorMain;
        }
        walkableMeshes.push(obj);
        minimapPolys.floors.push({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z, y: box.max.y });
      } else if (cat === 'stair') {
        obj.material = MATS.stair;
        walkableMeshes.push(obj);
      } else if (cat === 'wallExterior' || cat === 'wallInterior') {
        obj.material = MATS[cat];
        wallColliders.push(obj);
        minimapPolys.walls.push({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z, minY: box.min.y, maxY: box.max.y });
      } else {
        obj.material = MATS[cat] || MATS.fallback;
      }

      const isGlass = cat === 'glass' || cat === 'railingGlass';
      obj.castShadow = !isGlass;
      obj.receiveShadow = true;
    });

    // Shimmering octagonal turquoise pool water tucked cleanly inside the stepped basin
    // (sits at y = 0.08, above the y = 0.0 base slab and below the y = 0.20 / 0.45 coping steps)
    const waterGeo = new THREE.CylinderGeometry(3.15, 3.15, 0.06, 8);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: '#1da2b8',
      emissive: '#0c4f5e',
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.86,
      reflectivity: 0.95,
    });
    waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.rotation.y = Math.PI / 8;
    waterMesh.scale.set(1.06, 1.0, 0.92);
    waterMesh.position.set(-1.04, 0.08, -12.53);
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);

    const poolGlow = new THREE.PointLight('#4de2f2', 1.8, 9, 1.6);
    poolGlow.position.set(-1.04, 0.35, -12.53);
    scene.add(poolGlow);

    scene.add(root);
    modelBounds.setFromObject(root);

    // Add real-scale quiet-luxury 3D furniture across all 3 levels & courtyard
    furnitureGroup = buildFurniture(walkableMeshes);
    scene.add(furnitureGroup);

    // Finish loading UI
    progressEl.style.width = '100%';
    statusEl.textContent = 'Ready to explore!';
    setTimeout(() => loaderEl.classList.add('fade-out'), 250);

    // Start in an inviting hero walk viewpoint
    setLevel(0, true);
  },
  (xhr) => {
    if (xhr.total) {
      const pct = Math.min(95, Math.round((xhr.loaded / xhr.total) * 100));
      progressEl.style.width = `${pct}%`;
      statusEl.textContent = `Loading 3D architecture... ${pct}%`;
    }
  },
  (err) => {
    console.error('Failed to load model:', err);
    statusEl.textContent = 'Error loading 3D floor plan.';
  }
);

// ---------- Navigation State (First-Person Walk + 3D Orbit) ----------
const EYE_HEIGHT = 1.68; // 5.5 ft
let mode = 'walk'; // 'walk' | 'orbit'
let currentLevel = 0;

const LEVELS = [
  { name: 'GROUND', y: 0.0, spawn: [11.5, 0.0, 9.5], lookAt: [2.0, 2.2, -3.0] },
  { name: 'LEVEL 2', y: 4.0, spawn: [6.0, 4.0, 2.0], lookAt: [2.0, 5.2, -5.0] },
  { name: 'LEVEL 3', y: 7.0, spawn: [-10.5, 7.0, 4.0], lookAt: [-10.5, 8.2, -6.0] },
];

const playerPos = new THREE.Vector3(11.5, EYE_HEIGHT, 9.5);
let yaw = 0.65;
let pitch = -0.04;

const orbitControls = new OrbitControls(camera, canvas);
orbitControls.enableDamping = true;
orbitControls.dampingFactor = 0.06;
orbitControls.maxPolarAngle = Math.PI * 0.49;
orbitControls.minDistance = 4;
orbitControls.maxDistance = 85;
orbitControls.target.set(1.2, 3.2, -4.0);
orbitControls.enabled = false;

function lookCameraAt(fromVec, toVec) {
  const dir = new THREE.Vector3().subVectors(toVec, fromVec).normalize();
  yaw = Math.atan2(-dir.x, -dir.z);
  pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.85, 0.85));
  camera.position.copy(fromVec);
  applyYawPitch();
}

function applyYawPitch() {
  const euler = new THREE.Euler(pitch, yaw, 0, 'YXZ');
  camera.quaternion.setFromEuler(euler);
}

function setMode(newMode) {
  mode = newMode;
  document.querySelectorAll('#mode-switch button').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
  if (mode === 'orbit') {
    stopTour();
    orbitControls.enabled = true;
    camera.position.set(28, 19, 24);
    orbitControls.target.set(1.2, 3.2, -4.0);
    orbitControls.update();
  } else {
    orbitControls.enabled = false;
    setLevel(currentLevel, false);
  }
}

function setLevel(idx, initial = false) {
  currentLevel = idx;
  const lvl = LEVELS[idx];
  document.querySelectorAll('#level-switch button').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.level) === idx);
  });
  document.getElementById('minimap-level').textContent = lvl.name;
  if (mode === 'walk' || initial) {
    stopTour();
    playerPos.set(lvl.spawn[0], lvl.spawn[1] + EYE_HEIGHT, lvl.spawn[2]);
    lookCameraAt(playerPos, new THREE.Vector3(...lvl.lookAt));
  }
}

// ---------- Keyboard & Drag-to-Look ----------
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space') {
    e.preventDefault();
    toggleTour();
  }
  const presets = {
    Digit1: [[22, 5.5, 18], [1.5, 3.2, -3.5]],
    Digit2: [[10.5, 1.85, 2.5], [1.5, 2.0, -5.0]],
    Digit3: [[5.8, 2.6, -7.2], [-1.2, 0.2, -12.5]],
    Digit4: [[27, 18, 22], [1.0, 3.0, -4.0]],
    Digit5: [[13.2, 2.0, 3.8], [-1.5, 2.2, -6.0]],
    Digit6: [[-2.5, 2.2, -18.5], [2.5, 3.8, -5.5]],
    Digit7: [[10.8, 5.75, 3.0], [-1.0, 5.4, -7.0]],
    Digit8: [[-11.0, 8.75, 9.5], [-5.0, 7.2, -8.5]],
  };
  if (presets[e.code]) {
    const [pos, target] = presets[e.code];
    stopTour();
    mode = 'walk';
    orbitControls.enabled = false;
    playerPos.set(...pos);
    lookCameraAt(playerPos, new THREE.Vector3(...target));
  }
});
window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

let isDragging = false;
let prevMouse = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (mode !== 'walk') return;
  if (tourActive) stopTour();
  isDragging = true;
  prevMouse = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointermove', (e) => {
  if (!isDragging || mode !== 'walk') return;
  const dx = e.clientX - prevMouse.x;
  const dy = e.clientY - prevMouse.y;
  prevMouse = { x: e.clientX, y: e.clientY };
  yaw -= dx * 0.0032;
  pitch = THREE.MathUtils.clamp(pitch - dy * 0.0028, -1.15, 1.15);
  applyYawPitch();
});
window.addEventListener('pointerup', () => {
  isDragging = false;
});

// ---------- Collision & Floor Snap ----------
const raycaster = new THREE.Raycaster();
const downVec = new THREE.Vector3(0, -1, 0);

function updateWalkMovement(dt) {
  if (mode !== 'walk' || tourActive) return;

  const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const move = new THREE.Vector3();

  if (keys['KeyW'] || keys['ArrowUp']) move.add(forward);
  if (keys['KeyS'] || keys['ArrowDown']) move.sub(forward);
  if (keys['KeyD'] || keys['ArrowRight']) move.add(right);
  if (keys['KeyA'] || keys['ArrowLeft']) move.sub(right);

  if (move.lengthSq() > 0) {
    move.normalize();
    const speed = (keys['ShiftLeft'] || keys['ShiftRight'] ? 7.5 : 3.8) * dt;
    const step = move.clone().multiplyScalar(speed);

    // Wall collision check at chest height
    const origin = playerPos.clone();
    origin.y -= 0.45;
    raycaster.set(origin, move);
    raycaster.far = 0.72 + speed;
    const hits = raycaster.intersectObjects(wallColliders, false);
    if (hits.length === 0) {
      playerPos.add(step);
    }

    // Clamp to site bounds
    playerPos.x = THREE.MathUtils.clamp(playerPos.x, -26, 28);
    playerPos.z = THREE.MathUtils.clamp(playerPos.z, -28, 24);

    // Floor & stair height detection
    const downOrigin = new THREE.Vector3(playerPos.x, playerPos.y - 0.25, playerPos.z);
    raycaster.set(downOrigin, downVec);
    raycaster.far = 2.6;
    const floorHits = raycaster.intersectObjects(walkableMeshes, false);
    let targetY = LEVELS[currentLevel].y + EYE_HEIGHT;
    if (floorHits.length > 0) {
      targetY = floorHits[0].point.y + EYE_HEIGHT;
    } else if (playerPos.y < 3.0) {
      targetY = EYE_HEIGHT;
    }
    playerPos.y = THREE.MathUtils.lerp(playerPos.y, targetY, Math.min(1, dt * 10));

    // Auto-update detected level
    const feetY = playerPos.y - EYE_HEIGHT;
    const detected = feetY >= 5.6 ? 2 : feetY >= 2.6 ? 1 : 0;
    if (detected !== currentLevel) {
      currentLevel = detected;
      document.querySelectorAll('#level-switch button').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.level) === currentLevel);
      });
      document.getElementById('minimap-level').textContent = LEVELS[currentLevel].name;
    }
  }

  camera.position.copy(playerPos);
  applyYawPitch();
}

// ---------- Zone / Room Label Detection ----------
const zoneLabelEl = document.getElementById('zone-label');
function getZoneName(pos) {
  const feetY = pos.y - EYE_HEIGHT;
  if (mode === 'orbit') return '3D Architectural Overview · All Levels';
  const insideFootprint = pos.x >= -16 && pos.x <= 15.5 && pos.z >= -21 && pos.z <= 13;
  if (!insideFootprint) return 'Exterior Arrival Plaza · Architectural View';
  if (feetY >= 5.6) return 'Level 3 · Rooftop Pavilion & Panoramic Terrace';
  if (feetY >= 2.6) {
    if (pos.x < -1.5) return 'Level 2 · West Glass Gallery';
    return 'Level 2 · Upper Living Suite & Balcony';
  }
  if (pos.x > -5.5 && pos.x < 3.5 && pos.z > -16.5 && pos.z < -8.5) {
    return 'Ground Level · Sunken Pool Courtyard';
  }
  if (pos.x >= -3.5 && pos.x <= 15.0 && pos.z >= -11.5 && pos.z <= 5.5) {
    return 'Ground Level · Main Open-Plan Hall';
  }
  if (pos.x < -3.5 && pos.z >= -16.5 && pos.z <= 12.5) {
    return 'Ground Level · West Wing & Garden Promenade';
  }
  return 'Ground Level · Exterior Arrival Plaza';
}

// ---------- Guided Listing Tour (~70 seconds, 7 curated stops) ----------
const TOUR_STOPS = [
  {
    title: 'Grand Architectural Arrival',
    caption: 'Expansive glass curtain walls and sculptural volumes create an unforgettable modern first impression.',
    from: [21.5, 4.8, 17.5],
    to: [13.5, 3.2, 11.0],
    lookFrom: [1.5, 3.5, -3.5],
    lookTo: [1.5, 2.8, -3.5],
    duration: 10,
  },
  {
    title: 'Main Ground-Floor Hall',
    caption: 'Sunlit open-plan living designed for effortless entertaining, framed by floor-to-ceiling glazing.',
    from: [11.5, 1.85, 3.0],
    to: [3.2, 1.85, -3.5],
    lookFrom: [2.0, 2.1, -5.0],
    lookTo: [-3.0, 2.0, -7.5],
    duration: 11,
  },
  {
    title: 'Sunken Pool & Courtyard',
    caption: 'A private resort-style courtyard and reflective water basin anchor the heart of the residence.',
    from: [6.0, 2.4, -7.5],
    to: [3.2, 2.0, -15.5],
    lookFrom: [-1.0, 0.3, -12.5],
    lookTo: [-2.0, 1.4, -10.5],
    duration: 10,
  },
  {
    title: 'West Wing Promenade',
    caption: 'Seamless indoor-outdoor flow connects the private garden terrace with full-height glass galleries.',
    from: [-10.5, 1.85, 10.0],
    to: [-10.5, 1.85, -5.5],
    lookFrom: [-9.0, 2.2, -8.0],
    lookTo: [-4.0, 2.6, -10.0],
    duration: 10,
  },
  {
    title: 'Level 2 Glass Gallery & Suite',
    caption: 'Elevated living spaces bathed in natural light with cantilevered glass-railing balconies.',
    from: [11.0, 5.75, 2.5],
    to: [2.0, 5.75, -5.5],
    lookFrom: [1.5, 5.4, -6.5],
    lookTo: [-4.5, 5.4, -4.0],
    duration: 10,
  },
  {
    title: 'Level 3 Rooftop Terrace',
    caption: 'A tranquil upper-level retreat offering sweeping views over the entire architectural estate.',
    from: [-11.0, 8.75, 9.0],
    to: [-11.0, 8.75, -6.0],
    lookFrom: [-9.0, 8.5, -10.0],
    lookTo: [2.0, 6.2, -5.0],
    duration: 10,
  },
  {
    title: 'Signature Aerial Showcase',
    caption: 'Three harmonized levels of glass, concrete, and open terraces crafted for contemporary living.',
    from: [26.0, 18.0, -20.0],
    to: [26.0, 17.5, 22.0],
    lookFrom: [0.5, 3.0, -4.0],
    lookTo: [0.5, 3.0, -4.0],
    duration: 11,
  },
];

let tourActive = false;
let tourElapsed = 0;
const totalTourDuration = TOUR_STOPS.reduce((acc, s) => acc + s.duration, 0);

const btnTour = document.getElementById('btn-tour');
const captionBox = document.getElementById('tour-caption');
const captionStepEl = document.getElementById('caption-step');
const captionTitleEl = document.getElementById('caption-title');
const captionTextEl = document.getElementById('caption-text');
const captionBarEl = document.getElementById('caption-bar');

function startTour() {
  mode = 'walk';
  orbitControls.enabled = false;
  document.querySelectorAll('#mode-switch button').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === 'walk');
  });
  tourActive = true;
  tourElapsed = 0;
  document.body.classList.add('tour-active');
  btnTour.textContent = '⏹ Stop Tour';
  btnTour.classList.add('active');
  captionBox.classList.remove('hidden');
}

function stopTour() {
  if (!tourActive) return;
  tourActive = false;
  document.body.classList.remove('tour-active');
  btnTour.textContent = '▶ Start Guided Tour';
  btnTour.classList.remove('active');
  captionBox.classList.add('hidden');
  playerPos.copy(camera.position);
}

function toggleTour() {
  if (tourActive) stopTour();
  else startTour();
}

function updateTour(dt) {
  if (!tourActive) return;
  tourElapsed += dt;
  if (tourElapsed >= totalTourDuration) {
    stopTour();
    return;
  }

  let acc = 0;
  let stopIdx = 0;
  let localT = 0;
  for (let i = 0; i < TOUR_STOPS.length; i++) {
    if (tourElapsed <= acc + TOUR_STOPS[i].duration) {
      stopIdx = i;
      localT = (tourElapsed - acc) / TOUR_STOPS[i].duration;
      break;
    }
    acc += TOUR_STOPS[i].duration;
  }

  const s = TOUR_STOPS[stopIdx];
  // Smooth cubic ease in-out
  const ease = localT < 0.5 ? 2 * localT * localT : 1 - Math.pow(-2 * localT + 2, 2) / 2;
  const pos = new THREE.Vector3(...s.from).lerp(new THREE.Vector3(...s.to), ease);
  const look = new THREE.Vector3(...s.lookFrom).lerp(new THREE.Vector3(...s.lookTo), ease);

  camera.position.copy(pos);
  camera.lookAt(look);
  playerPos.copy(pos);

  // Sync yaw for minimap arrow
  const dir = new THREE.Vector3().subVectors(look, pos).normalize();
  yaw = Math.atan2(-dir.x, -dir.z);

  captionStepEl.textContent = `STOP ${stopIdx + 1} OF ${TOUR_STOPS.length}`;
  captionTitleEl.textContent = s.title;
  captionTextEl.textContent = s.caption;
  captionBarEl.style.width = `${(tourElapsed / totalTourDuration) * 100}%`;
}

// ---------- 2D Architectural Minimap ----------
const minimapCanvas = document.getElementById('minimap');
const mctx = minimapCanvas.getContext('2d');

function drawMinimap() {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  mctx.clearRect(0, 0, w, h);

  // World range X[-18, 18], Z[-22, 15]
  const minX = -18, maxX = 18, minZ = -22, maxZ = 15;
  const toMX = (x) => ((x - minX) / (maxX - minX)) * (w - 20) + 10;
  const toMY = (z) => ((z - minZ) / (maxZ - minZ)) * (h - 20) + 10;

  const lvlY = LEVELS[currentLevel].y;

  // Draw floors on or near current level
  for (const f of minimapPolys.floors) {
    const isPool = f.y < -0.5;
    const onLevel = Math.abs(f.y - lvlY) < 1.6 || (currentLevel === 0 && isPool);
    mctx.fillStyle = isPool
      ? 'rgba(45, 166, 184, 0.45)'
      : onLevel
        ? 'rgba(255, 255, 255, 0.14)'
        : 'rgba(255, 255, 255, 0.04)';
    const x1 = toMX(f.minX), y1 = toMY(f.minZ);
    const x2 = toMX(f.maxX), y2 = toMY(f.maxZ);
    mctx.fillRect(x1, y1, Math.max(2, x2 - x1), Math.max(2, y2 - y1));
  }

  // Draw walls intersecting current level
  for (const wl of minimapPolys.walls) {
    const onLevel = wl.minY <= lvlY + 2.5 && wl.maxY >= lvlY + 0.3;
    if (!onLevel) continue;
    mctx.fillStyle = 'rgba(245, 238, 230, 0.72)';
    const x1 = toMX(wl.minX), y1 = toMY(wl.minZ);
    const x2 = toMX(wl.maxX), y2 = toMY(wl.maxZ);
    mctx.fillRect(x1, y1, Math.max(1.5, x2 - x1), Math.max(1.5, y2 - y1));
  }

  // Draw "You are here" marker & FOV cone
  const px = THREE.MathUtils.clamp(toMX(camera.position.x), 8, w - 8);
  const py = THREE.MathUtils.clamp(toMY(camera.position.z), 8, h - 8);

  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  const angle = Math.atan2(forward.z, forward.x);

  mctx.save();
  mctx.translate(px, py);
  mctx.rotate(angle);
  mctx.beginPath();
  mctx.moveTo(0, 0);
  mctx.arc(0, 0, 18, -0.45, 0.45);
  mctx.closePath();
  mctx.fillStyle = 'rgba(245, 185, 113, 0.28)';
  mctx.fill();
  mctx.restore();

  mctx.beginPath();
  mctx.arc(px, py, 4.5, 0, Math.PI * 2);
  mctx.fillStyle = '#f5b971';
  mctx.fill();
  mctx.lineWidth = 2;
  mctx.strokeStyle = '#ffffff';
  mctx.stroke();
}

// ---------- UI Event Bindings ----------
btnTour.addEventListener('click', toggleTour);

document.querySelectorAll('#mode-switch button').forEach((b) => {
  b.addEventListener('click', () => setMode(b.dataset.mode));
});

document.querySelectorAll('#level-switch button').forEach((b) => {
  b.addEventListener('click', () => setLevel(Number(b.dataset.level)));
});

document.getElementById('btn-furniture').addEventListener('click', (e) => {
  if (!furnitureGroup) return;
  furnitureGroup.visible = !furnitureGroup.visible;
  e.currentTarget.textContent = furnitureGroup.visible ? '🪑 Furnished' : '🪑 Unfurnished';
});

document.getElementById('btn-light').addEventListener('click', () => {
  applyLighting(currentLightIdx + 1);
});

document.getElementById('btn-capture').addEventListener('click', () => {
  document.body.classList.add('clean-capture');
  renderer.render(scene, camera);
  const link = document.createElement('a');
  link.download = `3d-floor-still-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  setTimeout(() => document.body.classList.remove('clean-capture'), 150);
});

// Expose helper for clean viewpoint inspection / still capture
window.__tourDebug = {
  setView(pos, target) {
    stopTour();
    mode = 'walk';
    orbitControls.enabled = false;
    playerPos.set(...pos);
    lookCameraAt(playerPos, new THREE.Vector3(...target));
    renderer.render(scene, camera);
  },
  setLighting(idx) {
    applyLighting(idx);
    renderer.render(scene, camera);
  },
  setCleanCapture(on) {
    document.body.classList.toggle('clean-capture', !!on);
  },
  startTour,
  stopTour,
  setMode,
  setLevel,
};

// ---------- Resize & Animation Loop ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.1);

  if (mode === 'orbit') {
    orbitControls.update();
  } else {
    updateWalkMovement(dt);
    updateTour(dt);
  }

  if (waterMesh) {
    waterMesh.position.y = 0.08 + Math.sin(clock.elapsedTime * 1.5) * 0.012;
  }

  zoneLabelEl.textContent = getZoneName(camera.position);
  drawMinimap();
  renderer.render(scene, camera);
}

applyLighting(0);
animate();
