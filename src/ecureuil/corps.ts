// Déplacement : une petite sphère qui roule sur n'importe quelle surface — sol, mur, voûte, gargouille.
import { BufferAttribute, BufferGeometry, DoubleSide, Quaternion, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { Geo } from '../kit.ts'
import { EAU } from '../monde/ville.ts'

export const R = .055
const HAUT = new Vector3(0, 1, 0)
export class Monde {
  bvh: MeshBVH; private h = { point: new Vector3(), distance: 0, faceIndex: 0 }; private r = new Ray()
  constructor(g: Geo) { const b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(new Float32Array(g.p), 3)); b.setIndex(new BufferAttribute(new Uint32Array(g.i), 1)); this.bvh = new MeshBVH(b, { maxLeafSize: 8 } as never) }
  proche(p: Vector3, max = 1e3) { const g = this.bvh.closestPointToPoint(p, this.h, 0, max); return g && g.distance <= max ? g : null }
  rayon(o: Vector3, d: Vector3, max: number) { this.r.origin.copy(o); this.r.direction.copy(d); return this.bvh.raycastFirst(this.r, DoubleSide, 0, max) }
}
/** Vrai derrière les murs, là où l'écureuil n'a rien à faire. */
export const dedans = ({ x, y, z }: Vector3) => { const a = Math.abs(z); return (x > 21 && x < 61 && ((a < 22.4 && y < 11.9) || (a < 12.8 && y < 21) || (a < 7.9 && y < 32))) || (x > 64 && x < 75.5 && a < 21.4 && y < 31) || (x > 79 && x < 104 && ((a < 21.8 && y < 10.5) || (a < 12.8 && y < 20.5) || (a < 7.9 && y < 32))) }
export interface Commande { dir: Vector3; vite: number; saut: boolean; tenu: boolean; lacher?: boolean; figure?: boolean; voulu?: Vector3 }
export class Corps {
  c = new Vector3(-30, R, 0); n = new Vector3(0, 1, 0); v = new Vector3(); vol = false; plane = false; air = 0; private libre = 0
  /** Lissés, pour l'affichage. */
  nl = new Vector3(0, 1, 0); cl = new Vector3(-30, R, 0); avant = new Vector3(1, 0, 0); tourne = 0; vit = 0
  /** Rotation élémentaire de la dernière étape : la vue subjective la suit. */
  dq = new Quaternion(); private q = new Quaternion(); private a = new Vector3(); private b = new Vector3(); private av = new Vector3()
  saute?: () => void; atterrit?: (f: number) => void; plouf?: () => void
  private m: Monde
  constructor(m: Monde) { this.m = m }
  poser(p: Vector3, face?: Vector3) { this.c.copy(p); const h = this.m.proche(p); if (h) { this.n.copy(p).sub(h.point); if (this.n.lengthSq() < 1e-8) this.n.copy(HAUT); this.n.normalize(); this.c.copy(h.point).addScaledVector(this.n, R) } this.v.set(0, 0, 0); this.vol = false; this.nl.copy(this.n); this.cl.copy(this.c); if (face) this.avant.copy(face); this.avant.addScaledVector(this.n, -this.avant.dot(this.n)).normalize() }
  private trace: Vector3[] = []; retours = 0
  maj(dt: number, k: Commande) {
    // Filet de sécurité : passé par une fente du décor, on ressort quelques mètres plus tôt sur le trajet
    const T = this.trace; if (dedans(this.c)) { this.retours++; T.splice(-5); this.poser(T.at(-1) ?? new Vector3(-34, .1, 3)) } else if (!this.vol && (!T.length || T[T.length - 1].distanceToSquared(this.c) > 1)) { T.push(this.c.clone()); if (T.length > 60) T.shift() }
    this.dq.identity(); const n0 = this.av.copy(this.nl)
    if (!this.vol) {
      const cible = this.a.copy(k.dir).multiplyScalar(k.vite); this.v.lerp(cible, 1 - Math.exp(-(k.vite > 0 ? 11 : 16) * dt)); this.v.addScaledVector(this.n, -this.v.dot(this.n))
      if (k.saut) { const mur = 1 - Math.max(0, this.n.y); this.v.addScaledVector(this.n, 3.5 + mur * .6).addScaledVector(HAUT, 1.1 + mur * 1.4); this.vol = true; this.libre = .1; this.air = 0; this.saute?.() }
      else { const d = this.v.length() * dt, N = Math.max(1, Math.ceil(d / (R * .5))); for (let i = 0; i < N; i++) this.rouler(dt / N) }
    } else {
      this.air += dt; this.libre -= dt; this.plane = k.tenu && this.v.y < 0 && this.air > .25; const h = this.a.set(k.dir.x, 0, k.dir.z); if (h.lengthSq() > 1e-4) { h.normalize(); this.v.addScaledVector(h, (this.plane ? 9 : 6) * dt) } const vh = Math.hypot(this.v.x, this.v.z), mx = this.plane ? 8 : 10; if (vh > mx) { this.v.x *= mx / vh; this.v.z *= mx / vh }
      this.v.y -= 9.81 * dt * (this.v.y > 0 && !k.tenu ? 1.5 : 1); if (this.plane) this.v.y += (-2.6 - this.v.y) * Math.min(1, dt * 5); this.v.y = Math.max(this.v.y, -24)
      const d = this.v.length() * dt, N = Math.max(1, Math.ceil(d / (R * .7))); for (let i = 0; i < N && this.vol; i++) { this.p0.copy(this.c); this.voler(dt / N); if (this.retenir()) this.v.multiplyScalar(-.15) }
      if (this.c.y < EAU + .1) { this.plouf?.(); return }
    }
    // Lissage de la pose affichée
    const cn = this.vol ? this.b.copy(HAUT) : this.n; if (this.nl.dot(cn) < -.98) this.nl.addScaledVector(this.avant, .15).normalize(); this.nl.lerp(cn, 1 - Math.exp(-(this.vol ? 4.5 : 15) * dt)).normalize(); this.dq.setFromUnitVectors(n0, this.nl); this.avant.applyQuaternion(this.dq)
    this.vit = this.v.length(); const f = this.a.copy(this.v).addScaledVector(this.nl, -this.v.dot(this.nl)); let an = 0; if (f.length() > .25) { f.normalize(); an = Math.atan2(this.b.copy(this.avant).cross(f).dot(this.nl), this.avant.dot(f)); this.avant.applyAxisAngle(this.nl, an * (1 - Math.exp(-13 * dt))) } this.tourne += ((Math.abs(an) > .02 ? Math.max(-1, Math.min(1, an * 1.4)) : 0) - this.tourne) * Math.min(1, dt * 9)
    this.avant.addScaledVector(this.nl, -this.avant.dot(this.nl)).normalize(); this.cl.lerp(this.c, 1 - Math.exp(-32 * dt)); if (this.cl.distanceToSquared(this.c) > .04) this.cl.lerp(this.c, .5)
  }
  private voler(dt: number) { this.c.addScaledVector(this.v, dt); const g = this.m.proche(this.c, R * 1.8); if (!g) return; const w = this.b.copy(this.c).sub(g.point), l = w.length() || 1e-6; w.multiplyScalar(1 / l); const vers = -this.v.dot(w); if (l < R * 1.05 && vers < 0 && this.libre <= 0) return; if (l < R * 1.7 && (this.libre <= 0 && vers > 0)) { const f = this.v.length(); this.n.copy(w); this.c.copy(g.point).addScaledVector(w, R); this.v.addScaledVector(w, vers); if (this.v.length() > 9) this.v.setLength(9); this.vol = false; this.plane = false; this.atterrit?.(f) } else if (l < R) this.c.copy(g.point).addScaledVector(w, R)  }
  private p0 = new Vector3(); private seg = new Vector3()
  /** Dans un angle aigu, être repoussé d'une paroi peut faire traverser l'autre : on revient alors au point précédent. */
  private retenir() { const s = this.seg.copy(this.c).sub(this.p0), l = s.length(); if (l < 1e-7) return false; const h = this.m.rayon(this.p0, s.multiplyScalar(1 / l), l + .004); if (!h) return false; this.c.copy(this.p0); return true }
  private rouler(dt: number) { this.p0.copy(this.c); const x = this.n.x, y = this.n.y, z = this.n.z; this.etape(dt); if (this.retenir()) { this.n.set(x, y, z); this.v.multiplyScalar(.5); this.v.addScaledVector(this.n, -this.v.dot(this.n)); this.vol = false } }
  private etape(dt: number) {
    this.c.addScaledVector(this.v, dt)
    for (let k = 0; k < 2; k++) { const g = this.m.proche(this.c, R * 6); if (!g) { this.vol = true; this.libre = 0; this.air = 0; return } const w = this.b.copy(this.c).sub(g.point), l = w.length(); if (l < 1e-6) { w.copy(this.n) } else w.multiplyScalar(1 / l); if (k && l > R * .92) break; if (this.n.dot(w) > -.999) { this.q.setFromUnitVectors(this.n, w); this.v.applyQuaternion(this.q) } this.n.copy(w); this.c.copy(g.point).addScaledVector(w, R) }
  }
}
