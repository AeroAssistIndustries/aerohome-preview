// The hero film: a modern Arizona desert home at dusk, with Sentinel flying its perimeter.
// Drawn once, here, and shipped as a film (assets/film), so a visitor's computer only has to play it. See README.md in this folder.
import * as THREE from 'three';
import { makeSentinel } from '../../src/models.js';

let seed = 20261;                        // the same stones and lights on every run
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const T0 = 26;                          // the moment the film opens on
export const SECONDS = 25;               // one lap of the property, then it starts again without a seam
let PX = 1, dot = null;                  // picture pixels per drawing unit; a soft round point
const DOT = () => { if (dot) return dot; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.75)'); r.addColorStop(.6, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); dot = new THREE.CanvasTexture(c); return dot; };
const LOT = { x: 17, z: 14 };            // perimeter wall half-extents (m)
const PATH = { x: 15.2, z: 12.2, r: 3.2, h: 7.5, speed: 4.2 };

// Surfaces: a little uneven colour and relief, worked out in the scene's own metres.
const NOISE = `
  float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  float fb(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p=p*2.03+17.1; a*=.5; } return s; }`;
function rough(m, { k = 1, amt = .22, bump = .02, tint = null } = {}) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wp0 = vec4(transformed,1.); vec3 wn0 = objectNormal;
        #ifdef USE_INSTANCING
          wp0 = instanceMatrix * wp0; wn0 = mat3(instanceMatrix) * wn0;
        #endif
        vWp = (modelMatrix * wp0).xyz; vWn = normalize(mat3(modelMatrix) * wn0);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;' + NOISE + `
      vec2 side(vec3 p, vec3 n){ n = abs(n); return n.y > n.x && n.y > n.z ? p.xz : n.x > n.z ? p.zy : p.xy; }
      float relief(){ vec2 q = side(vWp, vWn) * ${k.toFixed(2)}; return fb(q*3.) * .7 + fb(q*13.) * .3; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec2 q = side(vWp, vWn) * ${k.toFixed(2)}; float a = fb(q*.55), b = fb(q*7.);
          diffuseColor.rgb *= 1. + (a-.5)*${(amt * 1.6).toFixed(3)} + (b-.5)*${amt.toFixed(3)};
          ${tint ? `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${tint.join()}), smoothstep(.45,.75,fb(q*.21+4.))*.55);` : ''} }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float hh = relief(); vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float hx = dFdx(hh), hy = dFdy(hh);
          float fade = clamp(1.4 - length(fwidth(vWp)) * 9., 0., 1.); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1);
          vec3 gr = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - ${bump.toFixed(3)} * fade * gr * 2.); }`);
  };
  m.customProgramCacheKey = () => ['r', k, amt, bump, tint].join();
  return m;
}
// Leaves: thousands of small ones, light to dark, in loose clumps
const leafGeo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, .42, 0, .08, 0, 1, 0, -.42, 0, .08], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, .3, 1, .3, .3, .9, 0, .3, 1, -.3, .3, .9], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
function leaves(clumps, per, size, colors, shadow = true) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, side: THREE.DoubleSide }), n = clumps.length * per, inst = new THREE.InstancedMesh(leafGeo(), m, n), o = new THREE.Object3D(), c = new THREE.Color(), d = new THREE.Vector3(); let q = 0;
  for (const [x, y, z, r, sy = .8] of clumps) for (let i = 0; i < per; i++) {
    d.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(r * Math.pow(rnd(), .42)); o.position.set(x + d.x, y + d.y * sy, z + d.z); o.rotation.set(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3); o.scale.setScalar(size * (.6 + rnd() * .9)); o.updateMatrix(); inst.setMatrixAt(q, o.matrix);
    c.set(colors[Math.floor(rnd() * colors.length)]).multiplyScalar(.62 + .5 * (d.y / r * .5 + .5) + rnd() * .16); inst.setColorAt(q++, c); }
  inst.castShadow = shadow; inst.receiveShadow = true; inst.frustumCulled = false; return inst;
}

function roundedRectPath({ x, z, r }) {
  const p = new THREE.Path();
  p.moveTo(-x + r, z);
  p.lineTo(x - r, z); p.quadraticCurveTo(x, z, x, z - r);
  p.lineTo(x, -z + r); p.quadraticCurveTo(x, -z, x - r, -z);
  p.lineTo(-x + r, -z); p.quadraticCurveTo(-x, -z, -x, -z + r);
  p.lineTo(-x, z - r); p.quadraticCurveTo(-x, z, -x + r, z);
  return p;
}

function ribbonFromPath(path, width, y, samples = 400) {
  const pts = path.getSpacedPoints(samples);
  const pos = [], uv = [], idx = [];
  let len = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], prev = pts[(i - 1 + pts.length) % pts.length];
    const tx = b.x - prev.x, tz = b.y - prev.y;
    const tl = Math.hypot(tx, tz) || 1;
    const nx = -tz / tl, nz = tx / tl;
    if (i > 0) len += Math.hypot(a.x - pts[i - 1].x, a.y - pts[i - 1].y);
    pos.push(a.x + nx * width / 2, y, a.y + nz * width / 2, a.x - nx * width / 2, y, a.y - nz * width / 2);
    uv.push(len, 0, len, 1);
    if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return { geo, length: len };
}

function skyDome() {
  const geo = new THREE.SphereGeometry(900, 48, 24);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {},
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP;
      void main(){
        float h = vP.y;
        vec3 horizon = vec3(0.98,0.52,0.27);
        vec3 rose = vec3(0.52,0.25,0.42);
        vec3 dusk = vec3(0.13,0.15,0.34);
        vec3 night = vec3(0.035,0.05,0.12);
        vec3 c = mix(horizon, rose, smoothstep(-0.02, 0.07, h));
        c = mix(c, dusk, smoothstep(0.06, 0.26, h));
        c = mix(c, night, smoothstep(0.24, 0.75, h));
        // warmer where the sun went down
        float az = atan(vP.z, vP.x);
        float glow = pow(max(0., cos(az - 2.4)), 6.) * (1. - smoothstep(0., 0.2, h));
        c += vec3(0.35,0.16,0.04) * glow;
        c = mix(vec3(0.16,0.12,0.16), c, smoothstep(-0.12, 0.0, h));
        c = pow(max(c, 0.), vec3(2.2)) * .62;                    // the colours above are as seen on screen; light is added up in linear values
        gl_FragColor = vec4(c,1.);
      }`,
  });
  return new THREE.Mesh(geo, m);
}

