// The 3D stage: one product, studio light, no waiting on the page. Loaded only when a viewer comes near the screen.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files = {};
// some hosts will not serve model files, so a page can ask for the same model as text
const asText = async (n) => { const t = atob(await (await fetch(`/assets/3d/${n}.json`)).json()), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return loader.parseAsync(b.buffer, ''); };
const fetchModel = (n) => (files[n] ||= window.AERO_TEXT_MODELS ? asText(n) : loader.loadAsync(`/assets/3d/${n}.glb?v=${MODELS_V}`));
const lerp = (a, b, t) => a + (b - a) * t, sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// the same softboxes as the studio pictures, painted on cards around the product
function studio(renderer, warm = 1) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x090b10); const tex = document.createElement('canvas'); tex.width = tex.height = 64; const c = tex.getContext('2d'), g = c.createImageData(64, 64); const f = (v) => sm(Math.min(v, 1 - v) / 0.36);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const v = 255 * f((x + 0.5) / 64) * f((y + 0.5) / 64), i = (y * 64 + x) * 4; g.data[i] = g.data[i + 1] = g.data[i + 2] = v; g.data[i + 3] = 255; } c.putImageData(g, 0, 0); const map = new THREE.CanvasTexture(tex);
  const card = (x, y, z, w, h, col, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(col).multiplyScalar(p), side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  card(0, 5, -1.2, 7.4, 5, 0xeef2fb, 11); card(-4.8, 3, 3.8, 3, 5.4, 0xffecd4, 13); card(5, 2, -1, 1.7, 5.6, 0xb4cbff, 15); card(-3.4, 2, -4.6, 1.5, 5.6, 0xffd9a4, 17 * warm); card(3.6, 1.7, -4.8, 1.3, 5.2, 0xd7e3ff, 15); card(2.6, 3.2, 6.4, 6.4, 4, 0xdfe8ff, 7);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.MeshBasicMaterial({ color: 0x0c0f15 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -1.6; s.add(fl);
  const P = new THREE.PMREMGenerator(renderer), t = P.fromScene(s, 0.012).texture; P.dispose(); return t;
}

const LOOK = { // surface name -> finish
  Shell: { color: 0x33373e, roughness: 0.4, metalness: 0.02, clearcoat: 0.22, clearcoatRoughness: 0.24 }, 'Lower shell': { color: 0x1b1d21, roughness: 0.52, metalness: 0 }, 'Matte black': { color: 0x0b0c0e, roughness: 0.6 }, 'Black glass': { color: 0x030405, roughness: 0.09, specularIntensity: 0.55, clearcoat: 0.18, clearcoatRoughness: 0.05 },
  Lens: { color: 0x05070c, roughness: 0.03, metalness: 0.3 }, 'Coated lens': { color: 0x140b24, roughness: 0.03, metalness: 0.75, iridescence: 1, iridescenceIOR: 1.5 }, Germanium: { color: 0x5a4a55, roughness: 0.1, metalness: 1 }, Gold: { color: 0xdcb05a, roughness: 0.3, metalness: 1, emissive: 0x5c4012, emissiveIntensity: 1 }, 'Satin metal': { color: 0x8d9095, roughness: 0.34, metalness: 1 }, 'Dark metal': { color: 0x3a3d42, roughness: 0.36, metalness: 1 }, Rubber: { color: 0x101113, roughness: 0.88 }, Carbon: { color: 0x121316, roughness: 0.42, metalness: 0.05, clearcoat: 0.3, clearcoatRoughness: 0.2 }, Twill: { color: 0x565b63, roughness: 0.3, metalness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.06 }, 'Twill flat': { color: 0x565b63, roughness: 0.3, metalness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.06 }, Ceramic: { color: 0xcfc8b8, roughness: 0.5 }, Copper: { color: 0xa8562c, roughness: 0.36, metalness: 1 }, Print: { color: 0xc9ccd1, roughness: 0.5 },
  Pad: { color: 0x1b1d21, roughness: 0.66 }, 'Post inside': { color: 0x1f2226, roughness: 0.55 }, 'Cloth sand': { color: 0xb7a88f, roughness: 0.96, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xd8c9ae) }, Board: { color: 0x10261f, roughness: 0.5 }, Chip: { color: 0x0d0e10, roughness: 0.38 }, Cell: { color: 0x1b1f27, roughness: 0.45 },
  'Anodised graphite': { color: 0x33373e, roughness: 0.34, metalness: 0.85 },
};
const GLOW = { 'Window light': [0xffab40, 1], 'White light': [0xfff4e2, 1], 'Red light': [0xff2a1c, 1], 'Green light': [0x2dff74, 0.95], 'Post light': [0xffb35c, 1], Halo: [0xffb35c, 0.9] }; // shown exactly as given

// 2x2 carbon twill, four tows to a repeat
let cloth; function weave() {
  if (cloth) return cloth; const N = 128, q = N / 4, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), hump = (f) => 1 - Math.abs(f * 2 - 1) ** 2.4;
  for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) { const over = (Math.floor(u / q) + Math.floor(v / q)) % 4 < 2, h = over ? hump((u % q) / q) : hump((v % q) / q) * 0.42, k = 34 + 200 * h, i = (v * N + u) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = k; im.data[i + 3] = 255; }
  x.putImageData(im, 0, 0); cloth = new THREE.CanvasTexture(c); cloth.wrapS = cloth.wrapT = THREE.RepeatWrapping; cloth.colorSpace = THREE.SRGBColorSpace; cloth.anisotropy = 8; return cloth;
}

