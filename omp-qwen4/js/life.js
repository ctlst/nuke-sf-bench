import * as THREE from 'three';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

const CAR_COLORS = [0xd94f3d, 0x3d6fd9, 0xe8b93d, 0x49b06a, 0xc9c9c9,
  0x8a5fd9, 0x3db8d9, 0xe07ab0, 0x777f88, 0x2b2f36];

function circlePts(cx, cz, r, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  return pts;
}

const ROUTES = {
  grid:     { closed: true,  pts: [[-195, -235], [-65, -235], [-65, -75], [-195, -75]] },
  coast:    { closed: true,  pts: [[-66, -243], [-51, -215], [-64, -175], [-46, -135], [-36, -95],
              [-28, -45], [-18, 5], [-4, 55], [16, 105], [46, 152], [10, 170], [-30, 120],
              [-70, 60], [-110, -10], [-150, -90], [-170, -160], [-180, -235]] },
  mission:  { closed: true,  pts: [[-30, 60], [5, 60], [5, 140], [-30, 140]] },
  park:     { closed: true,  pts: [[-240, 0], [-150, 0], [-150, 60], [-240, 60]] },
  bridge:   { closed: false, pts: [[-170, -240], [-170, -350], [-150, -395], [-195, -395]] },
  causeway: { closed: false, pts: [[-36, -110], [100, -110], [118, -98]] },
  sunset:   { closed: true,  pts: [[-200, 100], [-110, 100], [-110, 190], [-200, 190]] },
};

const BOAT_ROUTES = {
  ferry: { closed: true, pts: [[-16, -195], [60, -185], [140, -165], [70, -140], [-16, -165]] },
  alc:   { closed: true, pts: circlePts(55, -205, 24, 10) },
  bayEW: { closed: true, pts: [[-5, -60], [90, -70], [150, -20], [120, 60], [30, 90], [-10, 20]] },
  ti:    { closed: true, pts: circlePts(118, -110, 42, 12) },
  gg:    { closed: true, pts: circlePts(-170, -285, 15, 8) },
};

function prepRoute(r) {
  const pts = r.pts.map((p) => new THREE.Vector2(p[0], p[1]));
  const segs = [];
  let total = 0;
  const n = r.closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const len = a.distanceTo(b);
    segs.push({ a, b, len, start: total });
    total += len;
  }
  return { pts, segs, total, closed: r.closed };
}

function routeAt(route, d) {
  if (route.closed) d = ((d % route.total) + route.total) % route.total;
  else d = Math.max(0, Math.min(route.total - 0.001, d));
  let seg = route.segs[0];
  for (const s of route.segs) { if (d >= s.start) seg = s; }
  const t = (d - seg.start) / seg.len;
  const x = seg.a.x + (seg.b.x - seg.a.x) * t;
  const z = seg.a.y + (seg.b.y - seg.a.y) * t;
  const angle = Math.atan2(seg.b.x - seg.a.x, seg.b.y - seg.a.y);
  return { x, z, angle };
}

function makeCar(bus) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: bus ? 0xe8b93d : pick(CAR_COLORS) });
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(bus ? 1.7 : 1.5, bus ? 1.3 : 0.65, bus ? 5.2 : 3.1), mat);
  body.position.y = bus ? 0.95 : 0.55;
  body.castShadow = true;
  g.add(body);
  if (bus) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.42, 4.4),
      new THREE.MeshLambertMaterial({ color: 0x9fc6da }));
    win.position.y = 1.25;
    g.add(win);
  } else {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 1.5),
      new THREE.MeshLambertMaterial({ color: 0x9fc6da }));
    cab.position.set(0, 1.05, -0.25);
    g.add(cab);
  }
  g.userData.mat = mat;
  return g;
}