function stars(n = 900) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = rnd() * Math.PI * 2, v = 0.18 + rnd() * 0.82;
    const r = 850;
    pos[i * 3] = Math.cos(u) * Math.sqrt(1 - v * v) * r;
    pos[i * 3 + 1] = v * r;
    pos[i * 3 + 2] = Math.sin(u) * Math.sqrt(1 - v * v) * r;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 2.2 * PX, map: DOT(), sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
}

function cityLights(n = 5200) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const warm = new THREE.Color(0xffc887), white = new THREE.Color(0xdfe8ff), amber = new THREE.Color(0xff9c4a);
  for (let i = 0; i < n; i++) {
    // grid-aligned like Phoenix streets
    const grid = rnd() < 0.7;
    let x = (rnd() - 0.5) * 900, z = (rnd() - 0.5) * 900;
    if (grid) { if (rnd() < 0.5) x = Math.round(x / 40) * 40 + (rnd() - 0.5) * 2; else z = Math.round(z / 40) * 40 + (rnd() - 0.5) * 2; }
    if (Math.hypot(x, z) < 170) { i--; continue; }
    pos[i * 3] = x; pos[i * 3 + 1] = 0.3; pos[i * 3 + 2] = z;
    const c = rnd() < 0.55 ? warm : rnd() < 0.5 ? white : amber;
    col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 4.4 * PX, map: DOT(), sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
}

function mountains() {
  // continuous ridgeline around the valley, like the ranges ringing Phoenix
  const N = 720, R = 560;
  const pos = [], idx = [];
  const n = (a) => Math.sin(a * 3.1) * 0.5 + Math.sin(a * 7.3 + 1.7) * 0.28 + Math.sin(a * 17.9 + 0.4) * 0.12 + Math.sin(a * 41.3 + 2.2) * 0.05;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    let h = 6 + Math.max(0, n(a) + 0.35) * 24;
    if (Math.cos(a - 2.4) > 0.7) h *= 0.55;              // lower where the sun set
    const r = R + Math.sin(a * 5.0) * 40;
    pos.push(Math.cos(a) * r, -2, Math.sin(a) * r, Math.cos(a) * r, h, Math.sin(a) * r);
    if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const m = new THREE.MeshBasicMaterial({ color: 0x3a2a48, side: THREE.DoubleSide, fog: false });
  const far = new THREE.Mesh(g, m);
  const near = far.clone();
  near.material = new THREE.MeshBasicMaterial({ color: 0x271d33, side: THREE.DoubleSide, fog: false });
  near.scale.set(0.86, 0.42, 0.86); near.rotation.y = 4.3;
  const grp = new THREE.Group(); grp.add(far, near);
  return grp;
}

function scrub(n = 900) {
  const at = [], grp = new THREE.Group();
  for (let i = 0; i < n; i++) {
    let x, z;
    do { x = (rnd() - 0.5) * 360; z = (rnd() - 0.5) * 360; }
    while ((Math.abs(x) < LOT.x + 2 && Math.abs(z) < LOT.z + 2) || Math.abs(z - (LOT.z + 9)) < 7);
    const r = .45 + rnd() * .95; at.push([x, r * .42, z, r, .55]);
  }
  const near = at.filter((q) => Math.hypot(q[0], q[2]) < 110), far = at.filter((q) => Math.hypot(q[0], q[2]) >= 110);
  grp.add(leaves(near, 190, .13, [0x59663d, 0x6b7448, 0x48552f, 0x7c7a52], false), leaves(far, 46, .3, [0x59663d, 0x6b7448, 0x48552f], false));
  const m = rough(new THREE.MeshStandardMaterial({ color: 0x6d5c4b, roughness: 1 }), { k: 2, amt: .5, bump: .05 }), st = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.34, 2), m, 700), o = new THREE.Object3D();   // stones
  { const p = st.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + .22 * Math.sin(a * 9 + b * 7) * Math.cos(c * 8 - a * 3); p.setXYZ(i, a * k, b * k * .62, c * k); } st.geometry.computeVertexNormals(); }
  for (let i = 0; i < 700; i++) { let x, z; do { x = (rnd() - .5) * 190; z = (rnd() - .5) * 190; } while ((Math.abs(x) < LOT.x + 1 && Math.abs(z) < LOT.z + 1) || Math.abs(z - (LOT.z + 9)) < 6.6); o.position.set(x, .04, z); o.scale.setScalar(.25 + rnd() * rnd() * 1.7); o.rotation.set(rnd(), rnd() * 6, rnd()); o.updateMatrix(); st.setMatrixAt(i, o.matrix); }
  st.receiveShadow = true; grp.add(st); return grp;
}

