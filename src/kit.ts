// Boîte à outils de géométrie : tout ce qui est bâti passe par ici, sans dépendre du navigateur.
import { Matrix4, ShapeUtils, Vector2, Vector3 } from 'three'

export type V2 = [number, number]
export type V3 = [number, number, number]

export class Geo {
  p: number[] = []; n: number[] = []; i: number[] = []
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number) { this.p.push(x, y, z); this.n.push(nx, ny, nz); return this.p.length / 3 - 1 }
  /** Quadrilatère plan, sens direct vu de l'extérieur. */
  quad(a: V3, b: V3, c: V3, d: V3) { const n = normal(a, b, c), k = this.vert(...a, ...n); this.vert(...b, ...n); this.vert(...c, ...n); this.vert(...d, ...n); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this }
  tri(a: V3, b: V3, c: V3) { const n = normal(a, b, c), k = this.vert(...a, ...n); this.vert(...b, ...n); this.vert(...c, ...n); this.i.push(k, k + 1, k + 2); return this }
  add(g: Geo, m?: Matrix4) {
    const base = this.p.length / 3, e = m?.elements
    if (!e) { for (const v of g.p) this.p.push(v); for (const v of g.n) this.n.push(v); for (const v of g.i) this.i.push(v + base); return this }
    const flip = m!.determinant() < 0
    for (let k = 0; k < g.p.length; k += 3) {
      const x = g.p[k], y = g.p[k + 1], z = g.p[k + 2]; this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14])
      // Normales : cofacteurs, pour rester justes sous une échelle non uniforme.
      const a = g.n[k], b = g.n[k + 1], c = g.n[k + 2]
      let nx = (e[5] * e[10] - e[6] * e[9]) * a + (e[2] * e[9] - e[1] * e[10]) * b + (e[1] * e[6] - e[2] * e[5]) * c
      let ny = (e[6] * e[8] - e[4] * e[10]) * a + (e[0] * e[10] - e[2] * e[8]) * b + (e[2] * e[4] - e[0] * e[6]) * c
      let nz = (e[4] * e[9] - e[5] * e[8]) * a + (e[1] * e[8] - e[0] * e[9]) * b + (e[0] * e[5] - e[1] * e[4]) * c
      const l = (flip ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1); this.n.push(nx * l, ny * l, nz * l)
    }
    for (let k = 0; k < g.i.length; k += 3) flip ? this.i.push(g.i[k] + base, g.i[k + 2] + base, g.i[k + 1] + base) : this.i.push(g.i[k] + base, g.i[k + 1] + base, g.i[k + 2] + base)
    return this
  }
  at(x: number, y: number, z: number, ry = 0, s = 1) { return new Geo().add(this, trs(x, y, z, ry, s)) }
  get tris() { return this.i.length / 3 }
}

export const normal = (a: V3, b: V3, c: V3): V3 => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l] }
export const trs = (x: number, y: number, z: number, ry = 0, s: number | V3 = 1) => { const m = new Matrix4().makeRotationY(ry); return m.scale(typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s)).setPosition(x, y, z) }
/** Repère de paroi : x le long du mur, y vers le haut, z vers l'extérieur (direction nx, nz). */
export const paroi = (x: number, z: number, nx: number, nz: number, y = 0) => { const l = Math.hypot(nx, nz); nx /= l; nz /= l; return new Matrix4().set(nz, 0, nx, x, 0, 1, 0, y, -nx, 0, nz, z, 0, 0, 0, 1) }
export const rng = (s: number) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

