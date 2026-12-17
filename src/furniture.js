import * as THREE from 'three';

// Shared quiet-luxury architectural furniture materials
const FMATS = {
  boucle: new THREE.MeshStandardMaterial({ color: '#ece6dc', roughness: 0.92, metalness: 0.0 }),
  cushionAccent: new THREE.MeshStandardMaterial({ color: '#c8b8a4', roughness: 0.88, metalness: 0.0 }),
  walnut: new THREE.MeshStandardMaterial({ color: '#6b472d', roughness: 0.45, metalness: 0.05 }),
  teak: new THREE.MeshStandardMaterial({ color: '#9c734b', roughness: 0.55, metalness: 0.04 }),
  travertine: new THREE.MeshStandardMaterial({ color: '#dfd4c3', roughness: 0.58, metalness: 0.03 }),
  bronze: new THREE.MeshStandardMaterial({ color: '#272422', roughness: 0.32, metalness: 0.78 }),
  rug: new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 0.96, metalness: 0.0 }),
  linen: new THREE.MeshStandardMaterial({ color: '#f5f2ec', roughness: 0.9, metalness: 0.0 }),
  terracotta: new THREE.MeshStandardMaterial({ color: '#b57b5b', roughness: 0.82, metalness: 0.02 }),
  ceramic: new THREE.MeshStandardMaterial({ color: '#e6dfd4', roughness: 0.48, metalness: 0.04 }),
  foliage: new THREE.MeshStandardMaterial({ color: '#586c48', roughness: 0.84, metalness: 0.0 }),
  foliageLight: new THREE.MeshStandardMaterial({ color: '#6f845b', roughness: 0.82, metalness: 0.0 }),
  warmGlow: new THREE.MeshStandardMaterial({
    color: '#fff4dc',
    emissive: '#ffcf86',
    emissiveIntensity: 1.4,
    roughness: 0.3,
  }),
};

function castShadowAll(group) {
  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}

// ---------- Reusable Luxury 3D Furniture Pieces (real-world meters) ----------

function createRug(w, d) {
  const g = new THREE.Group();
  g.add(box(w, 0.02, d, FMATS.rug, 0, 0.01, 0));
  return castShadowAll(g);
}

function createSofa(width = 2.4, depth = 0.95) {
  const g = new THREE.Group();
  // Base plinth
  g.add(box(width, 0.12, depth, FMATS.walnut, 0, 0.06, 0));
  // Seat cushion
  g.add(box(width - 0.04, 0.28, depth - 0.06, FMATS.boucle, 0, 0.26, 0.02));
  // Backrest
  g.add(box(width, 0.46, 0.22, FMATS.boucle, 0, 0.56, -depth / 2 + 0.11));
  // Armrests
  g.add(box(0.22, 0.34, depth - 0.04, FMATS.boucle, -width / 2 + 0.11, 0.46, 0));
  g.add(box(0.22, 0.34, depth - 0.04, FMATS.boucle, width / 2 - 0.11, 0.46, 0));
  // Accent pillows
  const p1 = box(0.42, 0.34, 0.14, FMATS.cushionAccent, -width / 2 + 0.42, 0.56, -depth / 2 + 0.28);
  p1.rotation.z = 0.12;
  const p2 = box(0.42, 0.34, 0.14, FMATS.cushionAccent, width / 2 - 0.42, 0.56, -depth / 2 + 0.28);
  p2.rotation.z = -0.12;
  g.add(p1, p2);
  return castShadowAll(g);
}

function createSectionalSofa() {
  const g = new THREE.Group();
  const main = createSofa(3.1, 0.98);
  g.add(main);
  // Chaise / L extension on left
  g.add(box(0.98, 0.12, 1.35, FMATS.walnut, -1.06, 0.06, 1.15));
  g.add(box(0.96, 0.28, 1.32, FMATS.boucle, -1.06, 0.26, 1.15));
  return castShadowAll(g);
}