function makeBoat(len) {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xf2f0ea });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, len), white);
  hull.position.y = 0.55;
  hull.castShadow = true;
  g.add(hull);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.35, len - 1),
    new THREE.MeshLambertMaterial({ color: 0x2b6cb0 }));
  stripe.position.y = 0.8;
  g.add(stripe);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, len * 0.45), white);
  cabin.position.set(0, 1.55, -len * 0.08);
  cabin.castShadow = true;
  g.add(cabin);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 8),
    new THREE.MeshLambertMaterial({ color: 0xc0392b }));
  funnel.position.set(0, 2.5, -len * 0.28);
  g.add(funnel);
  // wake + bow foam
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 14),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.25, len / 2 + 7);
  g.add(wake);
  const foam = new THREE.Mesh(new THREE.CircleGeometry(1.3, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(0, 0.26, len / 2 + 0.6);
  g.add(foam);
  return g;
}

function makeJet() {
  const g = new THREE.Group();
  const gray = new THREE.MeshLambertMaterial({ color: 0xb8c2cc });
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 6.5, 8), gray);
  fus.rotation.x = Math.PI / 2;
  fus.castShadow = true;
  g.add(fus);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 8), gray);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 4.1;
  g.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.14, 1.9), gray);
  wing.position.z = 0.2;
  wing.castShadow = true;
  g.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 1.1),
    new THREE.MeshLambertMaterial({ color: 0x2b4a8a }));
  tail.position.set(0, 0.9, -2.6);
  g.add(tail);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.9), gray);
  stab.position.set(0, 0.1, -2.4);
  g.add(stab);
  return g;
}

function makeProp() {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xe8e4da });
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 4.5, 8), white);
  fus.rotation.x = Math.PI / 2;
  g.add(fus);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 1.2), white);
  wing.position.z = 0.3;
  g.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 0.8),
    new THREE.MeshLambertMaterial({ color: 0xc0392b }));
  tail.position.set(0, 0.6, -1.9);
  g.add(tail);
  return g;
}

