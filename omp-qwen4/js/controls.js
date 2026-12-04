import * as THREE from 'three';

// Orthographic isometric camera rig: drag-pan, wheel-zoom, right-drag/Q/E rotate.
export function createControls(camera, dom, opts = {}) {
  const st = {
    target: new THREE.Vector3(-40, 0, -40),
    theta: 0.5,          // azimuth around Y
    phi: 0.62,           // polar angle (~35.5 deg, classic iso feel)
    zoom: 185,           // ortho half-height
    dist: 600,
  };
  let aspect = 1;
  const keys = new Set();
  let downBtn = -1, moved = 0, lx = 0, ly = 0, panning = false, rotating = false;

  dom.addEventListener('contextmenu', (e) => e.preventDefault());

  dom.addEventListener('pointerdown', (e) => {
    downBtn = e.button; moved = 0; lx = e.clientX; ly = e.clientY;
    panning = e.button === 0;
    rotating = e.button === 1 || e.button === 2;
    try { dom.setPointerCapture(e.pointerId); } catch (_) {}
  });

  dom.addEventListener('pointermove', (e) => {
    if (downBtn < 0) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if (rotating) {
      st.theta -= dx * 0.0045;
    } else if (panning) {
      const wpp = (2 * st.zoom) / dom.clientHeight;
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
      right.y = 0; right.normalize();
      const back = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 2);
      back.y = 0; back.normalize();
      st.target.addScaledVector(right, -dx * wpp);
      st.target.addScaledVector(back, -dy * wpp);
      st.target.x = THREE.MathUtils.clamp(st.target.x, -400, 400);
      st.target.z = THREE.MathUtils.clamp(st.target.z, -400, 400);
    }
  });

  dom.addEventListener('pointerup', (e) => {
    if (downBtn === 0 && moved < 6 && opts.onPick) opts.onPick(e.clientX, e.clientY);
    downBtn = -1; panning = false; rotating = false;
  });

  dom.addEventListener('wheel', (e) => {
    e.preventDefault();
    st.zoom = THREE.MathUtils.clamp(st.zoom * Math.exp(e.deltaY * 0.0012), 45, 430);
    apply();
  }, { passive: false });

  window.addEventListener('keydown', (e) => keys.add(e.code));
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  function apply() {
    camera.left = -st.zoom * aspect;
    camera.right = st.zoom * aspect;
    camera.top = st.zoom;
    camera.bottom = -st.zoom;
    camera.updateProjectionMatrix();
  }

  function update(dt) {
    if (keys.has('KeyQ') || keys.has('ArrowLeft')) st.theta += 1.5 * dt;
    if (keys.has('KeyE') || keys.has('ArrowRight')) st.theta -= 1.5 * dt;
    camera.position.set(
      st.target.x + st.dist * Math.sin(st.theta) * Math.cos(st.phi),
      st.target.y + st.dist * Math.sin(st.phi),
      st.target.z + st.dist * Math.cos(st.theta) * Math.cos(st.phi),
    );
    camera.lookAt(st.target);
    camera.updateMatrixWorld();
  }

  return { update, apply, state: st, resize(w, h) { aspect = w / h; apply(); } };
}