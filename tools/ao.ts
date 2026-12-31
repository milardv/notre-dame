// Visibilité du ciel, cuite dans une grille de 1 m : node tools/ao.ts part/total ; puis node tools/ao.ts fusion total
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { cathedrale } from '../src/cathedrale/index.ts'
const [NX, NY, NZ, X0, Z0] = [156, 100, 104, -12, -40], [A, B] = process.argv.slice(2), I = (x: number, y: number, z: number) => x + NX * (y + NY * z); mkdirSync('raw/ao', { recursive: true })
if (A === 'fusion') {
  let v = new Float32Array(NX * NY * NZ).fill(-1); for (let k = 0; k < +B; k++) { const p = new Float32Array(readFileSync(`raw/ao/${k}.bin`).buffer.slice(0)); p.forEach((q, i) => { if (q >= -.5) v[i] = q }) }
  for (let it = 0; it < 5; it++) { const w = v.slice(); for (let z = 0; z < NZ; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = I(x, y, z); if (v[i] >= 0) continue; let s = 0, n = 0; for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + b, Z = z + c; if (X < 0 || Y < 0 || Z < 0 || X >= NX || Y >= NY || Z >= NZ) continue; const q = v[I(X, Y, Z)]; if (q >= 0) s += q, n++ } if (n) w[i] = s / n } v = w }
  writeFileSync('public/ciel.bin', Uint8Array.from(v, q => q < 0 ? 255 : Math.round(Math.min(1, q) * 255))); console.log('ciel.bin'); process.exit()
}
const k = +A, n = +B, c = cathedrale(), g = new BufferGeometry(), sol = c.solide; g.setAttribute('position', new BufferAttribute(new Float32Array(sol.p), 3)); g.setIndex(new BufferAttribute(new Uint32Array(sol.i), 1)); const src = Uint32Array.from(sol.i), bvh = new MeshBVH(g)
const near = new Uint8Array(NX * NY * NZ), P = sol.p; for (let t = 0; t < src.length; t += 3) { const q = [0, 1, 2].map(j => src[t + j] * 3), lo = [0, 1, 2].map(d => Math.min(P[q[0] + d], P[q[1] + d], P[q[2] + d])), hi = [0, 1, 2].map(d => Math.max(P[q[0] + d], P[q[1] + d], P[q[2] + d]))
  const a = new Vector3(P[q[0]], P[q[0] + 1], P[q[0] + 2]), N = new Vector3(P[q[1]], P[q[1] + 1], P[q[1] + 2]).sub(a).cross(new Vector3(P[q[2]], P[q[2] + 1], P[q[2] + 2]).sub(a)).normalize(), d0 = N.dot(a)
  for (let z = Math.max(0, Math.floor(lo[2] - 1.4 - Z0)); z <= Math.min(NZ - 1, hi[2] + 1.4 - Z0); z++) for (let y = Math.max(0, Math.floor(lo[1] - 1.4)); y <= Math.min(NY - 1, hi[1] + 1.4); y++) for (let x = Math.max(0, Math.floor(lo[0] - 1.4 - X0)); x <= Math.min(NX - 1, hi[0] + 1.4 - X0); x++) if (Math.abs(N.x * (x + X0 + .5) + N.y * (y + .5) + N.z * (z + Z0 + .5) - d0) < 1.6) near[I(x, y, z)] = 1 }
const D: Vector3[] = []; for (let j = 0; j < 36; j++) { const y = (j + .5) / 36, r = Math.sqrt(1 - y * y), a = j * 2.39996; D.push(new Vector3(r * Math.cos(a), y, r * Math.sin(a))) }
const out = new Float32Array(NX * NY * NZ).fill(-1), ray = new Ray(); let m = 0; const t0 = performance.now()
for (let z = k; z < NZ; z += n) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = I(x, y, z); if (!near[i]) { out[i] = 1; continue } let s = 0; ray.origin.set(x + X0 + .5, y + .5, z + Z0 + .5); for (const d of D) { ray.direction.copy(d); if (!bvh.raycastFirst(ray, DoubleSide, 0, 34)) s += .5 + d.y * .5 } out[i] = s < .3 ? -1 : s / 27; m++ }
// Loin des murs : vaut 1, sauf à l'intérieur (cellules closes), corrigé par la dilatation.
writeFileSync(`raw/ao/${k}.bin`, new Uint8Array(out.buffer)); console.log(k, m, 'cellules', Math.round(performance.now() - t0), 'ms')
