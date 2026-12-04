import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createLife } from './life.js';
import { createNuke } from './nuke.js';
import { createControls } from './controls.js';

const $ = (id) => document.getElementById(id);
const app = $('app');

// renderer
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xdff0fa, 700, 1900);

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000);

// sky dome gradient
{
  const skyGeo = new THREE.SphereGeometry(1200, 20, 12);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(0x5fa8e8) },
      horizon: { value: new THREE.Color(0xdff0fa) },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top; uniform vec3 horizon;
      varying vec3 vWorld;
      void main() {
        float h = normalize(vWorld).y;
        vec3 c = mix(horizon, top, pow(max(h, 0.0), 0.55));
        if (h < 0.0) c = mix(horizon, vec3(0.72, 0.85, 0.92), min(1.0, -h * 3.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
}

// lights
scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x6a7f5a, 1.1));
const sun = new THREE.DirectionalLight(0xfff2d8, 2.4);
sun.position.set(260, 340, 140);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -430;
sun.shadow.camera.right = 430;
sun.shadow.camera.top = 430;
sun.shadow.camera.bottom = -430;
sun.shadow.camera.near = 50;
sun.shadow.camera.far = 1000;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.6;
scene.add(sun);
scene.add(sun.target);

// world + life + nuke
const world = buildWorld(scene);
const life = createLife(scene);

const hud = {
  toastTimer: 0,
  toast(msg, ms = 3000) {
    const el = $('toast');
    el.textContent = msg;
    el.style.opacity = 1;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { el.style.opacity = 0; }, ms);
  },
  flash() {
    const el = $('flash');
    el.style.transition = 'none';
    el.style.opacity = 1;
    void el.offsetWidth;
    el.style.transition = 'opacity 0.85s';
    el.style.opacity = 0;
  },
  impact() {
    this.flash();
    setTimeout(() => {
      $('banner').style.display = 'block';
      $('rebuildBtn').style.display = 'inline-block';
      this.toast('well, that escalated.', 3200);
    }, 900);

  },
  enable() { $('nukeBtn').disabled = false; },
  disable() { $('nukeBtn').disabled = true; },
  hideBanner() {
    $('banner').style.display = 'none';
    $('rebuildBtn').style.display = 'none';
  },
};

const nuke = createNuke(scene, camera, world, life, {
  onImpact: () => hud.impact(),
  onRebuildStart: () => hud.hideBanner(),
  onAlive: () => hud.enable(),
});

const raycaster = new THREE.Raycaster();
const controls = createControls(camera, renderer.domElement, {
  onPick(cx, cy) {
    if (!$('pickTarget').checked) return;
    if (nuke.state !== 'alive') return;
    const ndc = new THREE.Vector2(
      (cx / window.innerWidth) * 2 - 1,
      -(cy / window.innerHeight) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects([world.landMesh, world.waterMesh], false);
    if (hits.length) {
      nuke.setAim(hits[0].point);
      hud.toast('target locked ' + String.fromCharCode(9762), 1600);
    }
  },
});
controls.resize(window.innerWidth, window.innerHeight);

function fireAtAim() {
  if (nuke.state !== 'alive') return;
  nuke.preAudio();
  nuke.fire(nuke.aimPoint || world.targetDefault);
  hud.disable();
  hud.toast('missile inbound' + String.fromCharCode(8230), 2400);
}

$('nukeBtn').addEventListener('click', fireAtAim);
$('rebuildBtn').addEventListener('click', () => nuke.reset());
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyN') fireAtAim();
  if (e.code === 'KeyR') nuke.reset();
});

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  controls.resize(window.innerWidth, window.innerHeight);
});

// keep the sun centered on the view so shadows always cover the map
const clock = new THREE.Clock();
let t = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  controls.update(dt);
  world.updateWater(t);
  life.update(dt, t, nuke.state);
  nuke.update(dt, t);
  if (nuke.shakeOffset) camera.position.add(nuke.shakeOffset);
  sun.position.set(controls.state.target.x + 260, 340, controls.state.target.z + 140);
  sun.target.position.copy(controls.state.target);
  renderer.render(scene, camera);
});

hud.toast('can we nuke it? ' + String.fromCharCode(8212) + ' yes.', 4200);