function buildHome(scene) {
  const S = (c, r = 0.85, extra = {}, sf = {}) => rough(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, ...extra }), { k: 1.2, amt: .10, bump: .012, ...sf });
  const stucco = S(0xcdbda3), stucco2 = S(0xd9ccb6), slab = S(0x2b2a2a, 0.7), stone = S(0x7d6f5f, 0.95, {}, { k: 2.2, amt: .4, bump: .05 }), wall = S(0x8c7c68, 0.95, {}, { amt: .2, bump: .02 });
  const glassWarm = new THREE.MeshStandardMaterial({ color: 0x2a1a0e, emissive: 0xffb36b, emissiveIntensity: 1.25, roughness: 0.2 });
  // the two front rooms, seen through the glass: walls, floor, lamps, curtains and furniture, a few metres deep, so they shift as the camera moves
  const room = (w, h, x, y, z, up_) => {
    const g = new THREE.Group(), d = 5.2, B = (c, e = 0) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1 + e) }), q = (W, H, m, X, Y, Z, rx = 0, ry = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(W, H), m); o.position.set(X, Y, Z); o.rotation.set(rx, ry, 0); g.add(o); return o; }, b = (W, H, D, m, X, Y, Z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), m); o.position.set(X, Y, Z); g.add(o); return o; };
    const wallT = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const k = c.getContext('2d'); const l = k.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, '#e9ae6c'); l.addColorStop(.35, '#d29351'); l.addColorStop(1, '#7c4c23'); k.fillStyle = l; k.fillRect(0, 0, 1024, 256);
      for (const X of up_ ? [240, 700] : [150, 520, 880]) { const r = k.createRadialGradient(X, 40, 4, X, 60, 190); r.addColorStop(0, 'rgba(255,232,186,.95)'); r.addColorStop(.35, 'rgba(255,205,140,.45)'); r.addColorStop(1, 'rgba(255,190,120,0)'); k.fillStyle = r; k.fillRect(0, 0, 1024, 256); }
      for (const [X, W, H, C] of up_ ? [[420, 130, 74, '#3f3a37']] : [[300, 170, 92, '#37424a'], [655, 96, 96, '#54382a']]) { k.fillStyle = '#2a1a10'; k.fillRect(X - 5, 66, W + 10, H + 10); k.fillStyle = C; k.fillRect(X, 71, W, H); k.fillStyle = 'rgba(255,214,160,.28)'; k.fillRect(X, 71, W, H * .45); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    q(w, h, new THREE.MeshBasicMaterial({ map: wallT }), 0, 0, -d); q(d, h, B(0xa8703a), -w / 2, 0, -d / 2, 0, Math.PI / 2); q(d, h, B(0xa8703a), w / 2, 0, -d / 2, 0, -Math.PI / 2); q(w, d, B(0x4c2f18), 0, -h / 2, -d / 2, -Math.PI / 2); q(w, d, B(0xcf9a5f), 0, h / 2, -d / 2, Math.PI / 2);
    const dark = B(0x23160d), mid = B(0x5b3a22), soft_ = B(0x8a6744), cream = B(0xd8b184), lampM = B(0xffe9c4, 1.6);
    if (!up_) { // living room: sofa, low table, dining table with chairs and three pendants, a plant
      b(2.9, .42, .95, soft_, -2.9, -h / 2 + .34, -2.9); b(2.9, .55, .22, soft_, -2.9, -h / 2 + .72, -3.3); b(.22, .55, .95, soft_, -4.3, -h / 2 + .5, -2.9); b(.22, .55, .95, soft_, -1.5, -h / 2 + .5, -2.9); b(.6, .32, .14, cream, -3.7, -h / 2 + .78, -3.05); b(.6, .32, .14, mid, -2.2, -h / 2 + .78, -3.05); b(1.5, .07, .7, dark, -2.9, -h / 2 + .42, -1.5); b(.06, .38, .5, dark, -3.5, -h / 2 + .2, -1.5); b(.06, .38, .5, dark, -2.3, -h / 2 + .2, -1.5);
      b(2.6, .07, 1, mid, 1.9, -h / 2 + .78, -2.3); b(.08, .74, .8, dark, .85, -h / 2 + .38, -2.3); b(.08, .74, .8, dark, 2.95, -h / 2 + .38, -2.3); for (const X of [1.1, 1.9, 2.7]) { b(.42, .05, .42, dark, X, -h / 2 + .46, -1.55); b(.42, .5, .04, dark, X, -h / 2 + .75, -1.35); b(.04, .46, .04, dark, X - .18, -h / 2 + .23, -1.5); b(.04, .46, .04, dark, X + .18, -h / 2 + .23, -1.5); b(.02, .62, .02, dark, X, h / 2 - .3, -2.3); const L = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 14), lampM); L.position.set(X, h / 2 - .72, -2.3); g.add(L); }
      b(.34, .4, .34, dark, 4.5, -h / 2 + .2, -1.3); const lf = leaves([[4.5, -h / 2 + 1.05, -1.3, .52, 1.15]], 260, .12, [0x3c4a22, 0x546230, 0x2f3a1a], false); lf.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: 0xb8a070 }); g.add(lf);
      b(.05, 1.5, .05, dark, -4.75, -h / 2 + .75, -3.6); const S1 = new THREE.Mesh(new THREE.CylinderGeometry(.18, .28, .34, 24), lampM); S1.position.set(-4.75, -h / 2 + 1.6, -3.6); g.add(S1); }
    else { b(2.1, .5, 1.6, cream, -.6, -h / 2 + .32, -3.4); b(2.3, .9, .12, mid, -.6, -h / 2 + .55, -4.5); b(.5, .5, .4, dark, 1.1, -h / 2 + .25, -4.3); const S2 = new THREE.Mesh(new THREE.CylinderGeometry(.14, .2, .28, 20), lampM); S2.position.set(1.1, -h / 2 + .72, -4.3); g.add(S2); b(.9, 1.7, .1, mid, 2.5, -h / 2 + .85, -4.9); }
    // curtains at the ends
    const cu = (X, W) => { const c = document.createElement('canvas'); c.width = 128; c.height = 8; const k = c.getContext('2d'); for (let i = 0; i < 128; i++) { const v = .62 + .3 * Math.sin(i * .62) + .08 * Math.sin(i * 1.9); k.fillStyle = `rgb(${236 * v | 0},${182 * v | 0},${120 * v | 0})`; k.fillRect(i, 0, 1, 8); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; q(W, h - .06, new THREE.MeshBasicMaterial({ map: t }), X, 0, -.28); }; cu(-w / 2 + (up_ ? .5 : .62), up_ ? .9 : 1.15); if (up_) cu(w / 2 - .5, .9);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: .06, metalness: .9, transparent: true, opacity: .16 })); g.add(gl);
    g.position.set(x, y, z); scene.add(g); return g;
  };
  const glassDim = new THREE.MeshStandardMaterial({ color: 0x0e1420, emissive: 0xffb36b, emissiveIntensity: 0.32, roughness: 0.15, metalness: 0.6 });
  const box = (w, h, d, m, x, y, z, shadow = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z); mesh.castShadow = shadow; mesh.receiveShadow = true; scene.add(mesh); return mesh;
  };
  const plane = (w, h, m, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    mesh.position.set(x, y, z); mesh.rotation.y = ry; scene.add(mesh); return mesh;
  };

  // ground + lot
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), S(0x3a3028, 1, {}, { k: .9, amt: .55, bump: .09, tint: [.075, .052, .038] }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(LOT.x * 2, LOT.z * 2), S(0x4a3f33, 1, {}, { k: 1.6, amt: .4, bump: .05 }));
  lot.rotation.x = -Math.PI / 2; lot.position.y = 0.02; lot.receiveShadow = true; scene.add(lot);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), S(0x3c4a2e, 1, {}, { k: 5, amt: .6, bump: .06 }));
  lawn.rotation.x = -Math.PI / 2; lawn.position.set(-4, 0.03, -9.4); lawn.receiveShadow = true; scene.add(lawn);

  // street in front
  const street = new THREE.Mesh(new THREE.PlaneGeometry(400, 12), S(0x1d1c1e, 0.9, {}, { k: 3, amt: .3, bump: .03 }));
  street.rotation.x = -Math.PI / 2; street.position.set(0, 0.025, LOT.z + 9); street.receiveShadow = true; scene.add(street);

  for (let x = -150; x < 150; x += 7) { const l = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .13), S(0x9a8545, .9, {}, { k: 3, amt: .5 })); l.rotation.x = -Math.PI / 2; l.position.set(x, .032, LOT.z + 9); l.receiveShadow = true; scene.add(l); }
  for (const z of [LOT.z + 2.9, LOT.z + 15.1]) { const k = new THREE.Mesh(new THREE.BoxGeometry(400, .14, .22), S(0x77706a, .95)); k.position.set(0, .06, z); k.receiveShadow = true; scene.add(k); }

  // plinth + volumes
  box(21, 0.4, 13, stone, 0, 0.2, 0.3);
  // front walls with openings for the two rooms
  const front = (W, H, x, y, z, D, m, ow, oh, ox, oy) => { const t = 5.4, zf = z + D / 2; box(W, H, D - t, m, x, y, z - t / 2); const L = ox - ow / 2 - (x - W / 2), Rr = x + W / 2 - (ox + ow / 2), T = y + H / 2 - (oy + oh / 2), Bb = oy - oh / 2 - (y - H / 2); if (L > .01) box(L, H, t, m, x - W / 2 + L / 2, y, zf - t / 2); if (Rr > .01) box(Rr, H, t, m, x + W / 2 - Rr / 2, y, zf - t / 2); if (T > .01) box(ow, T, t, m, ox, y + H / 2 - T / 2, zf - t / 2); if (Bb > .01) box(ow, Bb, t, m, ox, y - H / 2 + Bb / 2, zf - t / 2); };
  front(16, 3.2, 0, 2.0, 0, 9, stucco, 10.5, 2.55, -1.6, 1.85);
  front(9.5, 3.0, -2.6, 5.1, -0.6, 7.2, stucco2, 6.6, 2.1, -2.9, 5.05);
  box(18.6, 0.36, 10.8, slab, 0.2, 3.78, 0.5);            // ground-floor roof, deep overhang
  box(11.4, 0.34, 8.6, slab, -2.4, 6.77, -0.3);           // upper roof
  box(1.7, 7.6, 1.7, stone, 5.2, 3.8, -3.4);              // stone core
  box(0.7, 3.4, 6.5, stone, 8.4, 2.1, 0.9);               // fin wall
  box(6.4, 3.1, 7, stucco, 12.0, 1.95, -0.6);             // garage
  box(7.2, 0.32, 7.8, slab, 12.0, 3.66, -0.4);
  plane(5.2, 2.5, S(0x6a6058, 0.7), 12.0, 1.65, 2.91); for (let i = 1; i < 5; i++) box(5.2, .035, .03, S(0x2a2521, .8), 12.0, .4 + i * .5, 2.93, false); box(5.5, .12, .16, slab, 12.0, 2.96, 2.96, false);

  // glazing
  room(10.5, 2.55, -1.6, 1.85, 4.53, false);
  room(6.6, 2.1, -2.9, 5.05, 3.03, true);
  plane(10.5, 2.55, glassDim, -1.6, 1.85, -4.52, Math.PI);
  plane(7.5, 2.1, glassWarm, -2.6, 5.05, -4.22, Math.PI);
  plane(5.0, 2.5, glassDim, -8.02, 1.85, 0, -Math.PI / 2);
  plane(0.6, 2.6, new THREE.MeshStandardMaterial({ color: 0x2a1a0e, emissive: 0xffa95c, emissiveIntensity: 0.55, roughness: 0.3 }), 4.0, 1.85, 4.52);
  const mull = S(0x1c1b1a, 0.6, { metalness: 0.5 });
  for (let x = -6.85; x <= 3.65; x += 2.1) box(0.08, 2.55, 0.08, mull, x, 1.85, 4.56, false);
  for (let x = -6.2; x <= 0.4; x += 2.2) box(0.07, 2.1, 0.07, mull, x, 5.05, 3.06, false);
  // window light spilling out
  [[-1.6, 1.6, 6.2], [-2.6, 4.6, -5.6]].forEach(([x, y, z]) => {
    const l = new THREE.PointLight(0xffa860, 60, 18, 2); l.position.set(x, y, z); scene.add(l);
  });

  // pool (rear)
  box(10.6, 0.12, 4.8, stone, -3.5, 0.08, -9.6, false);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 3.8), new THREE.MeshStandardMaterial({ color: 0x063a46, emissive: 0x19c2d6, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.3 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(-3.5, 0.15, -9.6); scene.add(pool);
  const poolLight = new THREE.PointLight(0x37d4e6, 25, 10, 2); poolLight.position.set(-3.5, 1.2, -9.6); scene.add(poolLight);

  // driveway + path lights
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(6, LOT.z - 3), S(0x5b554e, 0.9, {}, { k: 2, amt: .16, bump: .015 }));
  drive.rotation.x = -Math.PI / 2; drive.position.set(12, 0.04, (LOT.z + 3) / 2 + 0.2); drive.receiveShadow = true; scene.add(drive);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffc27a, emissiveIntensity: 3 });
  for (let z = 5; z <= 13; z += 2.6) [8.6, 15.4].forEach((x) => box(0.18, 0.5, 0.18, lampMat, x, 0.25, z, false));

  // perimeter wall with a gap for the drive
  const wh = 1.0, wt = 0.35;
  box(LOT.x * 2, wh, wt, wall, 0, wh / 2, -LOT.z);
  box(wt, wh, LOT.z * 2, wall, -LOT.x, wh / 2, 0);
  box(wt, wh, LOT.z * 2, wall, LOT.x, wh / 2, 0);
  box(LOT.x + 8.5, wh, wt, wall, -LOT.x + (LOT.x + 8.5) / 2, wh / 2, LOT.z);
  box(1.2, wh, wt, wall, LOT.x - 0.6, wh / 2, LOT.z);

  // desert planting
  const cactus = S(0x3e5a3c, 0.9), tree = S(0x6c7a3e, 1), trunk = S(0x5a4632, 1);
  const rib = (r, h, seg = 60) => { const n = 13, pts = []; for (let i = 0; i <= 26; i++) { const t = i / 26, y = t * h; const e = Math.min(1, (h - y) / r * .9), R0 = r * (.86 + .14 * Math.sin(Math.min(1, t * 1.6) * 1.57)) * Math.sqrt(Math.max(0, 1 - Math.pow(1 - e, 2))); pts.push(new THREE.Vector2(Math.max(.001, R0), y)); } const g = new THREE.LatheGeometry(pts, seg * 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + .09 * (Math.abs(Math.cos(a * n / 2)) * 2 - 1); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g; };
  const saguaro = (x, z, h) => {
    const g = new THREE.Group(), cm = (o) => { o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    cm(new THREE.Mesh(rib(.33, h + .5), cactus));
    [[.62, h * .5, 1.45], [-.6, h * .36, 1.75]].forEach(([ox, oy, H]) => { const s_ = Math.sign(ox), c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s_ * .2, oy, 0), new THREE.Vector3(ox, oy - .03, 0), new THREE.Vector3(ox, oy + .5, 0)); cm(new THREE.Mesh(new THREE.TubeGeometry(c, 18, .19, 20), cactus)); const a = cm(new THREE.Mesh(rib(.215, H), cactus)); a.position.set(ox, oy + .42, 0); });
    g.position.set(x, 0, z); g.rotation.y = rnd() * 3; scene.add(g);
  };
  const paloVerde = (x, z, s) => {
    const g = new THREE.Group(), cl = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rnd() * .5, r = (.55 + rnd() * .85) * s, y = (2.25 + rnd() * 1.25) * s, e = new THREE.Vector3(Math.cos(a) * r * 1.35, y, Math.sin(a) * r * 1.35); cl.push([e.x, e.y + .1, e.z, (.72 + rnd() * .42) * s, .72]);
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .1, 0), new THREE.Vector3(Math.cos(a) * .14, (.8 + rnd() * .4) * s, Math.sin(a) * .14), new THREE.Vector3(e.x * .55, e.y * .72, e.z * .55), e]), t = new THREE.Mesh(new THREE.TubeGeometry(c, 20, .055 * s, 8), trunk); t.castShadow = true; g.add(t); }
    g.add(leaves(cl, 620, .085, [0x6f7f3c, 0x86924a, 0x5a6c30, 0x98a052])); g.position.set(x, 0, z); scene.add(g);
  };
  saguaro(-12.5, 8.5, 3.4); saguaro(-14, -4, 4.2); saguaro(4.5, 9.8, 2.6); saguaro(14.5, -10.5, 3.8);
  paloVerde(-9, 10.5, 1.1); paloVerde(9.5, -9.5, 1.2); paloVerde(-13.5, -11, 1.0); paloVerde(1, 11.2, 0.8);
  // uplights at the planting
  const up = new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffd08a, emissiveIntensity: 4 });
  [[-12.5, 8.5], [-9, 10.5], [4.5, 9.8], [1, 11.2]].forEach(([x, z]) => box(0.22, 0.12, 0.22, up, x + 0.6, 0.08, z + 0.6, false));

  // neighbors
  const nWin = new THREE.MeshStandardMaterial({ color: 0x1a120a, emissive: 0xffa95c, emissiveIntensity: 0.75 }), nDim = new THREE.MeshStandardMaterial({ color: 0x1a120a, emissive: 0xff9d52, emissiveIntensity: 0.28 });
  const nMat = [S(0x8f8270), S(0x9c8f7c), S(0x7f7465)];
  const spots = [0, 0.8, 1.55, 2.3, 3.1, 3.9, 4.7, 5.5].map((a, i) => [Math.round(Math.cos(a) * (96 + (i % 3) * 14)), Math.round(Math.sin(a) * (96 + (i % 3) * 14))]);
  spots.forEach(([x, z], i) => {
    const w = 13 + (i % 3) * 3, d = 9 + (i % 2) * 3;
    box(w, 3.4, d, nMat[i % 3], x, 1.7, z);
    box(w + 1.6, 0.3, d + 1.6, slab, x, 3.55, z);
    if (i % 2) { box(w * 0.55, 2.8, d * 0.7, nMat[(i + 1) % 3], x - w * 0.15, 4.9, z); box(w * 0.55 + 1, 0.28, d * 0.7 + 1, slab, x - w * 0.15, 6.4, z); }
[-.28, .02, .3].forEach((q, k) => { if ((i + k) % 4 !== 3) plane(w * (k === 1 ? .22 : .14), 1.5, k === 2 ? nDim : nWin, x + w * q, 1.6, z + d / 2 + .02); }); if (i % 2) plane(w * .2, 1.3, nDim, x - w * .15, 4.9, z + d * .35 + .02);
  });
  // street lights
  for (let x = -90; x <= 90; x += 30) {
    if (Math.abs(x) < 25) continue;
    box(0.15, 5, 0.15, slab, x, 2.5, LOT.z + 3.4);
    box(0.5, 0.12, 0.3, lampMat, x, 5, LOT.z + 3.6, false);
  }
}