function createArmchair() {
  const g = new THREE.Group();
  // Curved minimalist bouclé armchair
  g.add(cyl(0.36, 0.34, 0.14, FMATS.walnut, 0, 0.07, 0));
  g.add(cyl(0.42, 0.40, 0.28, FMATS.boucle, 0, 0.28, 0));
  // Back shell
  const backGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.42, 20, 1, false, Math.PI * 0.62, Math.PI * 0.76);
  const back = new THREE.Mesh(backGeo, FMATS.boucle);
  back.position.set(0, 0.56, 0);
  g.add(back);
  return castShadowAll(g);
}

function createCoffeeTable(w = 1.45, d = 0.85, h = 0.36) {
  const g = new THREE.Group();
  g.add(box(w, 0.08, d, FMATS.travertine, 0, h - 0.04, 0));
  g.add(box(0.28, h - 0.08, d * 0.65, FMATS.travertine, -w * 0.3, (h - 0.08) / 2, 0));
  g.add(box(0.28, h - 0.08, d * 0.65, FMATS.travertine, w * 0.3, (h - 0.08) / 2, 0));
  // Decor book & bowl
  g.add(box(0.32, 0.035, 0.24, FMATS.linen, -0.25, h + 0.018, 0.06));
  g.add(cyl(0.14, 0.09, 0.08, FMATS.ceramic, 0.28, h + 0.04, -0.05));
  return castShadowAll(g);
}

function createSideTable() {
  const g = new THREE.Group();
  g.add(cyl(0.24, 0.20, 0.48, FMATS.travertine, 0, 0.24, 0));
  g.add(box(0.20, 0.025, 0.15, FMATS.linen, 0, 0.495, 0));
  return castShadowAll(g);
}

function createDiningSet(chairs = 6) {
  const g = new THREE.Group();
  const tw = 2.5, td = 1.05, th = 0.76;
  // Walnut slab tabletop & sculptural legs
  g.add(box(tw, 0.06, td, FMATS.walnut, 0, th - 0.03, 0));
  g.add(box(0.18, th - 0.06, 0.62, FMATS.walnut, -0.82, (th - 0.06) / 2, 0));
  g.add(box(0.18, th - 0.06, 0.62, FMATS.walnut, 0.82, (th - 0.06) / 2, 0));
  // Centerpiece ceramic vase
  g.add(cyl(0.08, 0.11, 0.28, FMATS.ceramic, 0, th + 0.14, 0));

  // Chairs
  const perSide = Math.floor(chairs / 2);
  for (let i = 0; i < perSide; i++) {
    const x = -0.82 + (perSide > 1 ? (i * 1.64) / (perSide - 1) : 0);
    for (const side of [-1, 1]) {
      const ch = new THREE.Group();
      ch.add(box(0.46, 0.06, 0.44, FMATS.boucle, 0, 0.45, 0));
      ch.add(box(0.44, 0.36, 0.06, FMATS.boucle, 0, 0.66, side * 0.20));
      for (const lx of [-0.19, 0.19]) {
        for (const lz of [-0.18, 0.18]) {
          ch.add(cyl(0.018, 0.014, 0.44, FMATS.walnut, lx, 0.22, lz, 8));
        }
      }
      ch.position.set(x, 0, side * 0.66);
      g.add(ch);
    }
  }
  return castShadowAll(g);
}

function createCredenza() {
  const g = new THREE.Group();
  g.add(box(2.4, 0.52, 0.46, FMATS.walnut, 0, 0.36, 0));
  for (const lx of [-1.0, 1.0]) {
    g.add(box(0.06, 0.12, 0.38, FMATS.bronze, lx, 0.06, 0));
  }
  // Decor lamp & sculptural ceramic
  g.add(cyl(0.09, 0.12, 0.22, FMATS.ceramic, -0.75, 0.73, 0));
  g.add(cyl(0.16, 0.18, 0.16, FMATS.warmGlow, -0.75, 0.90, 0));
  g.add(cyl(0.07, 0.09, 0.32, FMATS.travertine, 0.72, 0.78, 0));
  return castShadowAll(g);
}

