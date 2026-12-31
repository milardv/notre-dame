// Quartier : emprises OSM, hauteurs mesurées sur le LiDAR HD de l'IGN, Seine découpée en berges. Sortie : public/quartier.json
import { readFileSync, writeFileSync } from 'node:fs'
const tif = f => { const b = readFileSync(f), T = {}, o = b.readUInt32LE(4); for (let i = 0, n = b.readUInt16LE(o); i < n; i++) { const p = o + 2 + i * 12; T[b.readUInt16LE(p)] = { t: b.readUInt16LE(p + 2), n: b.readUInt32LE(p + 4), v: b.readUInt32LE(p + 8), at: p + 8 } }
  const val = (k, i) => { const e = T[k], s = e.t === 3 ? 2 : 4, a = e.n * s <= 4 ? e.at : e.v; return s === 2 ? b.readUInt16LE(a + i * 2) : b.readUInt32LE(a + i * 4) }
  const W = val(256, 0), H = val(257, 0), d = new Float32Array(W * H); let k = 0; for (let i = 0; i < T[273].n; i++) for (let a = val(273, i), e = a + val(279, i); a < e; a += 4) d[k++] = b.readFloatLE(a); return { W, H, d } }
const S = tif('raw/ref/q_MNS.tif'), G = tif('raw/ref/q_MNT.tif'), [s, w, n, e] = [48.8462, 2.3395, 48.8600, 2.3610]
const LAT = 48.85293, LON = 2.34990, kx = Math.cos(LAT * Math.PI / 180) * 111320, ky = 111195, en = p => [(p.lon - LON) * kx, (p.lat - LAT) * ky]
const ile = JSON.parse(readFileSync('raw/osm/ile.json')).elements, P = i => ile.find(x => x.id === i).geometry.map(en), cen = q => [0, 1].map(j => (Math.min(...q.map(p => p[j])) + Math.max(...q.map(p => p[j]))) / 2)
const N0 = P(201754180), S0 = P(201611269), A = cen(N0), B = cen(S0), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; let ax = A[1] - B[1], ay = B[0] - A[0]; const L = Math.hypot(ax, ay) * (ax < 0 ? -1 : 1); ax /= L; ay /= L
const x0 = Math.min(...[...N0, ...S0].map(p => (p[0] - m[0]) * ax + (p[1] - m[1]) * ay))
const loc = g => { const [E, N] = en(g), a = E - m[0], b = N - m[1]; return [a * ax + b * ay - x0, a * ay - b * ax] }
const at = (r, x, y) => { x += x0; const E = m[0] + x * ax + y * ay, N = m[1] + x * ay - y * ax, c = Math.floor((LON + E / kx - w) / (e - w) * r.W), j = Math.floor((n - LAT - N / ky) / (n - s) * r.H); return c < 0 || j < 0 || c >= r.W || j >= r.H ? NaN : r.d[j * r.W + c] }
const sol = at(G, -14, 0), inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c }
const area = p => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1] }, 0) / 2
const simp = (p, t) => { let q = p.slice(); if (Math.hypot(q[0][0] - q.at(-1)[0], q[0][1] - q.at(-1)[1]) < .05) q.pop(); for (let ch = true; ch && q.length > 4;) { ch = false; for (let i = 0; i < q.length; i++) { const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < t) { q.splice(i, 1); ch = true; break } } } return q }
const D = JSON.parse(readFileSync('raw/osm/quartier.json')).elements, r1 = v => Math.round(v * 10), out = { b: [], w: [], i: [], t: [], p: [], g: [] }
const cath = P(201611261).map(q => [(q[0] - m[0]) * ax + (q[1] - m[1]) * ay - x0, (q[0] - m[0]) * ay - (q[1] - m[1]) * ax])
// Recolle les tronçons des relations en anneaux ; chaque contour garde ses cours intérieures.
const colle = s => { const o = [], ok = (a, b) => a.lat === b.lat && a.lon === b.lon; while (s.length) { let c = s.pop(); for (let f = true; f && !ok(c[0], c.at(-1));) { f = false; for (let i = 0; i < s.length; i++) { const q = s[i]; if (ok(c.at(-1), q[0])) c = c.concat(q.slice(1)); else if (ok(c.at(-1), q.at(-1))) c = c.concat(q.slice(0, -1).reverse()); else continue; s.splice(i, 1); f = true; break } } o.push(c) } return o }
const anneaux = x => { const R = k => colle(x.members.filter(m => m.role === k && m.geometry).map(m => m.geometry.filter(Boolean))), I = R('inner'); return R('outer').map(o => { const p = o.map(loc); return [o, I.filter(h => { const c = loc(h[0]); return inside(p, c[0], c[1]) })] }) }
const poly = q => { if (area(q) < 0) q.reverse(); return q.flat().map(r1) }
for (const x of D) if (x.tags?.building && !/Notre-Dame de Paris/.test(x.tags.name || '')) for (const [g, I] of x.type === 'way' ? [[x.geometry, []]] : anneaux(x)) {
  if (!g || g.length < 4) continue; const q = g.map(loc), c = cen(q), far = Math.hypot(c[0] - 60, c[1]); if (far > 780 || inside(cath, c[0], c[1])) continue
  const p = simp(q, far < 180 ? .35 : 1.2), a = Math.abs(area(p)); if (a < (far < 200 ? 12 : 45)) continue
  const xs = p.map(k => k[0]), ys = p.map(k => k[1]), hs = [], gs = []; const [a0, a1, b0, b1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], st = Math.max(1, Math.sqrt(a) / 14)
  for (let u = a0; u < a1; u += st) for (let v = b0; v < b1; v += st) if (inside(p, u, v) && !I.some(t => inside(t.map(loc), u, v))) { const h = at(S, u, v), z = at(G, u, v); if (h > 0) hs.push(h - z), gs.push(z - sol) }
  if (!hs.length) continue; hs.sort((i, j) => i - j); gs.sort((i, j) => i - j); const top = hs[Math.floor(hs.length * .85)], base = gs[gs.length >> 1]; if (top < 2.5) continue
  out.b.push([r1(top), r1(Math.max(-9, Math.min(6, base))), poly(p), ...I.map(t => simp(t.map(loc), .5)).filter(t => t.length > 2 && Math.abs(area(t)) > 25).map(poly)]) }
