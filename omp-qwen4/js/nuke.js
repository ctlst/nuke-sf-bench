import * as THREE from 'three';

const rand = (a, b) => a + Math.random() * (b - a);
const PUFF_GEO = new THREE.SphereGeometry(1, 10, 8);
const UP = new THREE.Vector3(0, 1, 0);
const easeOut = (p) => 1 - (1 - p) * (1 - p);

export function createNuke(scene, camera, world, life, hooks = {}) {
  let state = 'alive'; // alive | missile | destroyed | rebuilding
  let aim = null;
  let shake = 0;
  const shakeOffset = new THREE.Vector3();

  // particles & fx
  const puffs = [];      // generic smoke/mushroom spheres
  const fires = [];      // burning cones
  const rings = [];      // shockwave rings
  const schedule = [];   // building collapse/rebuild anims
  const rubble = [];
  let fireball = null, scorch = null, flashLight = null;
  let missile = null;
  let spawnQueue = [];   // mushroom spawn schedule
  let spawnAcc = 0;
  let persistentFade = 0;
  let fireLights = [];
  let audioCtx = null;

  // aim marker
  const marker = new THREE.Group();
  {
    const ring = new THREE.Mesh(new THREE.RingGeometry(4, 5.4, 32),
      new THREE.MeshBasicMaterial({ color: 0xff4b3e, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    marker.add(ring);
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const ctx = cv.getContext('2d');
    ctx.font = '96px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 8; ctx.strokeStyle = '#fff';
    ctx.strokeText('☢', 64, 70);
    ctx.fillStyle = '#ff4b3e';
    ctx.fillText('☢', 64, 70);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    spr.scale.set(9, 9, 1);
    spr.position.y = 9;
    marker.add(spr);
    marker.visible = false;
    scene.add(marker);
  }

  function setAim(p) {
    if (state !== 'alive') return;
    aim = p.clone();
    marker.position.set(p.x, 2.6, p.z);
    marker.visible = true;
  }

  function preAudio() {
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (_) { audioCtx = null; }
  }

  function boom() {
    if (!audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      // noise burst through sweeping lowpass
      const len = audioCtx.sampleRate * 1.4;
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, t0);
      lp.frequency.exponentialRampToValueAtTime(60, t0 + 1.2);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.9, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.5);
      src.connect(lp).connect(g).connect(audioCtx.destination);
      src.start(t0);
      // sub drop
      const osc = audioCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, t0);
      osc.frequency.exponentialRampToValueAtTime(28, t0 + 1.1);
      const og = audioCtx.createGain();
      og.gain.setValueAtTime(0.7, t0);
      og.gain.exponentialRampToValueAtTime(0.001, t0 + 1.3);
      osc.connect(og).connect(audioCtx.destination);
      osc.start(t0); osc.stop(t0 + 1.4);
    } catch (_) {}
  }

  function addPuff(opts) {
    const mat = new THREE.MeshLambertMaterial({
      color: opts.color ?? 0x999999, transparent: true, opacity: opts.opacity ?? 0.9,
    });
    const m = new THREE.Mesh(PUFF_GEO, mat);
    m.position.copy(opts.pos);
    m.scale.setScalar(opts.r0 ?? 2);
    scene.add(m);
    puffs.push({ m, vel: opts.vel ?? new THREE.Vector3(), t: 0, life: opts.life ?? Infinity,
      r0: opts.r0 ?? 2, grow: opts.grow ?? 2, growT: opts.growT ?? 2.5,
      c0: opts.c0 ?? null, c1: opts.c1 ?? null, cT: opts.cT ?? 2.2,
      fade: false, vyDecay: opts.vyDecay ?? 0 });
  }

  function fire(target) {
    if (state !== 'alive') return;
    state = 'missile';
    marker.visible = false;
    aim = null;
    const p2 = target.clone();
    const p0 = p2.clone().add(new THREE.Vector3(-260, 24, 250));
    const p1 = p0.clone().lerp(p2, 0.5).add(new THREE.Vector3(-30, 190, -40));

    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 8, 8),
      new THREE.MeshLambertMaterial({ color: 0xe8e8e8 }));
    g.add(body);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2, 8),
      new THREE.MeshLambertMaterial({ color: 0xd92b1f }));
    nose.position.y = 5;
    g.add(nose);
    for (const ry of [0, Math.PI / 2]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.12),
        new THREE.MeshLambertMaterial({ color: 0xd92b1f }));
      fin.position.y = -3.4;
      fin.rotation.y = ry;
      g.add(fin);
    }
    g.scale.setScalar(1.3);
    scene.add(g);
    missile = { g, p0, p1, p2, t: 0, dur: 2.4, trailAcc: 0 };
  }

  function impact(target) {
    state = 'destroyed';
    shake = 1.6;
    life.onNuke(target);
    hooks.onImpact?.();
    boom();

    // white flash light
    flashLight = new THREE.PointLight(0xfff2cc, 9, 700, 1.6);
    flashLight.position.set(target.x, 45, target.z);
    scene.add(flashLight);

    // fireball
    fireball = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 1 }));
    fireball.position.set(target.x, target.y + 6, target.z);
    fireball.scale.setScalar(3);
    scene.add(fireball);

    // scorch mark
    scorch = new THREE.Mesh(new THREE.CircleGeometry(1, 28),
      new THREE.MeshBasicMaterial({ color: 0x141210, transparent: true, opacity: 0.8 }));
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.set(target.x, 2.06, target.z);
    scorch.scale.setScalar(1);
    scene.add(scorch);

    // shockwave rings
    const ringDefs = [
      { color: 0xffffff, op: 0.9, dur: 1.7, max: 300, y: 2.3 },
      { color: 0xc9b89a, op: 0.7, dur: 2.6, max: 240, y: 2.28 },
      { color: 0x8a7355, op: 0.5, dur: 3.4, max: 180, y: 2.27 },
    ];
    for (const d of ringDefs) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64),
        new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: d.op, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(target.x, d.y, target.z);
      m.scale.setScalar(0.1);
      scene.add(m);
      rings.push({ m, t: 0, dur: d.dur, max: d.max, op: d.op });
    }

    // building collapse schedule (shockwave-front delay)
    for (const b of world.buildings) {
      const dist = Math.hypot(b.x - target.x, b.z - target.z);
      schedule.push({
        b, delay: dist / 95 + rand(0, 0.5), dur: 1.15, p: 0, done: false,
        tiltX: rand(-0.16, 0.16), tiltZ: rand(-0.16, 0.16),
        sTarget: rand(0.05, 0.14), charred: false,
        mat: world.charredMats[(Math.random() * world.charredMats.length) | 0],
      });
    }

    // rubble piles
    for (let i = 0; i < 55; i++) {
      for (let tries = 0; tries < 12; tries++) {
        const a = rand(0, Math.PI * 2), r = rand(8, 95);
        const x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r;
        if (!world.pointInPoly(x, z)) continue;
        const m = new THREE.Mesh(new THREE.BoxGeometry(rand(0.8, 2.6), rand(0.5, 1.6), rand(0.8, 2.6)),
          world.charredMats[(Math.random() * world.charredMats.length) | 0]);
        m.position.set(x, 2.2, z);
        m.rotation.y = rand(0, Math.PI);
        m.castShadow = true;
        m.visible = false;
        scene.add(m);
        rubble.push(m);
        break;
      }
    }
    for (const m of rubble) m.visible = true;

    // fires on land near ground zero
    for (let i = 0; i < 46; i++) {
      for (let tries = 0; tries < 20; tries++) {
        const a = rand(0, Math.PI * 2), r = rand(6, 115);
        const x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r;
        if (!world.pointInPoly(x, z)) continue;
        const g = new THREE.Group();
        const outer = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.2, 6),
          new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.95 }));
        outer.position.y = 2.1;
        g.add(outer);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.8, 6),
          new THREE.MeshBasicMaterial({ color: 0xffd23e, transparent: true, opacity: 0.95 }));
        inner.position.y = 1.6;
        g.add(inner);
        g.position.set(x, 2, z);
        scene.add(g);
        fires.push({ g, phase: rand(0, 10), x, z });
        break;
      }
    }
    // a few flickering fire lights
    for (let i = 0; i < 3 && fires.length; i++) {
      const f = fires[(Math.random() * fires.length) | 0];
      const l = new THREE.PointLight(0xff8c3a, 2.5, 90, 1.8);
      l.position.set(f.x, 7, f.z);
      scene.add(l);
      fireLights.push({ l, phase: rand(0, 10) });
    }

    // mushroom cloud spawn queue
    spawnQueue = [];
    for (let i = 0; i < 18; i++) spawnQueue.push({ at: i * 0.1, mode: 'stem' });
    for (let i = 0; i < 30; i++) spawnQueue.push({ at: 1.2 + i * 0.07, mode: 'cap' });
    spawnAcc = 0;
  }

  function updatePuffs(dt, t) {
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.t += dt;
      if (p.vyDecay) p.vel.y *= Math.exp(-dt * p.vyDecay);
      p.m.position.addScaledVector(p.vel, dt);
      const g = p.r0 + p.grow * Math.min(p.t, p.growT);
      p.m.scale.setScalar(g);
      if (p.c0) p.m.material.color.lerpColors(p.c0, p.c1, Math.min(p.t / p.cT, 1));
      let op = p.fade ? Math.max(0, 0.9 - p.t / 1.6) : 0.9;
      if (p.life !== Infinity && p.t > p.life) op = Math.max(0, op * (1 - (p.t - p.life) / 1.2));
      p.m.material.opacity = op;
      if ((p.life !== Infinity && p.t > p.life + 1.2) || (p.fade && op <= 0)) {
        scene.remove(p.m);
        p.m.material.dispose();
        puffs.splice(i, 1);
      }
    }
  }

  function update(dt, t) {
    // aim marker pulse
    if (marker.visible) {
      const s = 1 + 0.14 * Math.sin(t * 5);
      marker.scale.setScalar(s);
    }

    if (state === 'missile' && missile) {
      missile.t += dt;
      const p = Math.min(missile.t / missile.dur, 1);
      const q = 1 - p;
      const pos = new THREE.Vector3()
        .addScaledVector(missile.p0, q * q)
        .addScaledVector(missile.p1, 2 * q * p)
        .addScaledVector(missile.p2, p * p);
      const tan = new THREE.Vector3()
        .addScaledVector(new THREE.Vector3().subVectors(missile.p1, missile.p0), 2 * q)
        .addScaledVector(new THREE.Vector3().subVectors(missile.p2, missile.p1), 2 * p);
      missile.g.position.copy(pos);
      missile.g.quaternion.setFromUnitVectors(UP, tan.normalize());
      missile.trailAcc += dt;
      if (missile.trailAcc > 0.05) {
        missile.trailAcc = 0;
        addPuff({ pos: pos.clone(), r0: 1.1, grow: 1.6, growT: 1.4, life: 1.6,
          color: 0xdddddd, opacity: 0.5, vel: new THREE.Vector3(rand(-1, 1), rand(0, 2), rand(-1, 1)) });
      }
      if (p >= 1) {
        scene.remove(missile.g);
        missile = null;
        impact(world._nukeTarget ?? new THREE.Vector3(-120, 2, -150));
      }
    }

    if (state === 'destroyed' || state === 'rebuilding') {
      // mushroom spawns
      if (spawnQueue.length) {
        spawnAcc += dt;
        while (spawnQueue.length && spawnQueue[0].at <= spawnAcc) {
          const s = spawnQueue.shift();
          const tgt = lastTarget;
          if (s.mode === 'stem') {
            addPuff({
              pos: new THREE.Vector3(tgt.x + rand(-4, 4), 3, tgt.z + rand(-4, 4)),
              r0: rand(2.5, 4), grow: 3.6, growT: 2.6, vyDecay: 0.16,
              vel: new THREE.Vector3(rand(-0.6, 0.6), rand(13, 17), rand(-0.6, 0.6)),
              c0: new THREE.Color(0xffb36b), c1: new THREE.Color(0x82878f), cT: 2.4,
              opacity: 0.92,
            });
          } else {
            const a = rand(0, Math.PI * 2), r = rand(5, 15);
            addPuff({
              pos: new THREE.Vector3(tgt.x + Math.cos(a) * r, rand(66, 96), tgt.z + Math.sin(a) * r),
              r0: rand(5, 8), grow: 3.0, growT: 3.2,
              vel: new THREE.Vector3(Math.cos(a) * rand(5, 10), rand(2, 4.5), Math.sin(a) * rand(5, 10)),
              c0: new THREE.Color(0xffb36b), c1: new THREE.Color(0x7d838c), cT: 2.6,
              opacity: 0.9,
            });
          }
        }
      }
    }

    // collapse / rebuild schedules
    let pending = 0;
    for (const s of schedule) {
      if (s.done) continue;
      pending++;
      if (s.delay > 0) { s.delay -= dt; continue; }
      s.p = Math.min(1, s.p + dt / s.dur);
      const e = easeOut(s.p);
      if (!s.rebuilding) {
        s.b.mesh.scale.y = 1 + (s.sTarget - 1) * e;
        s.b.mesh.rotation.x = s.tiltX * e;
        s.b.mesh.rotation.z = s.tiltZ * e;
        if (s.p >= 1 && !s.charred) {
          s.b.mesh.material = s.mat;
          s.charred = true;
          s.done = true;
        }
      } else {
        s.b.mesh.scale.y = s.sTarget + (1 - s.sTarget) * e;
        s.b.mesh.rotation.x = s.tiltX * (1 - e);
        s.b.mesh.rotation.z = s.tiltZ * (1 - e);
        if (s.p > 0.55 && s.charred) {
          s.b.mesh.material = s.b.mesh.userData.mat;
          s.charred = false;
        }
        if (s.p >= 1) s.done = true;
      }
    }

    // fireball
    if (fireball) {
      fireball.userData = fireball.userData || {};
      const fb = fireball.userData;
      fb.t = (fb.t || 0) + dt;
      const p = Math.min(fb.t / 0.85, 1);
      fireball.scale.setScalar(3 + 49 * easeOut(p));
      fireball.material.color.lerpColors(new THREE.Color(0xffd27a), new THREE.Color(0xff6a2a), Math.min(fb.t / 1.2, 1));
      if (fb.t > 0.85) fireball.material.opacity = Math.max(0, 1 - (fb.t - 0.85) / 1.05);
      if (fb.t > 2) {
        scene.remove(fireball);
        fireball.geometry.dispose();
        fireball.material.dispose();
        fireball = null;
      }
    }

    // scorch grows
    if (scorch) {
      const targetScale = scorch.userData.ts ?? 62;
      if (scorch.scale.x < targetScale) {
        scorch.scale.setScalar(Math.min(targetScale, scorch.scale.x + dt * 70));
      }
    }

    // rings expand
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.t += dt;
      const p = Math.min(r.t / r.dur, 1);
      r.m.scale.setScalar(0.1 + r.max * easeOut(p));
      r.m.material.opacity = r.op * (1 - p);
      if (p >= 1) {
        scene.remove(r.m);
        r.m.geometry.dispose();
        r.m.material.dispose();
        rings.splice(i, 1);
      }
    }

    // flash light decay
    if (flashLight) {
      flashLight.intensity = Math.max(0, flashLight.intensity - dt * 14);
      if (flashLight.intensity <= 0) {
        scene.remove(flashLight);
        flashLight = null;
      }
    }

    // fires flicker + smoke columns
    if (state === 'destroyed' || state === 'rebuilding') {
      const fadeK = state === 'rebuilding' ? Math.max(0, 1 - persistentFade / 1.6) : 1;
      for (const f of fires) {
        const sy = (1 + 0.35 * Math.sin(t * 13 + f.phase) + 0.18 * Math.sin(t * 29 + f.phase * 2)) * fadeK;
        f.g.scale.set(1, Math.max(0.001, sy), 1);
        f.g.visible = fadeK > 0.02;
      }
      for (const fl of fireLights) {
        fl.l.intensity = (2 + 1.4 * Math.sin(t * 17 + fl.phase) + Math.random()) * fadeK;
        fl.l.visible = fadeK > 0.02;
      }
      if (state === 'destroyed' && puffs.length < 130 && fires.length) {
        if (Math.random() < dt * 3.2) {
          const f = fires[(Math.random() * fires.length) | 0];
          addPuff({
            pos: new THREE.Vector3(f.x + rand(-1, 1), 4, f.z + rand(-1, 1)),
            r0: rand(1.4, 2.2), grow: 1.6, growT: 3, life: 5,
            color: 0x555555, opacity: 0.5,
            vel: new THREE.Vector3(rand(-0.8, 0.8), rand(9, 13), rand(-0.8, 0.8)),
          });
        }
      }
      // mushroom fade during rebuild
      if (state === 'rebuilding') {
        persistentFade += dt;
        for (const p of puffs) {
          if (p.life === Infinity) p.fade = true;
        }
      }
    }

    updatePuffs(dt, t);

    // rubble shrink on rebuild
    if (state === 'rebuilding') {
      for (const m of rubble) {
        if (m.visible && m.scale.x > 0.01) {
          m.scale.multiplyScalar(Math.max(0, 1 - dt * 1.4));
          if (m.scale.x <= 0.01) m.visible = false;
        }
      }
    }

    // scorch fade on rebuild
    if (state === 'rebuilding' && scorch) {
      scorch.material.opacity = Math.max(0, scorch.material.opacity - dt * 0.5);
    }

    // camera shake
    if (shake > 0) {
      shakeOffset.set(rand(-0.5, 0.5), rand(-0.3, 0.3), rand(-0.5, 0.5)).multiplyScalar(shake * 2.4);
      shake -= dt * 1.05;
      if (shake <= 0) { shake = 0; shakeOffset.set(0, 0, 0); }
    } else {
      shakeOffset.set(0, 0, 0);
    }

    // rebuild finished?
    if (state === 'rebuilding' && pending === 0 && persistentFade > 2.2) {
      finishRebuild();
    }
  }

  let lastTarget = new THREE.Vector3(-120, 2, -150);

  function reset() {
    if (state !== 'destroyed') return;
    state = 'rebuilding';
    persistentFade = 0;
    hooks.onRebuildStart?.();
    life.onRebuild();
    for (const s of schedule) {
      if (!s.done) continue;
      const dist = Math.hypot(s.b.x - lastTarget.x, s.b.z - lastTarget.z);
      s.rebuilding = true;
      s.done = false;
      s.p = 0;
      s.delay = dist / 55 + rand(0, 0.3);
      s.dur = 1.0;
    }
    // collapse anims that never finished still reverse
    for (const s of schedule) {
      if (s.done) continue;
      s.rebuilding = true;
      s.delay = Math.min(s.delay, 0.2);
    }
  }

  function finishRebuild() {
    state = 'alive';
    // clear residual fx
    for (const p of puffs) { scene.remove(p.m); p.m.material.dispose(); }
    puffs.length = 0;
    for (const f of fires) scene.remove(f.g);
    fires.length = 0;
    for (const fl of fireLights) scene.remove(fl.l);
    fireLights.length = 0;
    for (const m of rubble) { scene.remove(m); }
    rubble.length = 0;
    if (scorch) { scene.remove(scorch); scorch.geometry.dispose(); scorch.material.dispose(); scorch = null; }
    hooks.onAlive?.();
  }

  // wrap fire() to remember target for mushroom spawns
  const _fire = fire;
  function fireWithTarget(target) {
    lastTarget = target.clone();
    world._nukeTarget = lastTarget;
    _fire(target);
  }

  return {
    fire: fireWithTarget,
    update,
    reset,
    setAim,
    preAudio,
    get state() { return state; },
    get shakeOffset() { return shake > 0 ? shakeOffset : null; },
    get aimPoint() { return aim; },
  };
}