export function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, noBottom = false) {
  const g = new Geo()
  g.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); g.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0])
  g.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); g.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])
  g.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); if (!noBottom) g.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1])
  return g
}
/** Tronc de pyramide rectangulaire : base (w0 × d0) à y0, sommet (w1 × d1) à y1. */
export function taper(w0: number, d0: number, w1: number, d1: number, y0: number, y1: number) {
  const g = new Geo(), a = w0 / 2, b = d0 / 2, c = w1 / 2, d = d1 / 2
  const B: V3[] = [[-a, y0, b], [a, y0, b], [a, y0, -b], [-a, y0, -b]], T: V3[] = [[-c, y1, d], [c, y1, d], [c, y1, -d], [-c, y1, -d]]
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; w1 + d1 < .01 ? g.tri(B[k], B[j], T[k]) : g.quad(B[k], B[j], T[j], T[k]) }
  if (w1 + d1 >= .01) g.quad(T[0], T[1], T[2], T[3]); return g
}
const aire = (p: V2[]) => p.reduce((s, a, k) => { const b = p[(k + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) / 2
const lie = 0.78
/** Plaque découpée dans le plan xy et épaissie de z0 à z1, avec trous. Les flancs courbes sont lissés. */
export function plaque(contour: V2[], trous: V2[][], z0: number, z1: number, dos = true, flanc = true) {
  const g = new Geo(), C = aire(contour) < 0 ? contour.slice().reverse() : contour.slice(), T = trous.map(t => aire(t) > 0 ? t.slice().reverse() : t.slice())
  const all = [C, ...T].flat(), f = ShapeUtils.triangulateShape(C.map(p => new Vector2(...p)), T.map(t => t.map(p => new Vector2(...p))))
  const face = (z: number, s: number) => { const b = g.p.length / 3; for (const q of all) g.vert(q[0], q[1], z, 0, 0, s); for (const [a, c, d] of f) { const A = all[a], B = all[c], D = all[d], ccw = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) > 0; ccw === s > 0 ? g.i.push(a + b, c + b, d + b) : g.i.push(a + b, d + b, c + b) } }
  face(z1, 1); if (dos) face(z0, -1)
  // Un trou qui touche le bas du contour est une vraie ouverture : pas de lame entre les deux.
  const bas = Math.min(...C.map(p => p[1])), auBas = (p: V2) => Math.abs(p[1] - bas) < 1e-6, vides = T.filter(t => t.some(auBas)).map(t => { const x = t.filter(auBas).map(p => p[0]); return [Math.min(...x), Math.max(...x)] as V2 }).sort((p, q) => p[0] - q[0])
  if (flanc) for (const r of [C, ...T]) {
    const N = r.map((a, k) => { const b = r[(k + 1) % r.length], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l] as V2 })
    r.forEach((a, k) => { const b = r[(k + 1) % r.length]; if (vides.length && auBas(a) && auBas(b)) { if (r === C) { let x = Math.min(a[0], b[0]); const fin = Math.max(a[0], b[0]); for (const [u, v] of [...vides, [fin, fin] as V2]) { if (u > x + 1e-6) g.quad([x, bas, z0], [u, bas, z0], [u, bas, z1], [x, bas, z1]); x = Math.max(x, v) } } return }
      const n = N[k], pr = N[(k + r.length - 1) % r.length], nx = N[(k + 1) % r.length], mix = (o: V2) => { if (o[0] * n[0] + o[1] * n[1] < lie) return n; const x = o[0] + n[0], y = o[1] + n[1], l = Math.hypot(x, y); return [x / l, y / l] as V2 }, na = mix(pr), nb = mix(nx)
      const q = g.vert(a[0], a[1], z0, na[0], na[1], 0); g.vert(b[0], b[1], z0, nb[0], nb[1], 0); g.vert(b[0], b[1], z1, nb[0], nb[1], 0); g.vert(a[0], a[1], z1, na[0], na[1], 0); g.i.push(q, q + 1, q + 2, q, q + 2, q + 3) })
  }
  return g
}
export const rect = (x0: number, y0: number, x1: number, y1: number): V2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
export const cercle = (cx: number, cy: number, r: number, n = 24, a0 = 0): V2[] => Array.from({ length: n }, (_, k) => { const a = a0 + k / n * Math.PI * 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] })
/** Polylobe (trèfle, quadrilobe…). */
export function lobes(cx: number, cy: number, r: number, k: number, a0 = Math.PI / 2, seg = 6): V2[] {
  const h = Math.PI / k, d = r * (k > 6 ? .7 : k < 4 ? .5 : .56), q = r - d, S = d * Math.sin(h), o: V2[] = []
  const rho = d * Math.cos(h) + Math.sqrt(Math.max(0, q * q - S * S)), t = q > S ? Math.atan2(rho * Math.sin(h), rho * Math.cos(h) - d) : Math.PI * .5 + h
  for (let i = 0; i < k; i++) { const a = a0 + i * 2 * h; for (let s = 0; s <= seg; s++) { const b = a - t * .99 + 1.98 * t * s / seg; o.push([cx + d * Math.cos(a) + q * Math.cos(b), cy + d * Math.sin(a) + q * Math.sin(b)]) } }
  return o
}
/** Hauteur de la flèche d'un arc brisé de demi-ouverture a et de rayon k × ouverture. */
export const fleche = (w: number, k = .85) => { const R = k * w, a = w / 2; return Math.sqrt(R * R - (R - a) ** 2) }
/** Courbe d'un arc brisé, de la naissance gauche à la droite. */
export function arc(cx: number, w: number, ys: number, k = .85, seg = 8): V2[] {
  const a = w / 2, R = Math.max(k * w, a), o: V2[] = [], top = Math.acos((R - a) / R)
  for (let s = 0; s <= seg; s++) { const t = top * s / seg; o.push([cx - a + R - R * Math.cos(t), ys + R * Math.sin(t)]) }
  for (let s = seg - 1; s >= 0; s--) { const t = top * s / seg; o.push([cx + a - R + R * Math.cos(t), ys + R * Math.sin(t)]) }
  return o
}
export const ogive = (cx: number, w: number, y0: number, ys: number, k = .85, seg = 8): V2[] => [[cx + w / 2, y0], [cx - w / 2, y0], ...arc(cx, w, ys, k, seg)]
/** Ogive tréflée, pour les têtes de lancettes. */
export function trefle(cx: number, w: number, y0: number, ys: number, seg = 4): V2[] {
  const a = w / 2, r = a * .6, e = a * .4, R = a * .6, Y = a * .74, D = Math.hypot(e, Y), t = Math.atan2(Y, e), k = Math.acos(Math.min(1, (D * D + r * r - R * R) / (2 * D * r))), ph = Math.PI - t + k, px = -e + r * Math.cos(ph), py = r * Math.sin(ph), q = Math.atan2(py - Y, px), o: V2[] = [[cx + a, y0], [cx - a, y0]], G: V2[] = []
  for (let s = 0; s <= seg; s++) { const u = Math.PI + (ph - Math.PI) * s / seg; G.push([-e + r * Math.cos(u), r * Math.sin(u)]) }
  const q0 = q < 0 ? q + 2 * Math.PI : q; for (let s = 1; s <= seg + 1; s++) { const u = q0 + (Math.PI / 2 - q0) * s / (seg + 1); G.push([R * Math.cos(u), Y + R * Math.sin(u) * (1 + .12 * Math.max(0, Math.sin(u)))]) }
  for (const p of G) o.push([cx + p[0], ys + p[1]]); for (const p of G.slice(0, -1).reverse()) o.push([cx - p[0], ys + p[1]]); return o
}
/** Surface de révolution ; chaque point du profil est [rayon, hauteur]. */
export function tour(prof: V2[], seg = 12, lisse = true, a0 = 0) {
  const g = new Geo()
  for (let k = 0; k < prof.length - 1; k++) {
    const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], sl = Math.hypot(r0 - r1, y1 - y0) || 1, nr = (y1 - y0) / sl, ny = (r0 - r1) / sl
    for (let s = 0; s < seg; s++) {
      const a = a0 + s / seg * Math.PI * 2, b = a0 + (s + 1) / seg * Math.PI * 2, m = (a + b) / 2, na = lisse ? a : m, nb = lisse ? b : m, v = (r: number, y: number, t: number, nt: number) => g.vert(r * Math.cos(t), y, -r * Math.sin(t), nr * Math.cos(nt), ny, -nr * Math.sin(nt))
      const q = v(r0, y0, a, na); v(r0, y0, b, nb); v(r1, y1, b, nb); v(r1, y1, a, na); if (r0 > 1e-4) g.i.push(q, q + 1, q + 2); if (r1 > 1e-4) g.i.push(q, q + 2, q + 3)
    }
  }
  return g
}
/** Moulure : fait courir un profil (écart vers l'extérieur de la courbe, saillie en z) le long d'une courbe plane. */
export function moulure(path: V2[], prof: V2[], z = 0, ferme = false) {
  const g = new Geo(), n = path.length, P = aire(prof) < 0 ? prof : prof.slice().reverse()
  const dir = path.map((_, k) => { const a = path[ferme ? (k + n - 1) % n : Math.max(0, k - 1)], b = path[ferme ? (k + 1) % n : Math.min(n - 1, k + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l, x / l] as V2 })
  for (let j = 0; j < P.length; j++) { const [u0, w0] = P[j], [u1, w1] = P[(j + 1) % P.length], l = Math.hypot(u1 - u0, w1 - w0) || 1, nu = (w0 - w1) / l * -1, nw = (u1 - u0) / l * -1
    for (let k = 0; k < (ferme ? n : n - 1); k++) { const e = (k + 1) % n, V = (i: number, u: number, w: number) => g.vert(path[i][0] + dir[i][0] * u, path[i][1] + dir[i][1] * u, z + w, dir[i][0] * -nu, dir[i][1] * -nu, -nw), q = V(k, u0, w0); V(k, u1, w1); V(e, u1, w1); V(e, u0, w0)
      const A = q * 3, p = g.p, nn = normal([p[A], p[A + 1], p[A + 2]], [p[A + 3], p[A + 4], p[A + 5]], [p[A + 6], p[A + 7], p[A + 8]]), dot = nn[0] * g.n[A] + nn[1] * g.n[A + 1] + nn[2] * g.n[A + 2]
      dot > 0 ? g.i.push(q, q + 1, q + 2, q, q + 2, q + 3) : g.i.push(q, q + 2, q + 1, q, q + 3, q + 2) } }
  return g
}
export const boudin = (r: number, n = 6): V2[] => cercle(0, 0, r, n)
/** Tube le long d'une courbe de l'espace, rayon variable. */
export function tube(path: V3[], r: number | ((t: number) => number), seg = 6, bouts = true) {
  const g = new Geo(), n = path.length, P = path.map(p => new Vector3(...p)); let u = new Vector3(); const ring: number[] = []
  for (let k = 0; k < n; k++) { const t = P[Math.min(n - 1, k + 1)].clone().sub(P[Math.max(0, k - 1)]).normalize(); if (!k) u = Math.abs(t.y) < .9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0); u.addScaledVector(t, -u.dot(t)).normalize(); const v = t.clone().cross(u), R = typeof r === 'number' ? r : r(k / (n - 1)); ring.push(g.p.length / 3)
    for (let s = 0; s < seg; s++) { const a = s / seg * Math.PI * 2, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a)); g.vert(P[k].x + d.x * R, P[k].y + d.y * R, P[k].z + d.z * R, d.x, d.y, d.z) } }
  for (let k = 0; k < n - 1; k++) for (let s = 0; s < seg; s++) { const a = ring[k] + s, b = ring[k] + (s + 1) % seg, c = ring[k + 1] + (s + 1) % seg, d = ring[k + 1] + s; g.i.push(a, b, c, a, c, d) }
  if (bouts) for (const [k, s] of [[0, -1], [n - 1, 1]] as V2[]) for (let q = 1; q < seg - 1; q++) s < 0 ? g.i.push(ring[k], ring[k] + q + 1, ring[k] + q) : g.i.push(ring[k], ring[k] + q, ring[k] + q + 1)
  return g
}
/** Prolonge un polygone (vu de dessus, coordonnées x/z) de y0 à y1. */
export function extrude(poly: V2[], y0: number, y1: number, dessus = true) {
  const g = new Geo(), q = plaque(poly.map(([x, z]) => [x, -z] as V2), [], y0, y1, false); if (!dessus) { q.i = q.i.slice(ShapeUtils.triangulateShape(poly.map(p => new Vector2(...p)), []).length * 3) }
  return g.add(q, new Matrix4().makeRotationX(-Math.PI / 2))
}

