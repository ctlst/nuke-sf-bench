import * as THREE from 'three';

export const LAND_TOP = 2;

// Stylized SF peninsula outline (x east, z south; north = -z = Golden Gate side).
const LAND_PTS = [
  [-300, -250], [-60, -250],                       // north coast
  [-45, -215], [-58, -175], [-40, -135], [-30, -95], [-22, -45], [-12, 5],
  [2, 55], [22, 105], [52, 155], [95, 195], [150, 222],   // bay coast
  [100, 240], [30, 252], [-60, 248], [-150, 254], [-235, 244],  // south coast
  [-262, 180], [-248, 120], [-268, 60], [-252, 0], [-272, -70],
  [-258, -140], [-278, -200],                      // ocean coast
];

const MARIN_PTS = [[-300, -330], [-90, -322], [-40, -350], [-70, -410], [-300, -425]];

// Embarcadero: coastal road just inland of the bay shoreline.
const EMBARCADERO = [
  [-66, -243], [-51, -215], [-64, -175], [-46, -135], [-36, -95], [-28, -45],
  [-18, 5], [-4, 55], [16, 105], [46, 152],
];

const BPAL = [0xd8d2c4, 0xcbb89d, 0xa9bac9, 0x93a7bb, 0xd9a67e, 0xb7c6b3,
  0xe3d9c9, 0x8fa0ae, 0xc98d6b, 0xa3b2c2, 0xdcc9b0, 0x9db4c0];
const CHARRED = [0x2e2a26, 0x3a332c, 0x26221e];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

function pointInPoly(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)) inside = !inside;
  }
  return inside;
}

