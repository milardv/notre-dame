// Lecture de captures de mouvement BVH (base CMU, conversion de B. Hahne) : rotations et positions globales de chaque articulation.
import { readFileSync } from 'node:fs'
import { Matrix4, Quaternion, Vector3 } from 'three'
export const ECH = .05644
export function lire(f) {
  const L = readFileSync(f, 'utf8').split(/\r?\n/), J = [], pile = []; let i = 0, n = 0
  for (; i < L.length; i++) { const t = L[i].trim().split(/\s+/); if (t[0] === 'ROOT' || t[0] === 'JOINT') { J.push({ nom: t[1], par: pile.at(-1) ?? -1, o: [0, 0, 0], c: 0, ch: 0 }); pile.push(J.length - 1); i++ } else if (t[0] === 'End') { i++; const o = L[++i].trim().split(/\s+/).slice(1).map(Number); J[pile.at(-1)].bout = o; i++ } else if (t[0] === 'OFFSET') J[pile.at(-1)].o = t.slice(1).map(Number); else if (t[0] === 'CHANNELS') { const j = J[pile.at(-1)]; j.c = n; j.ch = +t[1]; j.noms = t.slice(2); n += +t[1] } else if (t[0] === '}') pile.pop(); else if (t[0] === 'MOTION') break }
  const N = +L[i + 1].split(':')[1], dt = +L[i + 2].split(':')[1], F = L.slice(i + 3, i + 3 + N).map(l => Float32Array.from(l.trim().split(/\s+/), Number)); return { J, F, dt, N: F.length }
}
const m = new Matrix4(), q = new Quaternion(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), A = { X, Y, Z }
export function pose(b, k) { const f = b.F[Math.max(0, Math.min(b.N - 1, k))], Q = [], P = []; b.J.forEach((j, i) => { const r = new Quaternion(), p = new Vector3(...j.o); let c = j.c; for (const n of j.noms) { const v = f[c++]; if (n.endsWith('position')) p[n[0].toLowerCase()] = v; else r.multiply(q.setFromAxisAngle(A[n[0]], v * Math.PI / 180)) } if (j.par >= 0) { p.applyQuaternion(Q[j.par]).add(P[j.par]); r.premultiply(Q[j.par]) } Q[i] = r.clone(); P[i] = p }); return { Q, P } }
void m