// — Volumes sculptés : champs de distance fondus, puis maillage « surface nets ».
export type Champ = (x: number, y: number, z: number) => number
export const fondu = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25 }
export const boule = (c: V3, r: number | V3): Champ => typeof r === 'number' ? (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r : (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.hypot(a, b, d), k1 = Math.hypot(a / r[0], b / r[1], d / r[2]); return k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1 }
export const membre = (a: V3, b: V3, r0: number, r1 = r0): Champ => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz || 1e-9; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / l2)); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (r0 + (r1 - r0) * t) } }
export const pave = (c: V3, h: V3, r = .02): Champ => (x, y, z) => { const a = Math.abs(x - c[0]) - h[0] + r, b = Math.abs(y - c[1]) - h[1] + r, d = Math.abs(z - c[2]) - h[2] + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) + Math.min(Math.max(a, b, d), 0) - r }
export const union = (k: number, ...f: Champ[]): Champ => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = fondu(d, f[i](x, y, z), k); return d }
export function filet(f: Champ, min: V3, max: V3, pas: number) {
  const g = new Geo(), N = [0, 1, 2].map(k => Math.ceil((max[k] - min[k]) / pas) + 1), [nx, ny, nz] = N, v = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), I = (x: number, y: number, z: number) => x + nx * (y + ny * z)
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) v[I(x, y, z)] = f(min[0] + x * pas, min[1] + y * pas, min[2] + z * pas)
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], e = pas * .5
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map(k => v[I(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]); let sx = 0, sy = 0, sz = 0, m = 0
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); sx += (a & 1) + t * ((b & 1) - (a & 1)); sy += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); sz += (a >> 2) + t * ((b >> 2) - (a >> 2)); m++ }
    if (!m) continue; const X = min[0] + (x + sx / m) * pas, Y = min[1] + (y + sy / m) * pas, Z = min[2] + (z + sz / m) * pas, a = f(X + e, Y, Z) - f(X - e, Y, Z), b = f(X, Y + e, Z) - f(X, Y - e, Z), d = f(X, Y, Z + e) - f(X, Y, Z - e), l = Math.hypot(a, b, d) || 1; id[I(x, y, z)] = g.vert(X, Y, Z, a / l, b / l, d / l)
  }
  const face = (a: number, b: number, c: number, d: number, s: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? g.i.push(a, b, c, a, c, d) : g.i.push(a, c, b, a, d, c) }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const s = v[I(x, y, z)] < 0
    if (s !== v[I(x + 1, y, z)] < 0) face(id[I(x, y - 1, z - 1)], id[I(x, y, z - 1)], id[I(x, y, z)], id[I(x, y - 1, z)], s)
    if (s !== v[I(x, y + 1, z)] < 0) face(id[I(x - 1, y, z - 1)], id[I(x - 1, y, z)], id[I(x, y, z)], id[I(x, y, z - 1)], s)
    if (s !== v[I(x, y, z + 1)] < 0) face(id[I(x - 1, y - 1, z)], id[I(x, y - 1, z)], id[I(x, y, z)], id[I(x - 1, y, z)], s) }
  // Orientation : on s'aligne sur le gradient, plus sûr que la convention d'arête.
  for (let k = 0; k < g.i.length; k += 3) { const P = (q: number): V3 => [g.p[g.i[k + q] * 3], g.p[g.i[k + q] * 3 + 1], g.p[g.i[k + q] * 3 + 2]], n = normal(P(0), P(1), P(2)), q = g.i[k] * 3; if (n[0] * g.n[q] + n[1] * g.n[q + 1] + n[2] * g.n[q + 2] < 0) { const t = g.i[k + 1]; g.i[k + 1] = g.i[k + 2]; g.i[k + 2] = t } }
  return g
}

