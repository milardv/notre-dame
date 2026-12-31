// Textures procédurales raccordables : node tools/textures.mjs <pierre|plomb|sol|facade|feuilles>
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'
mkdirSync('public/tex', { recursive: true })
const R = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const noise = (N, f, seed) => { const r = R(seed), g = Float32Array.from({ length: f * f }, () => r()), o = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * f, v = y / N * f, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), G = (p, q) => g[(q % f) * f + p % f]; o[y * N + x] = (G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t } return o }
const fbm = (N, f, o, seed) => { const r = new Float32Array(N * N); let a = .5, s = 0; for (let k = 0; k < o; k++) { const n = noise(N, f << k, seed + k * 7); for (let i = 0; i < r.length; i++) r[i] += n[i] * a; s += a; a *= .55 } return r.map(v => v / s) }
const cl = v => Math.max(0, Math.min(255, v))
async function save(nom, N, h, col, rough, force) {
  const c = Buffer.alloc(N * N * 3), n = Buffer.alloc(N * N * 3)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, H = (a, b) => h[((b + N) % N) * N + (a + N) % N], dx = (H(x - 1, y) - H(x + 1, y)) * force, dy = (H(x, y + 1) - H(x, y - 1)) * force, l = Math.hypot(dx, dy, 1), k = col(i, x, y); c[i * 3] = cl(k[0]); c[i * 3 + 1] = cl(k[1]); c[i * 3 + 2] = cl(k[2]); n[i * 3] = cl((dx / l * .5 + .5) * 255); n[i * 3 + 1] = cl((dy / l * .5 + .5) * 255); n[i * 3 + 2] = cl(rough(i) * 255) }
  const s = { raw: { width: N, height: N, channels: 3 } }; await sharp(c, s).webp({ quality: 82 }).toFile(`public/tex/${nom}.webp`); await sharp(n, s).webp({ quality: 88 }).toFile(`public/tex/${nom}-n.webp`); console.log(nom)
}
const T = {
  // Calcaire lutétien : assises de 40 cm, joints minces, coquilles et grain. Le carreau couvre 3,2 m.
  async pierre() {
    const N = 2048, r = R(5), rows = 8, H = N / rows, id = new Int32Array(N * N), jd = new Float32Array(N * N), blocs = []
    for (let j = 0; j < rows; j++) { const cuts = []; let x = r() * 200; const n = 4 + (r() * 2 | 0); for (let k = 0; k < n; k++) cuts.push((x + (k + (r() - .5) * .45) * N / n) % N); cuts.sort((a, b) => a - b); const b0 = blocs.length; for (let k = 0; k < n; k++) blocs.push([r(), r(), r(), r()])
      for (let y = j * H; y < (j + 1) * H; y++) for (let q = 0; q < N; q++) { let k = cuts.findLastIndex(c => c <= q), d = Infinity; for (const c of cuts) d = Math.min(d, Math.abs(q - c), N - Math.abs(q - c)); if (k < 0) k = n - 1; const i = y * N + q; id[i] = b0 + k; jd[i] = Math.min(d, y - j * H, (j + 1) * H - 1 - y) } }
    const big = fbm(N, 4, 4, 11), mid = fbm(N, 24, 4, 21), fin = fbm(N, 200, 3, 31), coq = noise(N, 150, 41), wob = fbm(N, 40, 3, 51), stri = noise(N, 90, 61), h = new Float32Array(N * N), pit = new Float32Array(N * N)
    for (let i = 0; i < h.length; i++) { const b = blocs[id[i]], d = jd[i] + (wob[i] - .5) * 9, e = Math.min(1, Math.max(0, (d - 1.5) / 7)); pit[i] = Math.max(0, coq[i] * .6 + fin[i] * .4 - .7) * 5 * (b[2] > .35 ? 1 : .35); h[i] = e * (1.1 + b[0] * .5) + (mid[i] - .5) * .9 + (fin[i] - .5) * .55 - pit[i] * 1.5 + (stri[i] - .5) * .18 * b[3] }
    await save('pierre', N, h, i => { const b = blocs[id[i]], j = Math.min(1, Math.max(0, (jd[i] + (wob[i] - .5) * 9 - 1) / 5)), v = 196 + (b[0] - .5) * 34 + (big[i] - .5) * 46 + (mid[i] - .5) * 30 + (fin[i] - .5) * 40 - pit[i] * 40, w = (b[1] - .5) * 12, k = .8 + .2 * j; return [(v + 13 + w) * k, (v + 1) * k, (v - 27 - w * 1.3) * k] }, i => .82 + (fin[i] - .5) * .3 + pit[i] * .1, 1.5)
  },
  // Plomb : tables d'environ 60 cm à joints debout, recouvrements tous les 2,6 m. Le carreau couvre 2,6 m.
  async plomb() {
    const N = 1024, P = 4, W = N / P, big = fbm(N, 5, 5, 3), fin = fbm(N, 90, 3, 9), cou = fbm(N, 26, 3, 14), h = new Float32Array(N * N), r = R(9), tt = Array.from({ length: P }, () => r())
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.min(x % W, W - x % W), s = Math.max(0, 1 - d / 13), l = y < 9 ? 1 : 0; h[y * N + x] = Math.sqrt(s) * 5 + l * 1.4 + (big[y * N + x] - .5) * 5 + (cou[y * N + x] - .5) * 1.6 + (fin[y * N + x] - .5) * .3 }
    await save('plomb', N, h, (i, x, y) => { const d = Math.min(x % W, W - x % W), v = 138 + (tt[x / W | 0] - .5) * 24 + (big[i] - .5) * 60 + (cou[i] - .5) * 44 + (fin[i] - .5) * 16 + (d < 9 ? 22 : d < 18 ? -26 : 0) - (y > N - 12 ? 30 : 0); return [v * .93, v * .98, v * 1.05] }, i => .42 + (cou[i] - .5) * .5, 1)
  },
  // Dallage de granit du parvis. Le carreau couvre 4 m.
  async sol() {
    const N = 1024, big = fbm(N, 4, 5, 73), fin = fbm(N, 120, 3, 79), h = new Float32Array(N * N), r = R(77), t = Array.from({ length: 64 }, () => r()), Q = N / 8, S = N / 4, D = (x, y) => { const j = y / Q | 0, o = (x + (j % 2) * S / 2) % N; return [Math.min(o % S, S - o % S, y % Q, Q - y % Q), t[j * 4 + (o / S | 0)]] }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = Math.min(1, D(x, y)[0] / 4) * 1.6 + (fin[y * N + x] - .5) * .9 + (big[y * N + x] - .5) * .8
    await save('sol', N, h, (i, x, y) => { const [d, b] = D(x, y), v = (205 + (b - .5) * 34 + (big[i] - .5) * 46 + (fin[i] - .5) * 40) * (d < 3 ? .72 : 1); return [v, v * .985, v * .95] }, i => .8 + (fin[i] - .5) * .3, 1)
  },
  // Façade haussmannienne : deux travées sur un étage (5,2 × 3,2 m). Le bleu de la carte normale porte les vitres.
  async facade() {
    const N = 1024, fin = fbm(N, 60, 4, 5), big = fbm(N, 6, 4, 8), h = new Float32Array(N * N), v = new Float32Array(N * N), c = new Float32Array(N * N), sx = N / 5.2, sy = N / 3.2
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, X = (x / sx) % 2.6 - 1.3, Y = 3.2 - y / sy, a = Math.abs(X), jn = Math.min(1, Math.min((Y + .02) % .4, .4 - (Y + .02) % .4) / .012); let H = 1 * (.6 + .4 * jn), t = 1 - .1 * (1 - jn)
      if (a < .78 && Y > .22 && Y < 2.82) { H = 2.2; t = 1.05 } if (a < .58 && Y > .3 && Y < 2.62) { H = -5; const f = Math.min(Math.abs(a), Math.abs(a - .56), Math.abs(Y - .32), Math.abs(Y - 2.58), Math.abs(Y - 1.95), Math.abs(Y - 1.2)); if (f < .035) t = .95; else { v[i] = 1; t = .16 + .1 * big[i] } }
      if (Y > 2.98) { H = 4; t = 1.06 } if (Y < .16) { H = 3; t = .96 } if (a < .78 && Y > .16 && Y < 1.1) { const q = (X * 9 + 50) % 1, g = q < .16 || Y > 1.05 || Math.abs(Y - .28) < .02 || Math.abs(Math.hypot(((X + 5.2) % .26) - .13, Y - .66) - .1) < .014; if (g) { t = .1; H = 1; v[i] = 0 } }
      h[i] = H + (fin[i] - .5) * .5; c[i] = t }
    await save('facade', N, h, i => { const k = c[i], b = 214 + (big[i] - .5) * 30 + (fin[i] - .5) * 26, vt = v[i]; return [b * k * (vt ? .8 : 1), b * k * (vt ? .95 : .955), b * k * (vt ? 1.15 : .86)] }, i => v[i] ? .05 : .85, .6)
  },
  async feuilles() {
    const r = R(3); let s = ''; for (let k = 0; k < 150; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 200, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, q = 22 + r() * 22, l = 26 + r() * 34, f = `hsl(${74 + r() * 26},${34 + r() * 18}%,${l}%)`, g = r() * 360; s += `<g transform="translate(${x},${y}) rotate(${g}) scale(${q / 30})"><path d="M0-30C16-18 18 6 0 30C-18 6-16-18 0-30Z" fill="${f}"/><path d="M0-28V34" stroke="rgba(40,50,15,.5)" stroke-width="1.6"/></g>` }
    await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${s}</svg>`)).webp({ quality: 85, alphaQuality: 90 }).toFile('public/tex/feuilles.webp'); console.log('feuilles')
  }
}
for (const k of process.argv.slice(2)) await T[k]()