export function createLife(scene) {
  const cars = [], boats = [], planes = [], clouds = [];

  // cars
  const carSpec = [
    ['grid', 10, 0], ['coast', 12, 0], ['mission', 6, 0], ['park', 4, 0],
    ['bridge', 5, 0], ['causeway', 3, 0], ['sunset', 5, 0],
    ['grid', 1, 1], ['coast', 2, 1], // buses
  ];
  for (const [name, count, bus] of carSpec) {
    const route = prepRoute(ROUTES[name]);
    for (let i = 0; i < count; i++) {
      const g = makeCar(!!bus);
      scene.add(g);
      cars.push({ g, route, d: rand(0, route.total), speed: rand(9, 15), dir: 1, bus });
    }
  }

  // boats
  const boatSpec = [['ferry', 2, 9], ['alc', 1, 6], ['bayEW', 3, 8], ['ti', 2, 7], ['gg', 1, 5]];
  for (const [name, count, speed] of boatSpec) {
    const route = prepRoute(BOAT_ROUTES[name]);
    for (let i = 0; i < count; i++) {
      const g = makeBoat(rand(6, 9));
      scene.add(g);
      boats.push({ g, route, d: rand(0, route.total), speed: rand(speed - 1.5, speed + 1.5), capsize: false });
    }
  }

  // planes
  const planeSpec = [
    { make: makeJet, cx: 120, cz: -60, r: 130, y: 60, w: 0.22 },
    { make: makeJet, cx: -30, cz: 30, r: 95, y: 78, w: -0.17 },
    { make: makeProp, cx: -230, cz: 90, r: 70, y: 30, w: 0.3 },
  ];
  for (const s of planeSpec) {
    const g = s.make();
    scene.add(g);
    planes.push({ g, ...s, ang: rand(0, Math.PI * 2), mode: 'circle', vel: null });
  }

  // clouds
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    const n = 4 + ((Math.random() * 3) | 0);
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const r = rand(8, 18);
      m.scale.set(r, r * 0.55, r * 0.8);
      m.position.set(rand(-16, 16), rand(-2, 3), rand(-9, 9));
      m.castShadow = true;
      g.add(m);
    }
    g.position.set(rand(-380, 380), rand(85, 125), rand(-380, 380));
    scene.add(g);
    clouds.push({ g, speed: rand(2.5, 4.5) });
  }

  let frozen = false;

  function update(dt, t, state) {
    const moving = state === 'alive' || state === 'rebuilding';

    for (const c of clouds) {
      c.g.position.x += c.speed * dt;
      if (c.g.position.x > 430) c.g.position.x = -430;
    }

    if (moving) {
      for (const c of cars) {
        c.d += c.speed * c.dir * dt;
        if (c.route.closed) {
          c.d %= c.route.total;
        } else {
          if (c.d >= c.route.total) { c.d = c.route.total; c.dir = -1; }
          if (c.d <= 0) { c.d = 0; c.dir = 1; }
        }
        const p = routeAt(c.route, c.d);
        c.g.position.set(p.x, 2.1, p.z);
        c.g.rotation.y = p.angle + (c.dir < 0 ? Math.PI : 0);
      }
      for (const b of boats) {
        b.d += b.speed * dt;
        b.d %= b.route.total;
        const p = routeAt(b.route, b.d);
        b.g.position.set(p.x, 0.15, p.z);
        b.g.rotation.y = p.angle;
        if (b.capsize) { // ease back upright on rebuild
          b.capsize = false;
          b.g.rotation.z = 0; b.g.position.y = 0.15;
        }
      }
      for (const pl of planes) {
        if (pl.mode === 'circle') {
          pl.ang += pl.w * dt;
          const x = pl.cx + Math.cos(pl.ang) * pl.r;
          const z = pl.cz + Math.sin(pl.ang) * pl.r;
          pl.g.position.set(x, pl.y, z);
          pl.g.rotation.set(0, Math.atan2(-Math.sin(pl.ang) * Math.sign(pl.w), Math.cos(pl.ang) * Math.sign(pl.w)), 0);
          pl.g.rotation.z = pl.w > 0 ? -0.38 : 0.38;
        } else {
          pl.g.position.addScaledVector(pl.vel, dt);
          pl.g.rotation.y = Math.atan2(pl.vel.x, pl.vel.z);
          pl.g.rotation.z = 0;
        }
      }
    }

    if (state === 'destroyed') {
      for (const pl of planes) {
        if (pl.mode === 'flee') {
          pl.g.position.addScaledVector(pl.vel, dt);
          pl.g.rotation.y = Math.atan2(pl.vel.x, pl.vel.z);
        }
      }
      for (const b of boats) {
        if (b.capsizeFlip) { // sinking animation
          b.g.rotation.z += (1.45 - b.g.rotation.z) * Math.min(1, dt * 1.2);
          b.g.position.y += (-0.7 - b.g.position.y) * Math.min(1, dt * 1.2);
        }
      }
    }
  }

  function onNuke(target) {
    frozen = true;
    for (const c of cars) {
      if (Math.random() < 0.35) {
        c.g.rotation.z = (Math.random() < 0.5 ? 1 : -1) * rand(1.2, 1.6);
        c.g.position.y += 0.25;
      }
    }
    if (boats.length) {
      boats[0].capsizeFlip = true;
      boats[1 % boats.length].capsizeFlip = true;
    }
    for (const pl of planes) {
      const dir = pl.g.position.clone().sub(target);
      dir.y = 0;
      if (dir.lengthSq() < 1) dir.set(1, 0, 0);
      dir.normalize();
      const speed = 55;
      pl.vel = dir.multiplyScalar(speed).add(new THREE.Vector3(0, 9, 0));
      pl.mode = 'flee';
    }
  }

  function onRebuild() {
    frozen = false;
    for (const c of cars) { c.g.rotation.z = 0; }
    for (const b of boats) { b.capsizeFlip = false; b.g.rotation.z = 0; b.g.position.y = 0.15; }
    for (const pl of planes) { pl.mode = 'circle'; pl.vel = null; }
  }

  return { update, onNuke, onRebuild };
}