// — Chantier : range la géométrie par matière et par secteur, tient les éléments répétés et la surface d'escalade.
export type Matiere = 'pierre' | 'plomb' | 'verre' | 'bois' | 'bronze' | 'fer' | 'or' | 'ardoise' | 'sculpture'
export interface Serie { mat: Matiere; geo: Geo; m: Matrix4[]; loin?: Geo }
export class Chantier {
  lots = new Map<string, { mat: Matiere; geo: Geo }>(); series = new Map<string, Serie>(); solide = new Geo()
  private pile: Matrix4[] = [new Matrix4()]
  pas = 30
  get M() { return this.pile[this.pile.length - 1] }
  dans(m: Matrix4, f: () => void) { this.pile.push(this.M.clone().multiply(m)); f(); this.pile.pop() }
  pose(mat: Matiere, g: Geo, m?: Matrix4, solide = true) {
    const w = m ? this.M.clone().multiply(m) : this.M; let cx = 0, cz = 0; const n = g.p.length / 3; if (!n) return
    for (let k = 0; k < g.p.length; k += 3) { cx += g.p[k]; cz += g.p[k + 2] } const c = new Vector3(cx / n, 0, cz / n).applyMatrix4(w)
    const cle = `${mat}|${Math.floor(c.x / this.pas)}|${Math.floor(c.z / this.pas)}`; let l = this.lots.get(cle); if (!l) this.lots.set(cle, l = { mat, geo: new Geo() })
    l.geo.add(g, w); if (solide) this.solide.add(g, w)
  }
  /** Élément répété : dessiné par instances. `loin` : maillage allégé, vu de loin et pour l'escalade. */
  serie(nom: string, mat: Matiere, fab: () => Geo, m: Matrix4, solide: boolean | Geo = true, loin?: () => Geo) {
    const w = this.M.clone().multiply(m), cle = `${nom}|${Math.floor(w.elements[12] / 45)}|${Math.floor(w.elements[14] / 30)}`; let s = this.series.get(cle)
    if (!s) this.series.set(cle, s = { mat, geo: this.modele(nom, fab), m: [], loin: loin && this.modele(nom + '~', loin) }); s.m.push(w); if (solide) this.solide.add(solide === true ? s.loin ?? s.geo : solide, w)
  }
  private modeles = new Map<string, Geo>()
  modele(nom: string, fab: () => Geo) { let g = this.modeles.get(nom); if (!g) this.modeles.set(nom, g = fab()); return g }
}