export function buildWorld(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const buildings = [];   // everything the nuke collapses
  const rubbleTargets = []; // (filled by nuke)

  const grassMat = new THREE.MeshLambertMaterial({ color: 0x7fa763 });
  const dirtMat = new THREE.MeshLambertMaterial({ color: 0x8a7355 });
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x4b4b55 });
  const coastRoadMat = new THREE.MeshLambertMaterial({ color: 0x565660 });
  const urbanMat = new THREE.MeshLambertMaterial({ color: 0xb9b1a1 });
  const parkMat = new THREE.MeshLambertMaterial({ color: 0x5f8f4e });
  const charredMats = CHARRED.map((c) => new THREE.MeshLambertMaterial({ color: c }));

  // ---- land ----
  function extrudeLand(pts) {
    const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], -p[1])));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: LAND_TOP, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, [grassMat, dirtMat]);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const landMesh = extrudeLand(LAND_PTS);
  extrudeLand(MARIN_PTS);

  // Marin hills
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x6b8b57 });
  for (const [hx, hz, r] of [[-200, -372, 34], [-120, -382, 26], [-260, -390, 22]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), hillMat);
    m.scale.y = 0.42; m.position.set(hx, LAND_TOP, hz);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }

  // ---- water ----
  const waterGeo = new THREE.PlaneGeometry(1800, 1800, 44, 44);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, new THREE.MeshLambertMaterial({ color: 0x2f6f9f }));
  waterMesh.receiveShadow = true;
  group.add(waterMesh);
  function updateWater(t) {
    const pos = waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i,
        0.35 * Math.sin(x * 0.045 + t * 1.2) * Math.cos(z * 0.05 + t * 0.9) +
        0.20 * Math.sin((x + z) * 0.028 + t * 0.7));
    }
    pos.needsUpdate = true;
    waterGeo.computeVertexNormals();
  }

  // ---- roads ----
  function road(x1, z1, x2, z2, w = 4, mat = roadMat, y = LAND_TOP + 0.07) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, len), mat);
    mesh.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    mesh.rotation.y = Math.atan2(dx, dz);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // downtown grid
  const xs = [], zs = [];
  for (let x = -195; x <= -64; x += 16.25) xs.push(x);
  for (let z = -235; z <= -74; z += 16) zs.push(z);
  for (const x of xs) road(x, -235, x, -75, 4);
  for (const z of zs) road(-195, z, -65, z, 4);

  // urban patch under downtown
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(140, 170), urbanMat);
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(-130, LAND_TOP + 0.02, -155);
  patch.receiveShadow = true;
  group.add(patch);

  // Embarcadero + connectors
  for (let i = 0; i < EMBARCADERO.length - 1; i++) {
    road(EMBARCADERO[i][0], EMBARCADERO[i][1], EMBARCADERO[i + 1][0], EMBARCADERO[i + 1][1], 5, coastRoadMat);
  }
  road(-170, -240, -150, -225, 5);                    // GG approach
  road(-65, -75, -30, -40, 5); road(-30, -40, -5, 10, 5); road(-5, 10, 10, 50, 5); // mission link
  road(-150, -80, -170, 0, 5); road(-170, 0, -180, 90, 5);                        // sunset link

  // ---- buildings ----
  function addBuilding(x, z, w, d, h, mat, rotY = 0) {
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.translate(0, h / 2, 0); // pivot at base so it collapses onto the ground
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, LAND_TOP, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.mat = mat;
    group.add(mesh);
    buildings.push({ mesh, h, x, z });
    return mesh;
  }
  function addCone(x, z, r, h, mat, seg = 6) {
    const geo = new THREE.ConeGeometry(r, h, seg);
    geo.translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, LAND_TOP, z);
    mesh.castShadow = true;
    mesh.userData.mat = mat;
    group.add(mesh);
    buildings.push({ mesh, h, x, z });
    return mesh;
  }

  const matOf = (c) => new THREE.MeshLambertMaterial({ color: c });

  // downtown blocks (height falls off from FiDi core)
  const CORE = { x: -120, z: -150 };
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
      if (Math.abs(cx - -98) < 11 && Math.abs(cz - -162) < 11) continue; // Transamerica plaza
      if (Math.abs(cx - -72) < 11 && Math.abs(cz - -178) < 11) continue; // Salesforce plaza
      if (Math.random() < 0.07) continue;
      const boost = 42 * Math.exp(-(((cx - CORE.x) ** 2) + ((cz - CORE.z) ** 2)) / (2 * 55 * 55));
      const n = 1 + (Math.random() < 0.55 ? 1 : 0) + (Math.random() < 0.3 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const w = rand(3.5, 8.5), d = rand(3.5, 8.5);
        const x = cx + rand(-2.6, 2.6), z = cz + rand(-2.6, 2.6);
        if (!pointInPoly(LAND_PTS, x, z)) continue;
        const h = Math.min(5 + rand(0, 7) + boost * rand(0.45, 1.2), 50);
        addBuilding(x, z, w, d, h, matOf(pick(BPAL)));
      }
    }
  }

  // scatter helper for other districts
  function scatter(count, x0, x1, z0, z1, hMin, hMax, skip = 0, matList = BPAL) {
    for (let i = 0; i < count; i++) {
      const x = rand(x0, x1), z = rand(z0, z1);
      if (Math.random() < skip) continue;
      if (!pointInPoly(LAND_PTS, x, z)) continue;
      addBuilding(x, z, rand(3.5, 7), rand(3.5, 7), rand(hMin, hMax), matOf(pick(matList)));
    }
  }
  scatter(30, -30, 5, 55, 145, 4.5, 10.5, 0.25);            // mission
  scatter(44, -225, -95, 85, 205, 4, 9);                    // sunset
  scatter(30, -205, -85, -235, -165, 5, 10);                // pacific heights / cow hollow
  scatter(12, -137, -113, -64, -40, 4, 7.5, 0, [0xc46a4a, 0xd08a5a, 0xb85a3e, 0xe0a070]); // chinatown

  // north beach painted row
  const nbMat = [0xe8b4b8, 0xb8d8b0, 0xe8d8a0, 0xa8c8e0, 0xd8b8d0, 0xf0e0b0];
  [[-52, -115], [-46, -102], [-41, -89], [-36, -76], [-31, -63], [-27, -52]].forEach(([x, z], i) => {
    addBuilding(x, z, 4.5, 4, rand(5, 6.5), matOf(nbMat[i % nbMat.length]), rand(-0.3, 0.3));
  });

  // ---- landmarks ----
  // Transamerica Pyramid
  {
    const geo = new THREE.ConeGeometry(9, 55, 4);
    geo.translate(0, 27.5, 0);
    const mesh = new THREE.Mesh(geo, matOf(0xe9e5da));
    mesh.rotation.y = Math.PI / 4;
    mesh.position.set(-98, LAND_TOP, -162);
    mesh.castShadow = true; mesh.userData.mat = mesh.material;
    group.add(mesh);
    buildings.push({ mesh, h: 55, x: -98, z: -162 });
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.7, 7, 6), matOf(0xcfcabc));
    spire.position.y = 57;
    mesh.add(spire);
  }
  // Salesforce Tower
  {
    const geo = new THREE.CylinderGeometry(4.5, 8, 78, 4);
    geo.translate(0, 39, 0);
    const mesh = new THREE.Mesh(geo, matOf(0x9fc6da));
    mesh.rotation.y = Math.PI / 4;
    mesh.position.set(-72, LAND_TOP, -178);
    mesh.castShadow = true; mesh.userData.mat = mesh.material;
    group.add(mesh);
    buildings.push({ mesh, h: 78, x: -72, z: -178 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4, 3.5, 4), matOf(0x7fb0c8));
    crown.position.y = 79.5;
    mesh.add(crown);
  }
  // Coit Tower on Telegraph Hill
  {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(11, 14, 10), matOf(0x6f9357));
    hill.scale.y = 0.5; hill.position.set(-42, LAND_TOP, -118);
    hill.castShadow = true; hill.receiveShadow = true;
    group.add(hill);
    const geo = new THREE.CylinderGeometry(1.7, 2.2, 16, 10);
    geo.translate(0, 8, 0);
    const tower = new THREE.Mesh(geo, matOf(0xf2efe6));
    tower.position.set(-42, LAND_TOP + 4, -118);
    tower.castShadow = true; tower.userData.mat = tower.material;
    group.add(tower);
    buildings.push({ mesh: tower, h: 16, x: -42, z: -118 });
  }
  // Ferry Building + piers
  {
    addBuilding(-58, -193, 13, 9, 8.5, matOf(0xd9c9a8));
    const geo = new THREE.CylinderGeometry(2.2, 2.6, 12, 10);
    geo.translate(0, 6, 0);
    const tower = new THREE.Mesh(geo, matOf(0xe8e0d0));
    tower.position.set(-63, LAND_TOP, -193);
    tower.castShadow = true; tower.userData.mat = tower.material;
    group.add(tower);
    buildings.push({ mesh: tower, h: 12, x: -63, z: -193 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 4, 10), matOf(0x9a8f7d));
    roof.position.y = 14;
    tower.add(roof);

    const pierMat = matOf(0xb99c72);
    const piers = [[-30, -195, 40, 6], [-37, -160, 28, 5], [-30, -130, 22, 5]];
    for (const [px, pz, len, w] of piers) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(len, 0.8, w), pierMat);
      pier.position.set(px, LAND_TOP + 0.35, pz);
      pier.receiveShadow = true;
      group.add(pier);
      const shed = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 3), matOf(0xe0d6c2));
      shed.position.set(px + len / 2 - 4, LAND_TOP + 1.9, pz);
      shed.castShadow = true;
      group.add(shed);
    }
  }

  // Golden Gate Bridge (stays standing through the nuke)
  {
    const orange = matOf(0xc74a33);
    const deckMat = matOf(0x4b4b55);
    const bx = -170;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 110), orange);
    deck.position.set(bx, 12, -295);
    deck.castShadow = true;
    group.add(deck);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 110), deckMat);
    strip.position.set(bx, 12.6, -295);
    group.add(strip);
    for (const tz of [-262, -320]) {
      for (const side of [-3.4, 3.4]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.6, 36, 3), orange);
        leg.position.set(bx + side, 17, tz);
        leg.castShadow = true;
        group.add(leg);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(8.4, 2, 2.2), orange);
      beam.position.set(bx, 30, tz);
      group.add(beam);
      const beam2 = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.6, 2), orange);
      beam2.position.set(bx, 18, tz);
      group.add(beam2);
    }
    // main cables + suspenders
    for (const side of [-3.2, 3.2]) {
      const pts = [
        new THREE.Vector3(bx + side, 10, -240),
        new THREE.Vector3(bx + side, 34, -262),
        new THREE.Vector3(bx + side, 15, -291),
        new THREE.Vector3(bx + side, 34, -320),
        new THREE.Vector3(bx + side, 10, -348),
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.35, 6), orange);
      tube.castShadow = true;
      group.add(tube);
      for (let z = -256; z <= -336; z += 8) {
        let cy;
        if (z >= -262 && z <= -320) cy = 15 + 19 * (((z + 291) / 29) ** 2);
        else if (z > -320) cy = 10 + (34 - 10) * ((-320 - z) / 28);
        else cy = 10 + (34 - 10) * ((z + 240) / 22);
        if (cy <= 13) continue;
        const sus = new THREE.Mesh(new THREE.BoxGeometry(0.16, cy - 12.6, 0.16), orange);
        sus.position.set(bx + side, (12.6 + cy) / 2, z);
        group.add(sus);
      }
    }
    // Marin-side road
    road(-170, -350, -170, -395, 5);
  }

  // Golden Gate Park
  {
    const park = new THREE.Mesh(new THREE.BoxGeometry(112, 0.3, 82), parkMat);
    park.position.set(-195, LAND_TOP + 0.05, 28);
    park.receiveShadow = true;
    group.add(park);
    const lake = new THREE.Mesh(new THREE.CircleGeometry(7, 18), matOf(0x4a90b8));
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(-212, LAND_TOP + 0.25, 20);
    group.add(lake);
    const treeMat = matOf(0x417245);
    for (let i = 0; i < 55; i++) {
      const x = rand(-246, -146), z = rand(-8, 64);
      addCone(x, z, rand(1.5, 2.6), rand(4.5, 7), treeMat);
    }
  }

  // Twin Peaks
  for (const [px, pz, r] of [[-165, 150, 26], [-133, 176, 20]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), matOf(0x6b8b57));
    m.scale.y = 0.45; m.position.set(px, LAND_TOP, pz);
    m.castShadow = true; m.receiveShadow = true;
    group.add(m);
  }
  // Dolores Park
  {
    const p = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 10), parkMat);
    p.position.set(8, LAND_TOP + 0.05, 70);
    group.add(p);
  }

  // Alcatraz
  {
    const isle = new THREE.Mesh(new THREE.CylinderGeometry(9, 11, 3, 10), matOf(0x8a7f6a));
    isle.position.set(55, 1.5, -205);
    isle.receiveShadow = true;
    group.add(isle);
    const bMat = matOf(0xcfc8b8);
    addBuildingOn(52, -203, 7, 3, 2.5, bMat, 3);
    addBuildingOn(58, -207, 5, 3, 2.2, bMat, 3);
    const lh = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 5, 8), matOf(0xf2efe6));
    lh.position.set(58, 5.5, -202);
    lh.castShadow = true;
    group.add(lh);
  }
  function addBuildingOn(x, z, w, d, h, mat, baseY) {
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.translate(0, h / 2, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, baseY, z);
    mesh.castShadow = true; mesh.userData.mat = mat;
    group.add(mesh);
    buildings.push({ mesh, h, x, z });
    return mesh;
  }

  // Treasure Island + causeway
  {
    const isle = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 2.4, 4), matOf(0x9aa78f));
    isle.rotation.y = Math.PI / 4;
    isle.position.set(118, 1.2, -110);
    isle.receiveShadow = true;
    group.add(isle);
    const cw = new THREE.Mesh(new THREE.BoxGeometry(128, 0.7, 5), matOf(0xb9b1a1));
    cw.position.set(28, LAND_TOP + 0.3, -110);
    cw.receiveShadow = true;
    group.add(cw);
    const bMat = matOf(0xd8d2c4);
    addBuildingOn(112, -116, 6, 4, 5, bMat, 2.4);
    addBuildingOn(124, -104, 5, 5, 4, bMat, 2.4);
    addBuildingOn(116, -102, 4, 3, 3.5, bMat, 2.4);
  }

  // Angel Island
  {
    const isle = new THREE.Mesh(new THREE.CylinderGeometry(8, 10, 2.5, 9), matOf(0x7d8f6a));
    isle.position.set(160, 1.2, -240);
    isle.receiveShadow = true;
    group.add(isle);
  }

  // ---- labels ----
  function label(text, x, y, z, scale = 1) {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 128;
    const ctx = cv.getContext('2d');
    let fs = 76;
    ctx.font = `900 ${fs}px ui-sans-serif, system-ui, sans-serif`;
    while (ctx.measureText(text).width > 980 && fs > 20) {
      fs -= 4;
      ctx.font = `900 ${fs}px ui-sans-serif, system-ui, sans-serif`;
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(10,35,60,0.85)';
    ctx.strokeText(text, 512, 64);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, 512, 64);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    spr.scale.set(96 * scale, 12 * scale, 1);
    spr.position.set(x, y, z);
    group.add(spr);
    return spr;
  }
  label('SAN FRANCISCO', -120, 34, -40, 2.1);
  label('PACIFIC OCEAN', -300, 8, 120, 1.0);
  label('SAN FRANCISCO BAY', 150, 8, -30, 1.15);
  label('GOLDEN GATE', -170, 34, -295, 0.95);
  label('ALCATRAZ', 55, 15, -205, 0.7);
  label('TREASURE ISLAND', 118, 13, -110, 0.7);
  label('GOLDEN GATE PARK', -195, 15, 28, 0.7);
  label('TWIN PEAKS', -150, 18, 163, 0.7);
  label('MISSION', -12, 13, 100, 0.7);

  return {
    group,
    landMesh,
    waterMesh,
    updateWater,
    buildings,
    charredMats,
    rubbleTargets,
    targetDefault: new THREE.Vector3(-120, LAND_TOP, -150),
    pointInPoly: (x, z) => pointInPoly(LAND_PTS, x, z),
  };
}