async function build(name, mats) {
  const gltf = await fetchModel(name), root = gltf.scene.clone(true), parts = {};
  for (const n of [...root.children]) { const w = new THREE.Group(); w.name = n.name; w.position.copy(n.position); n.position.set(0, 0, 0); root.remove(n); w.add(n); w.home = w.position.clone(); parts[n.name] = w; root.add(w); }
  root.traverse((o) => {
    if (!o.isMesh) return; const k = o.material.name;
    if (GLOW[k]) o.material = mats[k] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(GLOW[k][0]).multiplyScalar(GLOW[k][1]), toneMapped: false });
    else { const L = LOOK[k] || { color: 0x24272c, roughness: 0.5 }; o.material = mats[k] ||= new (L.clearcoat || L.sheen || L.iridescence ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ ...L, vertexColors: true, ...(k.startsWith('Twill') && { map: weave() }) }); }
  });
  return { root, parts };
}

const VIEW = {
  sentinel: { cam: [0.78, 0.5, 1.02], at: [0, 0.055, 0], lens: 22, y: 0.078, floor: 0.42 },
  post: { cam: [1.55, 1.12, 2.3], at: [0, 0.36, 0], lens: 25, y: 0, floor: 0.62 },
  guardian: { cam: [0.95, 0.72, 1.62], at: [0, 0.42, 0], lens: 27, y: 0, floor: 0.26 },
  hub: { cam: [0.22, 0.14, 0.42], at: [0, 0.066, 0], lens: 25, y: 0, floor: 0.12 },
};