// Seine : on recolle les morceaux de rive, puis on découpe à ±900 m
const clip = (p, k, lim, sg) => { const o = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], ia = sg * a[k] <= lim, ib = sg * b[k] <= lim; if (ia) o.push(a); if (ia !== ib) { const t = (sg * lim - a[k]) / (b[k] - a[k]); o.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]) } }); return o }
const R = 900; for (const x of D.filter(x => x.tags?.name === 'La Seine')) for (const role of ['outer', 'inner']) {
  const seg = x.members.filter(k => k.role === role && k.geometry).map(k => k.geometry.filter(Boolean).map(loc)).filter(k => k.length > 1); const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .3
  while (seg.length) { let c = seg.pop(); for (let f = true; f && !near(c[0], c.at(-1));) { f = false; for (let i = 0; i < seg.length; i++) { const q = seg[i]; if (near(c.at(-1), q[0])) c = c.concat(q.slice(1)); else if (near(c.at(-1), q.at(-1))) c = c.concat(q.slice(0, -1).reverse()); else if (near(c[0], q.at(-1))) c = q.concat(c.slice(1)); else if (near(c[0], q[0])) c = q.slice().reverse().concat(c.slice(1)); else continue; seg.splice(i, 1); f = true; break } }
    let p = c; for (const [k, sg] of [[0, 1], [0, -1], [1, 1], [1, -1]]) p = clip(p, k, k ? R : R + 60 * sg, sg); if (p.length < 3) continue; p = simp(p, .5); if (Math.abs(area(p)) < 200) continue
    console.log(role, 'fermé', near(c[0], c.at(-1)), 'pts', p.length, 'aire', Math.round(area(p)), 'centre', cen(p).map(Math.round)); out[role === 'outer' ? 'w' : 'i'].push(poly(p)) } }
for (const x of D) if (x.type === 'node') { const [a, b] = loc(x); if (inside(cath, a, b)) continue; const h = at(S, a, b) - at(G, a, b); out.t.push([r1(a), r1(b), r1(Math.max(5, Math.min(22, h || 10)))]) }
for (const x of D) if (x.tags?.highway && x.geometry?.length > 1 && x.tags.name && !/Rivoli/.test(x.tags.name)) out.p.push([x.tags.name, r1(+x.tags.width || (+x.tags.lanes || 2) * 3.4), ...x.geometry.map(loc).flat().map(r1)])
for (const x of D) if (x.tags?.leisure && x.geometry?.length > 3) out.g.push(poly(simp(x.geometry.map(loc), .3)))
writeFileSync('public/quartier.json', JSON.stringify(out)); console.log(Object.entries(out).map(([k, v]) => k + ':' + v.length).join(' '), 'octets', JSON.stringify(out).length, 'sol', sol)
console.log('niveaux', [[-60, 30], [-60, 45], [-60, 60], [60, 45], [60, 60], [150, 0], [180, 0], [-40, -60]].map(([a, b]) => `${a},${b}:${(at(G, a, b) - sol).toFixed(1)}`).join(' '))
