// Product viewer: drag to turn Sentinel, Guardian and Hub.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeSentinel, makeGuardian, makeHub } from './models.js';
import { breath, caught, prepare, reflections } from './gentle.js';

export async function initViewer(canvas, { strong = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.debug.checkShaderErrors = false;
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.environment = await reflections(renderer, new RoomEnvironment());

  const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
  key.position.set(3, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
  key.shadow.radius = 6;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fb6ff, 1.4);
  rim.position.set(-4, 3, -5);
  scene.add(rim);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(4, 64), new THREE.ShadowMaterial({ opacity: 0.35 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const models = {
    sentinel: { obj: makeSentinel(), y: 0.95, scale: 1.15, cam: [4.6, 2.3, 4.4], target: [0, 0.7, 0] },
    guardian: { obj: makeGuardian(), y: 0, scale: 1.55, cam: [3.6, 2.0, 3.8], target: [0, 0.95, 0] },
    hub: { obj: makeHub(), y: 0, scale: 1.25, cam: [3.4, 1.9, 3.5], target: [0, 0.8, 0] },
  };
  for (const m of Object.values(models)) {
    m.obj.scale.setScalar(m.scale);
    m.obj.position.y = m.y;
    m.obj.visible = false;
    scene.add(m.obj);
    await breath(0);
  }

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const controls = new OrbitControls(camera, canvas);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.minPolarAngle = 0.6;
  controls.maxPolarAngle = 1.45;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotate = !reduce;

  let current = null, swapT = 1, moved = 0;
  const now = () => performance.now();
  function show(name) {
    const m = models[name];
    if (!m || current === m) return;
    if (current) current.obj.visible = false;
    current = m;
    m.obj.visible = true;
    camera.position.set(...m.cam);
    controls.target.set(...m.target);
    controls.update();
    swapT = reduce ? 1 : 0;
    wake();
  }

  let W = 0, H = 0;
  function resize() {
    const r = canvas.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w === W && h === H) return;
    W = w; H = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    wake();
  }

  // It turns by itself for a few seconds, slows down and holds still until it is touched again: a picture that does not change costs the computer nothing.
  // On a computer with strong graphics it keeps going for as long as it is on screen.
  let visible = false, raf = 0, last = 0, t = 0, pace = 1, ema = 16, n = 0, ready = false;
  const HOLD = strong || reduce ? 1e9 : 9000;
  function wake() { moved = now(); if (ready && !raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } }
  function draw(dt) {
    if (!current) return;
    t += dt * pace;
    if (swapT < 1) {
      swapT = Math.min(1, swapT + dt * 2.7);
      const e = 1 - Math.pow(1 - swapT, 3);
      current.obj.scale.setScalar(current.scale * (0.92 + 0.08 * e));
      current.obj.rotation.y = (1 - e) * -0.6;
    }
    if (current === models.sentinel) current.obj.position.y = current.y + Math.sin(t * 1.6) * 0.04;
    current.obj.userData.tick(t);
    controls.autoRotateSpeed = 1.1 * pace;
    controls.update(dt);
    renderer.render(scene, camera);
  }
  function loop(time) {
    raf = 0;
    if (!visible || document.hidden) return;
    const gap = last ? time - last : 16; last = time;
    const idle = now() - moved;
    pace = idle < HOLD ? Math.min(1, pace + gap / 500) : Math.max(0, pace - gap / 1400);
    draw(Math.min(gap, 50) / 1000);
    // a slower computer gets a slightly smaller picture rather than a stutter
    if (gap < 400) { ema += (gap - ema) * 0.08; if (++n > 40 && ema > 26 && ratio > 1) { ratio = Math.max(1, ratio * 0.8); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); n = 0; ema = 16; } }
    if (pace > 0) raf = requestAnimationFrame(loop);
    else if (ratio < Math.min(window.devicePixelRatio || 1, 2)) { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, H, false); draw(0); renderer.setPixelRatio(ratio); W = 0; } // holding still: full sharpness
  }
  new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) wake(); }, { threshold: 0 }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  for (const e of ['pointerdown', 'pointermove', 'touchstart']) canvas.addEventListener(e, () => { if (e !== 'pointermove' || pace < 1 || !raf) { if (W === 0) resize(); } wake(); }, { passive: true });

  resize();
  await prepare(renderer, scene, camera);
  show('sentinel');
  draw(0);
  await caught(renderer);
  ready = true; visible = true; wake();
  return { show };
}