export function build(W, H, { samples = 4, phone = false, bloom = .07, passes = 6 } = {}) {
  const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  R.setPixelRatio(1); R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.autoClear = true; PX = Math.max(.55, (phone ? W / 720 : W / 2560));
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x2a2036, 90, 620);
  scene.add(skyDome(), stars(), cityLights(), mountains(), scrub());
  const hemi = new THREE.HemisphereLight(0x7d8cc8, 0x4a3626, 1.55); scene.add(hemi);
  const lit = (c, i, x, y, z, map, b = 30) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); l.castShadow = true; l.shadow.mapSize.set(map, map); Object.assign(l.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 5, far: 190 }); l.shadow.bias = -.0005; l.shadow.normalBias = .03; scene.add(l); return l; };
  // one moon and one patch of sky for every pass: together they add up to soft shadows and to the soft shade under roofs and trees. Nothing they shine on moves, so each shadow is drawn once.
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const suns = Array.from({ length: passes }, (_, i) => { const r2 = halton(i + 1, 3), r3 = halton(i + 1, 5), r4 = halton(i + 1, 7), y = Math.sqrt(.12 + .88 * r4), rr = Math.sqrt(1 - y * y), an = 6.2832 * ((i + r3 * .6) / passes + .13);
    return [lit(0xb8c4ff, 2.0, -40 + (r3 - .5) * 5, 60 + (r4 - .5) * 3, 30 + (r2 - .5) * 5, 3072), lit(0x8d97cf, 1.15, Math.cos(an) * rr * 80, y * 80, Math.sin(an) * rr * 80, 2048)]; });
  const dusk = new THREE.DirectionalLight(0xff9a5a, 1.7); dusk.position.set(-80, 10, -60); scene.add(dusk);
  buildHome(scene);

  // the property line: a flowing dashed light and a soft glow
  const fence = roundedRectPath({ x: LOT.x - .9, z: LOT.z - .9, r: 2.4 }), { geo: lineGeo } = ribbonFromPath(fence, .22, .07), { geo: glowGeo } = ribbonFromPath(fence, 2.0, .06), uT = { value: 0 };
  const vs = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', ad = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
  scene.add(new THREE.Mesh(glowGeo, new THREE.ShaderMaterial({ ...ad, vertexShader: vs, fragmentShader: 'varying vec2 vUv; void main(){ float a = max(0., 1.0 - abs(vUv.y-0.5)*2.0); gl_FragColor = vec4(vec3(0.05,0.56,0.47), pow(a,2.2)*0.30); }' })),
    new THREE.Mesh(lineGeo, new THREE.ShaderMaterial({ ...ad, uniforms: { uT }, vertexShader: vs, fragmentShader: 'uniform float uT; varying vec2 vUv; void main(){ float x = fract(vUv.x*0.42 - uT*0.6), d = smoothstep(.42,.48,x)*(1.-smoothstep(.97,1.,x)); vec3 c = vec3(0.05,0.56,0.47); gl_FragColor = vec4(c*1.25, 0.16 + 0.84*d); }' })));

  // Sentinel, its light and the beam in the air
  const flight = roundedRectPath(PATH), N = 1500, pts = flight.getSpacedPoints(N), len = flight.getLength(), drone = makeSentinel({ detail: true }); drone.scale.setScalar(2.1); drone.traverse((o) => { o.castShadow = false; }); scene.add(drone);
  const glint = new THREE.PointLight(0xb9c6ff, 46, 9, 2); scene.add(glint);      // the last light of the sky on the aircraft itself
  const spot = new THREE.SpotLight(0xfff1d8, 2600, 40, .42, .6, 1.6); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -.0006; spot.shadow.normalBias = .02; Object.assign(spot.shadow.camera, { near: 1, far: 40 }); scene.add(spot, spot.target);
  const coneGeo = new THREE.ConeGeometry(1, 1, 96, 1, true); coneGeo.translate(0, -.5, 0);
  const cone = new THREE.Mesh(coneGeo, new THREE.ShaderMaterial({ ...ad, vertexShader: 'varying float vY; varying vec3 vN, vV; void main(){ vY = position.y; vec4 p = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-p.xyz); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying float vY; varying vec3 vN, vV; void main(){ float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.7); float a = pow(smoothstep(-1.0, 0.0, vY), 1.5) * 0.15 * e; gl_FragColor = vec4(vec3(1.0,0.95,0.85), a); }' })); scene.add(cone);

  const cam = new THREE.PerspectiveCamera(phone ? 42 : 30, W / H, .5, 2000), look = new THREE.Vector3(0, 3.2, 0), a = new THREE.Vector2(), b = new THREE.Vector2(), tg = new THREE.Vector3(), v = new THREE.Vector3(), dn = new THREE.Vector3(0, -1, 0);
  const at = (o, s) => { const q = ((s % 1) + 1) % 1 * N, i = Math.floor(q), f = q - i; return o.copy(pts[i]).lerp(pts[Math.min(N, i + 1)], f); };
  const s0 = (T0 * PATH.speed % len) / len, TAU = Math.PI * 2;
  /* u: 0 to 1, one lap. Everything that moves comes round exactly once more by the end, so the film starts again without a seam. */
  function pose(u, jx = 0, jy = 0) {
    const ang = .75 + T0 * .028 + .105 * Math.sin(TAU * u), D = phone ? 60 : 64; cam.position.set(Math.cos(ang) * D, phone ? 19 : 15 + .5 * Math.sin(TAU * u + 1.2) - .47, Math.sin(ang) * D); cam.lookAt(look);
    if (phone) cam.setViewOffset(W, H, jx, H * .04 + jy, W, H); else cam.setViewOffset(W, H, -W * .235 + jx, H * .03 + jy, W, H); cam.updateProjectionMatrix();
    uT.value = T0 + u * SECONDS; const s = s0 + u; at(a, s); at(b, s + .006); const bob = Math.sin(1.7 * T0 + TAU * 7 * u) * .15;
    drone.position.set(a.x, PATH.h + bob, a.y); const fx = b.x - a.x, fz = b.y - a.y, fl = Math.hypot(fx, fz) || 1; at(v, 0); at(a, s - .012); at(b, s + .018); drone.rotation.set(0, Math.atan2(-(b.y - a.y), b.x - a.x), -.08); drone.userData.tick(T0 + u * SECONDS); drone.userData.strobe.visible = (u * 20 % 1) < .075; at(a, s);
    glint.position.set(drone.position.x + 1.2, drone.position.y + 3.4, drone.position.z + 3.2);
    const ox = -fz / fl, oz = fx / fl, sw = Math.sin(.9 * T0 + TAU * 4 * u) * 2.2; tg.set(a.x + fx / fl * 5 + ox * (2.2 + sw), .1, a.y + fz / fl * 5 + oz * (2.2 + sw));
    spot.position.set(drone.position.x, drone.position.y - .5, drone.position.z); spot.target.position.copy(tg); v.copy(tg).sub(spot.position); const L = v.length(); cone.position.copy(spot.position); cone.scale.set(Math.tan(.36) * L, L, Math.tan(.36) * L); cone.quaternion.setFromUnitVectors(dn, v.normalize());
  }

  // several passes per picture: edges, soft shadows, shade and motion all come from their average
  const kind = { type: THREE.FloatType, depthBuffer: false }, one = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples }), sum = new THREE.WebGLRenderTarget(W, H, kind), lv = [2, 4, 8, 16, 32].map((k) => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.ceil(W / k), Math.ceil(H / k), { type: THREE.HalfFloatType, depthBuffer: false })));
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad); const QV = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const mk = (f, u, x = {}) => new THREE.ShaderMaterial({ vertexShader: QV, fragmentShader: 'varying vec2 v;' + f, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...x });
  const add = mk('uniform sampler2D t; uniform float k; void main(){ gl_FragColor = vec4(min(texture2D(t,v).rgb, vec3(24.))*k, 1.); }', { t: { value: one.texture }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const cut = mk('uniform sampler2D t; void main(){ vec3 c = texture2D(t,v).rgb; float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(c*smoothstep(.75,2.2,l),1.); }', { t: { value: sum.texture } });
  const blur = mk('uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t,v).rgb*.227; c += (texture2D(t,v+d*1.3846).rgb+texture2D(t,v-d*1.3846).rgb)*.3162; c += (texture2D(t,v+d*3.2308).rgb+texture2D(t,v-d*3.2308).rgb)*.0703; gl_FragColor = vec4(c,1.); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
  const copy = mk('uniform sampler2D t; void main(){ gl_FragColor = texture2D(t,v); }', { t: { value: null } });
  const out = mk(`uniform sampler2D t,b0,b1,b2,b3,b4; uniform float bl, sd;
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    vec3 rrt(vec3 x){ vec3 a = x*(x+.0245786)-.000090537, b = x*(.983729*x+.4329510)+.238081; return a/b; }
    vec3 aces(vec3 c){ const mat3 A = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), B = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c *= 1.05/.6; return clamp(B*rrt(A*c),0.,1.); }
    void main(){ vec3 c = texture2D(t,v).rgb + bl*(texture2D(b0,v).rgb+texture2D(b1,v).rgb+texture2D(b2,v).rgb+texture2D(b3,v).rgb*1.2+texture2D(b4,v).rgb*1.3)*.2*5.;
      c = aces(c); c = mix(c*12.92, 1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055, step(vec3(.0031308),c));
      float g = h(gl_FragCoord.xy+sd*61.7)+h(gl_FragCoord.xy*1.13+sd*17.3+9.)-1.; gl_FragColor = vec4(c+g*(1.6/255.),1.); }`,
    { t: { value: sum.texture }, bl: { value: bloom }, sd: { value: 0 }, ...Object.fromEntries(lv.map((p, i) => ['b' + i, { value: p[0].texture }])) });
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };
  R.toneMapping = THREE.NoToneMapping;
  function frame(u, n = passes, k = 0, shutter = .5 / 30 / SECONDS) {
    R.setRenderTarget(sum); R.setClearColor(0, 0); R.clear(); add.uniforms.k.value = 1 / n;
    for (let i = 0; i < n; i++) { pose(u + (i / n - .5) * shutter, halton(i + 1, 2) - .5, halton(i + 1, 3) - .5); suns.forEach((p, q) => p.forEach((l) => { l.visible = q === i % passes; if (l.shadow.map) l.shadow.autoUpdate = false; }));
      R.autoClear = true; R.setRenderTarget(one); R.render(scene, cam); R.autoClear = false; pass(add, sum); }
    lv.forEach((p, i) => { if (i) { copy.uniforms.t.value = lv[i - 1][0].texture; pass(copy, p[0]); } else pass(cut, p[0]); for (let z = 0; z < 2; z++) { blur.uniforms.t.value = p[0].texture; blur.uniforms.d.value.set(1 / p[0].width, 0); pass(blur, p[1]); blur.uniforms.t.value = p[1].texture; blur.uniforms.d.value.set(0, 1 / p[0].height); pass(blur, p[0]); } });
    out.uniforms.sd.value = k % 97; pass(out, null); R.autoClear = true;
  }
  return { R, scene, cam, canvas, frame, s0, jpeg: (q = .95) => canvas.toDataURL('image/jpeg', q), png: () => canvas.toDataURL('image/png') };
}
