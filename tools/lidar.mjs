// Rééchantillonne le modèle de surface LiDAR HD de l'IGN dans le repère de la cathédrale, puis imprime des profils.
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
const [src, png] = process.argv.slice(2)
const b = readFileSync(src), u16 = o => b.readUInt16LE(o), u32 = o => b.readUInt32LE(o), T = {}
let o = u32(4); for (let i = 0, n = u16(o); i < n; i++) { const p = o + 2 + i * 12; T[u16(p)] = { t: u16(p + 2), n: u32(p + 4), v: u32(p + 8), at: p + 8 } }
const val = (k, i) => { const e = T[k], s = e.t === 3 ? 2 : 4, base = e.n * s <= 4 ? e.at : e.v; return s === 2 ? u16(base + i * 2) : u32(base + i * 4) }
const W = val(256, 0), H = val(257, 0), im = new Float32Array(W * H); let k = 0
for (let i = 0; i < T[273].n; i++) for (let a = val(273, i), e = a + val(279, i); a < e; a += 4) im[k++] = b.readFloatLE(a)
const [s, w, n, e] = [48.8518, 2.3480, 48.8542, 2.3520], LAT = 48.85293, LON = 2.34990, kx = Math.cos(LAT * Math.PI / 180) * 111320, ky = 111195
const P = Object.fromEntries(JSON.parse(readFileSync('raw/osm/ile.json')).elements.filter(x => x.type === 'way' && x.geometry).map(x => [x.id, x.geometry.map(p => [(p.lon - LON) * kx, (p.lat - LAT) * ky])]))
const cen = i => [0, 1].map(j => { const q = P[i].map(p => p[j]); return (Math.min(...q) + Math.max(...q)) / 2 })
const A = cen(201754180), B = cen(201611269), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; let ax = A[1] - B[1], ay = B[0] - A[0]; const L = Math.hypot(ax, ay) * (ax < 0 ? -1 : 1); ax /= L; ay /= L
const x0 = Math.min(...[...P[201611269], ...P[201754180]].map(p => (p[0] - m[0]) * ax + (p[1] - m[1]) * ay))
const raw = (x, y) => { x += x0; const E = m[0] + x * ax + y * ay, N = m[1] + x * ay - y * ax, c = Math.round((LON + E / kx - w) / (e - w) * W - .5), r = Math.round((n - LAT - N / ky) / (n - s) * H - .5); return im[Math.max(0, Math.min(H - 1, r)) * W + Math.max(0, Math.min(W - 1, c))] }
const sol = raw(-14, 0); export const at = (x, y) => raw(x, y) - sol
const iw = 1320, ih = 840, px = Buffer.alloc(iw * ih); for (let j = 0; j < ih; j++) for (let i = 0; i < iw; i++) px[j * iw + i] = Math.max(0, Math.min(255, at(-20 + i / 8, -45 + j / 8) / 75 * 255))
await sharp(px, { raw: { width: iw, height: ih, channels: 1 } }).png().toFile(png)
const row = (l, f, a, z, d) => { const q = []; for (let t = a; t <= z; t += d) q.push(`${t}:${f(t).toFixed(1)}`); console.log(l, q.join(' ')) }
console.log('taille', W, H, 'sol', sol)
row('axe y=0', t => at(t, 0), 0, 136, 3); row('nef x=41.5', t => at(41.5, t), -28, 28, 1); row('arc x=38.9', t => at(38.9, t), -28, 28, 1); row('choeur x=97.8', t => at(97.8, t), -28, 28, 1); row('arc choeur x=90', t => at(89.7, t), -28, 28, 1); row('transept x=69.7', t => at(69.7, t), -28, 28, 1); row('tour S y=14', t => at(t, 14), -2, 22, 1); row('abside y=0', t => at(t, 0), 104, 136, 1); row('sacristie x=100', t => at(100, t), 24, 54, 1)
row('bas-côté y=-16', t => at(t, -16), 18, 62, 1)