window.AeroStage = async function (canvas, name, on) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.55; R.debug.checkShaderErrors = false;
  let ratio = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(ratio); const S = new THREE.Scene(), V = VIEW[name]; S.environment = studio(R);
  const mats = {}, main = await build(name, mats), parts = main.parts; let pet = null; if (name === 'post') pet = await build('sentinel', mats);
  const body = new THREE.Group(); body.add(main.root); main.root.position.y = V.y; S.add(body); if (pet) { pet.root.position.y = 0.215; body.add(pet.root); }
  // soft pool of shade under it
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.55, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const m = new THREE.Mesh(new THREE.PlaneGeometry(V.floor * 2.9, V.floor * 2.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.001; S.add(m); body.shade = m; }
  // searchlight
  let ray = null; if (name === 'sentinel') { const g = new THREE.ConeGeometry(0.16, 0.8, 48, 1, true); g.translate(0, -0.4, 0); g.rotateX(-Math.PI / 2); ray = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying float d;varying vec3 n,v;void main(){d=clamp(position.z/.8,0.,1.);n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float k;varying float d;varying vec3 n,v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(1.,.94,.82,1.)*k*f*(1.-d)*(1.-d)*.5;}' })); ray.position.set(0.0245, 0, 0.0275); parts.eye.add(ray); }
  if (name === 'guardian') { parts.head.attach(parts.shutter); parts.shutter.home = parts.shutter.position.clone(); }

  const cam = new THREE.PerspectiveCamera(V.lens, 1, 0.02, 30), O = new OrbitControls(cam, canvas); cam.position.set(...V.cam); O.target.set(...V.at); O.enableZoom = O.enablePan = false; O.enableDamping = true; O.dampingFactor = 0.06; O.rotateSpeed = 0.75; O.minPolarAngle = 0.35; O.maxPolarAngle = 1.62; O.autoRotate = !on.still; O.autoRotateSpeed = 0.7; canvas.style.touchAction = 'pan-y'; O.update(); const dist = cam.position.distanceTo(O.target);
  const st = { fly: 0, apart: 0, lamp: 1, roof: 0.1, mast: 0.55, shutter: 0, ...on.start }, want = { ...st }; let spin = 0, t = 0;
  const SPLIT = { shell: [0, 0.125, 0], core: [0, 0.03, 0], lower: [0, -0.045, 0], eye: [0, -0.03, 0.11], prop0: [0, 0.08, 0], prop1: [0, 0.08, 0], prop2: [0, 0.08, 0], prop3: [0, 0.08, 0] };
  function pose(dt) {
    let moving = false; for (const k in want) { const d = want[k] - st[k]; if (Math.abs(d) > 0.0008) { st[k] += d * (1 - Math.exp(-dt * (k === 'roof' || k === 'mast' ? 9 : 4.6))); moving = true; } else st[k] = want[k]; }
    const P = parts; t += dt;
    if (name === 'sentinel') {
      spin += dt * st.fly * 46; const a = st.apart; main.root.position.y = V.y + sm(st.fly) * 0.1 + a * 0.05 + Math.sin(t * 1.7) * 0.006 * st.fly; main.root.rotation.z = Math.sin(t * 1.1) * 0.02 * st.fly; main.root.rotation.x = Math.sin(t * 0.9 + 1) * 0.016 * st.fly;
      for (const k in SPLIT) P[k] && P[k].position.set(P[k].home.x + SPLIT[k][0] * a, P[k].home.y + SPLIT[k][1] * a, P[k].home.z + SPLIT[k][2] * a);
      [0, 1, 2, 3].forEach((i) => (P['prop' + i].rotation.y = spin * (i === 0 || i === 3 ? 1 : -1))); P.eye.rotation.x = lerp(0.1, 0.1 + Math.sin(t * 0.7) * 0.22, st.fly); P.eye.rotation.y = Math.sin(t * 0.5) * 0.12 * st.fly;
      ray.material.uniforms.k.value = st.lamp * (0.5 + 0.5 * st.fly); body.shade.material.opacity = 1 - 0.5 * st.fly - 0.3 * a; O.target.y = V.at[1] + 0.055 * a + 0.05 * st.fly; mats['White light'].color.set(GLOW['White light'][0]).multiplyScalar(lerp(0.1, 1, st.lamp)); mats['Window light'].color.set(GLOW['Window light'][0]).multiplyScalar(lerp(0.07, 1, st.lamp)); mats['Red light'].color.set(GLOW['Red light'][0]).multiplyScalar(lerp(0.1, 1, st.lamp)); mats['Green light'].color.set(GLOW['Green light'][0]).multiplyScalar(lerp(0.1, 0.95, st.lamp));
    }
    if (name === 'post') { const o = sm(st.roof / 0.55) * 2.06; P.lidR.rotation.z = -o; P.lidL.rotation.z = o; const up = sm((st.roof - 0.6) / 0.4); pet.root.position.y = 0.215 + up * 0.46 + Math.sin(t * 1.8) * 0.006 * up; const sp = sm((st.roof - 0.52) / 0.12); spin += dt * 46 * sp; [0, 1, 2, 3].forEach((i) => (pet.parts['prop' + i].rotation.y = spin * (i === 0 || i === 3 ? 1 : -1))); pet.root.visible = st.roof > 0.02; moving ||= sp > 0; }
    if (name === 'guardian') { const d = st.mast * 0.376; [0.36, 0.7, 1].forEach((q, i) => (P['mast' + i].position.y = P['mast' + i].home.y + d * q)); P.head.position.y = P.head.home.y + d; P.head.rotation.y = Math.sin(t * 0.55) * 0.38 * (on.still ? 0 : 1); P.shutter.rotation.x = lerp(-1.95, 0, sm(st.shutter)); O.target.y = lerp(0.33, 0.47, st.mast); }
    return moving;
  }
  const state = (k) => { const c = { secure: [0xffab40, 1], event: [0xff2a1a, 1], off: [0x22262d, 1] }[k]; mats['Window light'].color.set(c[0]).multiplyScalar(c[1]); wake(); };

  let W = 0, H = 0; const size = () => { const r = canvas.getBoundingClientRect(), w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height)); if (w === W && h === H) return; W = w; H = h; R.setSize(w, h, false); cam.aspect = w / h; const k = Math.max(1, 1.28 / cam.aspect); cam.fov = V.lens * (cam.aspect < 1.28 ? Math.min(1.9, k) : 1); cam.updateProjectionMatrix(); wake(); };
  let raf = 0, last = 0, seen = false, ema = 16, n = 0, idle = performance.now(); const q = new THREE.Vector3(), nrm = new THREE.Vector3(), dir = new THREE.Vector3();
  function frame(now) {
    raf = 0; if (!seen || document.hidden) return; const gap = last ? now - last : 16, dt = Math.min(gap, 50) / 1000; last = now; pose(dt); O.update(dt); R.render(S, cam);
    if (on.pins) on.pins.forEach((p) => { const w = parts[p.part]; q.set(...p.at).sub(w.home).applyMatrix4(w.matrixWorld); nrm.set(...p.n).transformDirection(w.matrixWorld); dir.copy(cam.position).sub(q).normalize(); const f = nrm.dot(dir); q.project(cam); p.move((q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H, f); });
    if (gap < 300) { ema += (gap - ema) * 0.06; if (++n > 50 && ema > 27 && ratio > 1) { ratio = Math.max(1, ratio * 0.8); R.setPixelRatio(ratio); W = 0; size(); n = 0; ema = 16; } }
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  O.addEventListener('start', () => { O.autoRotate = false; canvas.classList.add('held'); on.touched && on.touched(); }); O.addEventListener('end', () => canvas.classList.remove('held'));
  canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); O.autoRotate = false; const s = new THREE.Spherical().setFromVector3(cam.position.clone().sub(O.target)); s.theta += d[0] * 0.18; s.phi = Math.min(1.62, Math.max(0.35, s.phi + d[1] * 0.12)); cam.position.setFromSpherical(s).add(O.target); });
  size(); pose(1); O.update(); await R.compileAsync(S, cam); new ResizeObserver(size).observe(canvas); new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; wake(); }).observe(canvas); document.addEventListener('visibilitychange', wake); seen = true; frame(performance.now());
  return { set: (k, v) => { want[k] = v; if (k === 'apart' && v) want.fly = 0; if (k === 'fly' && v) want.apart = 0; wake(); }, get: (k) => want[k], state, face: (x, y, z) => { O.autoRotate = false; const to = new THREE.Vector3(x, y, z).setLength(dist).add(O.target), from = cam.position.clone(), t0 = performance.now(); const go = (m) => { const k = sm((m - t0) / 900), a = from.clone().sub(O.target), b = to.clone().sub(O.target); cam.position.copy(a.lerp(b, k).setLength(dist).add(O.target)); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); } };
};