function createFloorLamp(addLight = true) {
  const g = new THREE.Group();
  g.add(cyl(0.18, 0.20, 0.03, FMATS.travertine, 0, 0.015, 0));
  g.add(cyl(0.014, 0.014, 1.68, FMATS.bronze, 0, 0.85, 0, 10));
  g.add(cyl(0.16, 0.22, 0.24, FMATS.warmGlow, 0, 1.68, 0, 16));
  if (addLight) {
    const pt = new THREE.PointLight('#ffdca8', 2.2, 8.5, 1.8);
    pt.position.set(0, 1.62, 0);
    g.add(pt);
  }
  return castShadowAll(g);
}

function createBedSuite() {
  const g = new THREE.Group();
  g.add(createRug(3.6, 3.4));
  // Walnut bed frame
  g.add(box(2.15, 0.26, 2.25, FMATS.walnut, 0, 0.15, 0));
  // Upholstered headboard
  g.add(box(2.35, 1.05, 0.14, FMATS.boucle, 0, 0.58, -1.08));
  // Mattress & crisp linen duvet
  g.add(box(1.96, 0.24, 2.06, FMATS.linen, 0, 0.38, 0.02));
  g.add(box(2.02, 0.14, 1.38, FMATS.cushionAccent, 0, 0.46, 0.36));
  // Pillows
  g.add(box(0.72, 0.16, 0.44, FMATS.linen, -0.44, 0.56, -0.72));
  g.add(box(0.72, 0.16, 0.44, FMATS.linen, 0.44, 0.56, -0.72));
  // Twin nightstands & warm lamps
  for (const sx of [-1.42, 1.42]) {
    g.add(box(0.54, 0.46, 0.44, FMATS.walnut, sx, 0.25, -0.82));
    g.add(cyl(0.11, 0.13, 0.22, FMATS.warmGlow, sx, 0.62, -0.82));
  }
  // End-of-bed bench
  g.add(box(1.6, 0.14, 0.44, FMATS.boucle, 0, 0.42, 1.48));
  g.add(box(1.4, 0.32, 0.36, FMATS.walnut, 0, 0.18, 1.48));
  return castShadowAll(g);
}

function createDeskSetup() {
  const g = new THREE.Group();
  g.add(box(1.65, 0.05, 0.76, FMATS.walnut, 0, 0.74, 0));
  g.add(box(0.06, 0.72, 0.68, FMATS.bronze, -0.74, 0.36, 0));
  g.add(box(0.06, 0.72, 0.68, FMATS.bronze, 0.74, 0.36, 0));
  const chair = createArmchair();
  chair.scale.set(0.85, 0.92, 0.85);
  chair.position.set(0, 0, 0.58);
  chair.rotation.y = Math.PI;
  g.add(chair);
  return castShadowAll(g);
}

function createPoolLounger() {
  const g = new THREE.Group();
  // Teak slatted base & legs
  g.add(box(0.76, 0.08, 2.02, FMATS.teak, 0, 0.24, 0));
  for (const lx of [-0.32, 0.32]) {
    for (const lz of [-0.82, 0.82]) {
      g.add(box(0.06, 0.22, 0.06, FMATS.teak, lx, 0.11, lz));
    }
  }
  // Flat cream mattress pad
  g.add(box(0.72, 0.09, 1.32, FMATS.linen, 0, 0.33, 0.32));
  // Reclined backrest
  const back = box(0.72, 0.09, 0.72, FMATS.linen, 0, 0.50, -0.60);
  back.rotation.x = 0.52;
  g.add(back);
  // Rolled white towel
  const towel = cyl(0.065, 0.065, 0.44, FMATS.boucle, 0, 0.42, 0.76, 12);
  towel.rotation.z = Math.PI / 2;
  g.add(towel);
  return castShadowAll(g);
}

function createDaybed() {
  const g = new THREE.Group();
  g.add(box(1.15, 0.14, 2.05, FMATS.teak, 0, 0.22, 0));
  for (const lx of [-0.48, 0.48]) {
    for (const lz of [-0.88, 0.88]) {
      g.add(box(0.08, 0.20, 0.08, FMATS.teak, lx, 0.10, lz));
    }
  }
  g.add(box(1.08, 0.16, 1.98, FMATS.linen, 0, 0.36, 0));
  const back = box(1.06, 0.14, 0.68, FMATS.boucle, 0, 0.58, -0.66);
  back.rotation.x = 0.55;
  g.add(back);
  return castShadowAll(g);
}

