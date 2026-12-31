// Pigeons posés sur les corniches et le parvis ; ils s'envolent à l'approche et reviennent.
import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, InstancedMesh, MeshStandardMaterial, Matrix4, Quaternion, Vector3, Group } from 'three'
import { boule, filet, membre, rng, union, type V3 } from '../kit.ts'
import type { Monde } from '../ecureuil/corps.ts'
import { maille } from './ville.ts'
const NIDS: V3[] = [[-14, 0, 9], [-22, 0, -12], [-48, 0, 6], [2, 21.3, 11], [2, 36.4, -2], [14, 45.5, 0], [30, 14.5, -17], [48, 21.7, 11.5], [70, 45.5, 12], [95, 33.1, -9], [120, 11.6, 10], [100, 6.8, 30], [160, 0, 0], [9, 67, -14]]
interface P { nid: number; p: Vector3; d: Vector3; v: Vector3; o: number; vol: number; ph: number; t: number }
export class Pigeons {
  g = new Group(); private c: InstancedMesh; private a: InstancedMesh; private b: InstancedMesh; private l: P[] = []; private al = 0
  constructor(m: Monde) {
    const n = 84, r = rng(8), corps = maille(filet(union(.02, boule([0, .1, 0], [.05, .048, .095]), membre([0, .12, .05], [0, .175, .085], .028, .02), boule([0, .19, .095], [.02, .02, .025]), membre([0, .188, .115], [0, .182, .14], .006, .003), boule([0, .1, -.13], [.03, .012, .06]), membre([.018, .06, 0], [.018, .005, .005], .006, .004), membre([-.018, .06, 0], [-.018, .005, .005], .006, .004)), [-.08, 0, -.21], [.08, .23, .16], .019))
    const co = new Float32Array(corps.attributes.position.count * 3); for (let k = 0; k < co.length / 3; k++) { const y = corps.attributes.position.getY(k), z = corps.attributes.position.getZ(k), t = y > .135 && y < .17 && z > .03 ? [.16, .3, .26] : y > .165 ? [.2, .23, .28] : y < .05 ? [.6, .22, .18] : [.42, .45, .5]; co.set(t, k * 3) } corps.setAttribute('color', new BufferAttribute(co, 3))
    const aile = (s: number) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, .06, 0, 0, -.06, s * .14, 0, .075, s * .15, 0, -.07, s * .3, 0, -.03]), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(Array.from({ length: 5 }, () => [0, 1, 0]).flat()), 3)); g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3]); return g }, ma = new MeshStandardMaterial({ color: 0x747a86, roughness: .8, side: DoubleSide })
    this.c = new InstancedMesh(corps, new MeshStandardMaterial({ vertexColors: true, roughness: .7 }), n); this.a = new InstancedMesh(aile(1), ma, n); this.b = new InstancedMesh(aile(-1), ma, n); for (const x of [this.c, this.a, this.b]) { x.frustumCulled = false; x.instanceMatrix.setUsage(DynamicDrawUsage); this.g.add(x) }
    for (let k = 0; k < n; k++) { const i = k % NIDS.length, q = NIDS[i], p = new Vector3(q[0] + (r() - .5) * 3, q[1] + 2.5, q[2] + (r() - .5) * 3), h = m.rayon(p, new Vector3(0, -1, 0), 8); if (h) p.copy(h.point); else p.y = q[1]; this.l.push({ nid: i, p: p.clone(), d: p, v: new Vector3(), o: r() * 6.28, vol: 0, ph: r() * 9, t: r() * 5 }) }
  }
  private m = new Matrix4(); private q = new Quaternion(); private s = new Vector3(1, 1, 1); private h = new Vector3(0, 1, 0); private z = new Matrix4()
  maj(dt: number, ec: Vector3, t: number, bruit: () => void) {
    this.al -= dt; const peur = new Set<number>(); for (const p of this.l) if (!p.vol && p.p.distanceToSquared(ec) < 6) peur.add(p.nid)
    this.l.forEach((p, k) => {
      if (!p.vol && peur.has(p.nid)) { p.vol = 1; p.t = 7 + (k % 5); p.v.copy(p.p).sub(ec).setY(0).normalize().multiplyScalar(2.5).add(new Vector3(Math.sin(k), 3.6, Math.cos(k * 1.7))); if (this.al < 0) { this.al = 2; bruit() } }
      if (p.vol) { p.t -= dt; const c = NIDS[p.nid], w = new Vector3(); if (p.t > 0) { const a = t * .55 + k * .4; w.set(c[0] + Math.cos(a) * (12 + k % 6), c[1] + 11 + Math.sin(t + k), c[2] + Math.sin(a) * (12 + k % 6)) } else w.copy(p.d); w.sub(p.p); const l = w.length(); if (p.t <= 0 && l < .3) { if (p.d.distanceToSquared(ec) > 14) { p.vol = 0; p.p.copy(p.d) } else p.t = 4 } else { p.v.addScaledVector(w.normalize(), dt * 16); const mv = p.t <= 0 ? Math.min(8, 1 + l * 1.4) : 8; if (p.v.length() > mv) p.v.setLength(mv); p.p.addScaledVector(p.v, dt); p.o = Math.atan2(p.v.x, p.v.z) } }
      const pic = p.vol ? 0 : Math.max(0, Math.sin(t * 1.3 + p.ph) - .75) * 2.4; this.q.setFromAxisAngle(this.h, p.o + (p.vol ? 0 : Math.sin(t * .4 + p.ph) * .8)); this.m.compose(p.p, this.q, this.s); if (pic) this.m.multiply(this.z.makeRotationX(pic)); this.c.setMatrixAt(k, this.m)
      for (const [i, s] of [[this.a, 1], [this.b, -1]] as const) { this.z.makeRotationZ(p.vol ? s * Math.sin(t * 26 + p.ph) * .95 : -s * 1.35); this.z.setPosition(s * .035, .125, p.vol ? 0 : -.03); if (!p.vol) this.z.scale(new Vector3(.45, 1, 1.2)); this.z.premultiply(this.m); i.setMatrixAt(k, this.z) }
    }); for (const x of [this.c, this.a, this.b]) x.instanceMatrix.needsUpdate = true
  }
}
