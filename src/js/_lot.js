// The cutaway picture's camera, so anything in the yard can be placed on it. Metres: x east, y north, z up.
const S = 53.5, C = [0, -3.55, -0.6], AR = 0.7, a = (-52 * Math.PI) / 180, e = (40 * Math.PI) / 180;
const R = [-Math.sin(a), Math.cos(a), 0], D = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
const U = [D[1] * R[2] - D[2] * R[1], D[2] * R[0] - D[0] * R[2], D[0] * R[1] - D[1] * R[0]];
export const ASPECT = AR, PXM = 1 / S; // picture widths per metre
export const at = (x, y, z = 0) => { const p = [x - C[0], y - C[1], z - C[2]]; return [0.5 + (p[0] * R[0] + p[1] * R[1] + p[2] * R[2]) / S, AR / 2 - (p[0] * U[0] + p[1] * U[1] + p[2] * U[2]) / S]; };
export function ground(u, v, z = 0) { // picture position back to a spot at that height
  const o = at(0, 0, z), X = at(1, 0, z), Y = at(0, 1, z), ax = X[0] - o[0], ay = X[1] - o[1], bx = Y[0] - o[0], by = Y[1] - o[1], d = ax * by - ay * bx, p = u - o[0], q = v - o[1]; return [(p * by - q * bx) / d, (q * ax - p * ay) / d];
}
export const LOT = { x0: -18, y0: -15, x1: 18, y1: 15 }, POST = [8.55, 2.5, 0.24];
export const HOUSE = [[-12, -9, 10, -1], [-12, -1, -6, 8]];
export const inHouse = (x, y) => HOUSE.some((h) => x > h[0] && x < h[2] && y > h[1] && y < h[3]);
export const sprite = (ctx, img, i, cols, cell, u, v, w, W, alpha = 1) => { if (!img.complete || !img.naturalWidth) return; const k = img.naturalWidth / (cols * cell), s = cell * k, d = w * W; ctx.globalAlpha = alpha; ctx.drawImage(img, (i % cols) * s, Math.floor(i / cols) * s, s, s, u * W - d / 2, v * W - d / 2, d, d); ctx.globalAlpha = 1; };
export const heading = (hx, hy, n) => ((Math.round((Math.atan2(hx, -hy) / (2 * Math.PI)) * n) % n) + n) % n;
export const picture = (src) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
// shapes on the ground, seen from this camera
export function disc(ctx, x, y, r, W, z = 0) { const o = at(x, y, z), X = at(x + r, y, z), Y = at(x, y + r, z); ctx.save(); ctx.transform((X[0] - o[0]) * W, (X[1] - o[1]) * W, (Y[0] - o[0]) * W, (Y[1] - o[1]) * W, o[0] * W, o[1] * W); }
export const path = (ctx, pts, W, close) => { ctx.beginPath(); pts.forEach((p, i) => { const q = at(p[0], p[1], p[2] || 0); i ? ctx.lineTo(q[0] * W, q[1] * W) : ctx.moveTo(q[0] * W, q[1] * W); }); if (close) ctx.closePath(); };

// Guardian's roads inside the house
export const NODE = { a: [-4.9, -2], b: [0, -2], c: [4.8, -2], d: [4.8, -5.9], e: [0, -5.9], f: [-2.6, -6.1], g: [-5.1, -4], h: [-6.6, -1.6], i: [-11.3, -1.6], j: [-11.3, 0.6], k: [-9.9, 0.6], l: [-11.3, 5.8], m: [-9.9, 5.6], n: [-6.95, -2.9] };
export const EDGE = ['ab', 'bc', 'cd', 'de', 'ef', 'fg', 'ga', 'ah', 'hi', 'ij', 'jk', 'jl', 'lm', 'hn'];
const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const nearest = (p) => Object.keys(NODE).sort((x, y) => far(NODE[x], p) - far(NODE[y], p))[0];
export function route(from, to, shut = []) { const s = nearest(from), g = nearest(to), Q = [[s]], seen = new Set([s, ...shut]); while (Q.length) { const r = Q.shift(), z = r[r.length - 1]; if (z === g) return r.map((k) => NODE[k]); for (const [x, y] of EDGE) for (const n of x === z ? [y] : y === z ? [x] : []) if (!seen.has(n)) { seen.add(n); Q.push([...r, n]); } } return [NODE[s]]; }