function createOlivePlanter(scale = 1.0) {
  const g = new THREE.Group();
  // Terracotta pot
  g.add(cyl(0.28, 0.21, 0.54, FMATS.terracotta, 0, 0.27, 0, 16));
  // Trunk & branches
  g.add(cyl(0.035, 0.055, 1.05, FMATS.walnut, 0, 0.95, 0, 10));
  const b1 = cyl(0.02, 0.03, 0.55, FMATS.walnut, 0.14, 1.38, 0.08, 8);
  b1.rotation.z = -0.45;
  const b2 = cyl(0.02, 0.03, 0.50, FMATS.walnut, -0.14, 1.34, -0.06, 8);
  b2.rotation.z = 0.48;
  g.add(b1, b2);
  // Sculpted organic foliage clusters
  const clusters = [
    [0, 1.68, 0, 0.42, FMATS.foliage],
    [0.28, 1.56, 0.16, 0.30, FMATS.foliageLight],
    [-0.26, 1.52, -0.12, 0.32, FMATS.foliage],
    [0.10, 1.88, -0.14, 0.26, FMATS.foliageLight],
    [-0.12, 1.72, 0.22, 0.25, FMATS.foliage],
  ];
  for (const [cx, cy, cz, r, mat] of clusters) {
    const sph = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    sph.position.set(cx, cy, cz);
    sph.scale.set(1.15, 0.85, 1.05);
    g.add(sph);
  }
  g.scale.setScalar(scale);
  return castShadowAll(g);
}

function createBollardLight() {
  const g = new THREE.Group();
  g.add(box(0.11, 0.62, 0.11, FMATS.bronze, 0, 0.31, 0));
  g.add(box(0.09, 0.12, 0.09, FMATS.warmGlow, 0, 0.52, 0));
  return castShadowAll(g);
}

// ---------- Floor Snapping Helper ----------
function snapToFloor(x, z, approxY, walkableMeshes) {
  const rc = new THREE.Raycaster(
    new THREE.Vector3(x, approxY + 1.4, z),
    new THREE.Vector3(0, -1, 0),
    0,
    3.2
  );
  const hits = rc.intersectObjects(walkableMeshes, false);
  if (hits.length > 0) return hits[0].point.y;
  return approxY;
}

