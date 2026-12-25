// Getting a 3D scene ready without holding the page.
// A graphics program has to be translated for the machine it runs on; on Windows a large one takes seconds, and one that is used before it is ready
// stops the whole page. So everything is asked for first, taken into use a little at a time, and shown once it is ready.
import * as THREE from 'three';

export const breath = (ms = 16) => new Promise((r) => setTimeout(r, ms));

// waits until the graphics process has done everything it was asked so far
export async function caught(R) {
  const gl = R.getContext(), s = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
  if (!s) return;
  gl.flush();
  for (let i = 0; i < 900 && !gl.isContextLost() && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await breath(i < 40 ? 1 : 14);
  gl.deleteSync(s);
}

function compileFor(R, target, obj, cam, scene = null) {
  const was = R.getRenderTarget();
  R.setRenderTarget(target);
  const p = R.compileAsync(obj, cam, scene);
  R.setRenderTarget(was);
  return p;
}

// the light reflected in the models, from a small room scene
export async function reflections(R, room) {
  const P = new THREE.PMREMGenerator(R);
  try {
    P._setSize(256);
    const t = P._allocateTargets();
    await compileFor(R, t, new THREE.Mesh(P._lodPlanes[0], P._blurMaterial), new THREE.OrthographicCamera());
    t.dispose();
  } catch (e) { /* made in one go below */ }
  const tex = P.fromScene(room, 0.04).texture;
  P.dispose();
  await caught(R);
  return tex;
}

// one object for each kind of surface at a time, then every shape once, in a corner nobody sees
export async function prepare(R, S, cam) {
  const seen = new Set(), kinds = [], all = [], lamps = [], view = R.getViewport(new THREE.Vector4()), L = 30, mask = cam.layers.mask;
  S.traverse((o) => { if (o.isLight) lamps.push(o); else if (o.isMesh) { all.push(o); if (!seen.has(o.material.uuid)) { seen.add(o.material.uuid); kinds.push(o); } } });
  let i = 0;
  const lane = async () => { while (i < kinds.length) { const o = kinds[i++]; await compileFor(R, null, { traverse: (f) => f(o), traverseVisible() {} }, cam, S); await breath(); } };
  await Promise.all([lane(), lane()]);
  await caught(R);
  const hidden = [];
  S.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  for (const q of lamps) q.layers.enable(L);
  cam.layers.set(L); R.setViewport(0, 0, 2, 2);
  for (let k = 0; k < all.length; k += 5) {
    const part = all.slice(k, k + 5), was = part.map((q) => q.frustumCulled);
    for (const q of part) { q.layers.enable(L); q.frustumCulled = false; }
    R.shadowMap.needsUpdate = true; R.render(S, cam);
    part.forEach((q, n) => { q.layers.disable(L); q.frustumCulled = was[n]; });
    await caught(R);
  }
  for (const q of lamps) q.layers.disable(L);
  for (const o of hidden) o.visible = false;
  cam.layers.mask = mask; R.setViewport(view); R.shadowMap.needsUpdate = true;
}