// ---------- Build Complete Furnished Interior & Terrace Ensemble ----------
export function buildFurniture(walkableMeshes) {
  const root = new THREE.Group();
  root.name = 'ArchitecturalFurniture';

  function place(obj, x, z, approxY, rotY = 0) {
    const y = snapToFloor(x, z, approxY, walkableMeshes);
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    root.add(obj);
    return obj;
  }

  // ===== 1. GROUND FLOOR — MAIN LIVING LOUNGE (East Wing, y = 0) =====
  place(createRug(5.0, 4.0), 8.2, -4.6, 0.0, 0);
  place(createSectionalSofa(), 7.6, -6.2, 0.0, 0);
  place(createCoffeeTable(1.5, 0.9, 0.36), 8.0, -4.5, 0.0, 0);
  place(createArmchair(), 10.2, -4.5, 0.0, -Math.PI * 0.55);
  place(createArmchair(), 9.4, -2.9, 0.0, -Math.PI * 0.85);
  place(createFloorLamp(true), 5.8, -6.3, 0.0, 0);
  place(createCredenza(), 12.6, -4.6, 0.0, -Math.PI / 2);
  place(createOlivePlanter(1.05), 12.2, -7.2, 0.0, 0);

  // ===== 2. GROUND FLOOR — FORMAL DINING ROOM (Interior East Hall, y = 0) =====
  place(createDiningSet(6), 9.6, -1.6, 0.0, Math.PI / 2);
  place(createOlivePlanter(0.95), 11.4, -0.4, 0.0, 0);

  // ===== 3. GROUND FLOOR — ATRIUM & GALLERY LOUNGE (y = 0) =====
  place(createRug(2.2, 2.2), 4.6, -7.4, 0.0, 0);
  place(createArmchair(), 4.2, -7.3, 0.0, Math.PI * 0.35);
  place(createSideTable(), 5.0, -7.6, 0.0, 0);
  place(createOlivePlanter(1.0), 6.2, -8.4, 0.0, 0);
  place(createArmchair(), 0.2, 0.4, 0.0, Math.PI * 0.75);
  place(createSideTable(), -0.5, 0.7, 0.0, 0);
  place(createOlivePlanter(1.1), 1.4, -1.6, 0.0, 0);

  // ===== 4. GROUND FLOOR — WEST WING MASTER BEDROOM & STUDY (y = 0) =====
  place(createBedSuite(), -10.8, -2.5, 0.0, Math.PI / 2);
  place(createFloorLamp(true), -13.2, -4.8, 0.0, 0);
  place(createDeskSetup(), -10.8, 4.4, 0.0, Math.PI);
  place(createOlivePlanter(0.95), -13.2, 5.2, 0.0, 0);

  // ===== 5. EXTERIOR POOLSIDE COURTYARD & ARRIVAL PLAZA =====
  place(createPoolLounger(), 4.5, -14.1, 0.45, -Math.PI * 0.55);
  place(createPoolLounger(), 4.5, -12.2, 0.45, -Math.PI * 0.55);
  place(createSideTable(), 4.5, -13.15, 0.45, 0);
  place(createPoolLounger(), -5.6, -13.2, 0.45, Math.PI * 0.5);
  place(createOlivePlanter(1.15), 3.2, -16.6, 0.45, 0);
  place(createOlivePlanter(1.2), -5.6, -16.2, 0.45, 0);
  // Arrival plaza landscaping & warm bollards
  place(createOlivePlanter(1.35), 14.2, 7.6, 0.0, 0);
  place(createOlivePlanter(1.3), -4.2, 7.8, 0.0, 0);
  place(createOlivePlanter(1.25), 5.6, 8.8, 0.0, 0);
  for (const [bx, bz] of [[2.2, 11.2], [7.2, 11.2], [12.2, 11.2], [-2.5, 11.2]]) {
    place(createBollardLight(), bx, bz, 0.0, 0);
  }

  // ===== 6. LEVEL 2 — CANTILEVERED TERRACE LOUNGE & DINING (y = 4.0) =====
  place(createRug(4.6, 3.8), 6.2, -3.2, 4.0, 0);
  place(createSofa(2.4, 0.96), 6.2, -4.6, 4.0, 0);
  place(createSofa(2.4, 0.96), 6.2, -1.6, 4.0, Math.PI);
  place(createCoffeeTable(1.4, 0.85, 0.36), 6.2, -3.1, 4.0, 0);
  place(createOlivePlanter(1.1), 3.6, -4.8, 4.0, 0);
  place(createOlivePlanter(1.15), 9.4, -1.4, 4.0, 0);
  // Outdoor dining set on Level 2 north terrace
  place(createDiningSet(6), 10.2, -7.4, 4.0, Math.PI / 2);
  place(createOlivePlanter(1.05), 12.6, -9.2, 4.0, 0);
  // Level 2 West Balcony accent lounge
  place(createArmchair(), -2.8, 1.2, 4.0, Math.PI * 0.4);
  place(createSideTable(), -2.2, 1.9, 4.0, 0);
  place(createOlivePlanter(0.95), -4.8, 2.8, 4.0, 0);

  // ===== 7. LEVEL 3 — ROOFTOP SUNSET TERRACE (y = 7.0) =====
  place(createDaybed(), -10.4, 3.2, 7.0, -Math.PI * 0.18);
  place(createDaybed(), -11.4, -1.8, 7.0, Math.PI * 0.12);
  place(createSideTable(), -10.8, 1.4, 7.0, 0);
  place(createOlivePlanter(1.0), -11.6, 4.4, 7.0, 0);
  place(createOlivePlanter(0.95), -11.6, -4.4, 7.0, 0);

  return root;
}
