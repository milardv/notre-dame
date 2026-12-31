// Démarche, saut, repos assis et queue à ressort. Tout est calculé en repère local (avant +z, haut +y).
import { Quaternion, Vector3 } from 'three'
import { LQ, NQ, OS, V, type Ecureuil } from './modele.ts'

const L = (k: number) => V(OS[k][1]).distanceTo(V(OS[k][2])), X = new Vector3(1, 0, 0)
export interface Etat { v: number; vol: boolean; plane: boolean; pente: number; tourne: number; haut: Vector3; regard: number; regardY: number }
export class Anim {
  phase = 0; assis = 0; repos = 0; t = 0; vol = 0; private e: Ecureuil; private q: Vector3[] = []; private qv: Vector3[] = []; pas?: (f: number) => void; private flex = 0; private galop = 0; private cl = 3; private tr = 0
  constructor(e: Ecureuil) { this.e = e; for (let k = 0; k <= NQ; k++) { this.q.push(new Vector3(0, .078, -.084 - k * LQ)); this.qv.push(new Vector3()) } }
  maj(dt: number, s: Etat) {
    const E = this.e, i = E.i, A = E.a, B = E.b, l = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-k * dt)); this.t += dt; const vit = s.v, bouge = vit > .15 && !s.vol
    this.repos = bouge || s.vol ? 0 : this.repos + dt; this.assis = l(this.assis, this.repos > 1.4 && s.pente < .5 ? 1 : 0, this.repos > 0 ? 3.2 : 16); this.vol = l(this.vol, s.vol ? 1 : 0, 14); this.galop = l(this.galop, vit > 2.6 ? 1 : 0, 7); this.tr = l(this.tr, s.tourne, 8)
    const foulee = .16 + Math.min(.36, vit * .05), p0 = this.phase; if (bouge) this.phase += dt * Math.min(vit / foulee, 7.5); const p = this.phase, amp = Math.min(1, vit / 2) * (1 - this.vol), G = this.galop, TP = Math.PI * 2
    if (Math.floor(p * 2) !== Math.floor(p0 * 2) && bouge) this.pas?.(vit)
    // Colonne : le galop plie et détend le dos ; l'assise redresse le buste
    this.flex = G * amp * Math.sin(p * TP + .4); const f = this.flex, bond = G * amp * (.014 * Math.max(0, Math.sin(p * TP + 1.2))) + (1 - G) * amp * .003 * Math.sin(p * TP * 2), S = this.assis, resp = Math.sin(this.t * 7) * .0012 * (1 + S)
    const bas = new Vector3(0, .066 + bond + resp - S * .012 + this.vol * .004, -.058 - .012 * f - S * .004), incl = .22 - f * .55 + S * 1.12, tri = (o: Vector3, a: number, n: number, y = 0) => new Vector3(Math.sin(y) * n * Math.cos(a), Math.sin(a) * n, Math.cos(y) * n * Math.cos(a)).add(o)
    const mil = tri(bas, incl, .0515, this.tr * .12), poi = tri(mil, -.15 + f * .5 + S * 1.2 - this.vol * .1, .0546, this.tr * .3), cou = tri(poi, .66 - f * .15 + S * .55, .0485, this.tr * .5)
    const set = (k: number, a: Vector3, b: Vector3) => { A[k].copy(a); B[k].copy(b) }; set(i.bassin, bas, mil); set(i.dos, mil, poi); set(i.cou, poi, cou)
    const ry = this.tr * .5 + s.regard * .6 + S * Math.sin(this.t * .7) * .35 * (Math.sin(this.t * .31) > 0 ? 1 : .2), rx = .24 - S * .22 - this.vol * .1 + s.regardY * .5 + (S > .5 ? Math.max(0, Math.sin(this.t * 1.1)) * .06 : 0); set(i.tete, cou, tri(cou, rx, .0422, ry))
    // Pattes : cible au sol, cinématique inverse à deux segments
    for (const [sx, n] of [[-1, 'G'], [1, 'D']] as const) {
      const cyc = (d: number) => { const u = ((p + d) % 1 + 1) % 1; return u < .55 ? [1 - u / .55 * 2, 0] : [-1 + (u - .55) / .45 * 2, Math.sin((u - .55) / .45 * Math.PI)] }, pg = sx < 0 ? 0 : .08, av = cyc(G > .5 ? pg : sx < 0 ? 0 : .5), ar = cyc(G > .5 ? .5 + pg * .5 : sx < 0 ? .5 : 0), port = Math.min(.05, foulee * .16) * amp
      const ep = new Vector3(sx * .023, -.012, .002).add(poi), ha = new Vector3(sx * .024, -.008, .006).add(bas), m = new Vector3(sx * .027, .009 + av[1] * .022 * amp, poi.z + .01 + av[0] * port * 1.1), q = new Vector3(sx * .036, .013 + ar[1] * .02 * amp, bas.z + .004 + ar[0] * port * 1.15)
      m.lerp(new Vector3(sx * .011, poi.y - .018 + Math.sin(this.t * 9) * .0012 * S, poi.z + .032), S); q.lerp(new Vector3(sx * .038, .012, bas.z + .008), S)
      m.lerp(new Vector3(sx * (s.plane ? .075 : .036), poi.y - (s.plane ? .012 : .02), poi.z + (s.plane ? .018 : .045)), this.vol); q.lerp(new Vector3(sx * (s.plane ? .08 : .04), bas.y - (s.plane ? .008 : .02), bas.z - (s.plane ? .025 : .055)), this.vol)
      const ik = (o: Vector3, c: Vector3, l1: number, l2: number, pole: Vector3) => { const d = c.clone().sub(o); let D = d.length(); const mx = (l1 + l2) * .995; if (D > mx) { d.multiplyScalar(mx / D); D = mx; c.copy(o).add(d) } const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); d.normalize(); const e = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return o.clone().addScaledVector(d, a).addScaledVector(e, h) }
      const c1 = ik(ep, m, L(i['bras' + n]), L(i['avb' + n]), new Vector3(sx * .35, 0, -1)); set(i['bras' + n], ep, c1); set(i['avb' + n], c1, m); set(i['main' + n], m, m.clone().add(new Vector3(0, -.005 - av[1] * .008 - S * .008, .0175)))
      const c2 = ik(ha, q, L(i['cuisse' + n]), L(i['jambe' + n]), new Vector3(sx * .55, .25, 1)); set(i['cuisse' + n], ha, c2); set(i['jambe' + n], c2, q); set(i['pied' + n], q, q.clone().add(new Vector3(sx * .003, -.009 - this.vol * .02 + ar[1] * -.012, this.vol > .5 ? -.02 : .037)))
    }
    // Queue : une courbe de repos, suivie avec inertie
    const h = s.haut, base = new Vector3(0, .008, -.026).add(bas); let a = Math.PI - .35 - S * .5 + this.vol * .3, o = base.clone(); this.q[0].copy(base)
    for (let k = 1; k <= NQ; k++) { const u = k / NQ, cb = S * (u < .62 ? -.36 : .5) + (1 - S) * (1 - this.vol) * (u < .5 ? -.1 + .05 * f : .1) + this.vol * .02; a += cb; const w = Math.sin(this.t * (bouge ? 9 : 2.1) - k * .6) * (bouge ? .05 : .09) * u; o = new Vector3(Math.sin(w - this.tr * u * .8) * LQ, Math.sin(a) * LQ, Math.cos(a) * LQ).add(o)
      const c = this.q[k], v = this.qv[k], raide = 150 - 90 * u; v.addScaledVector(o.clone().sub(c), raide * dt * 2.2).addScaledVector(h, -.25 * dt * u * (1 - S)); v.z -= Math.min(vit, 9) * dt * .22 * u; if (this.vol > .5) v.addScaledVector(h, dt * 1.6 * u); v.multiplyScalar(Math.exp(-13 * dt)); c.addScaledVector(v, dt); const d = c.clone().sub(this.q[k - 1]); if (c.y < .02 && !s.vol) c.y = .02; c.copy(this.q[k - 1]).addScaledVector(d.normalize(), LQ) }
    for (let k = 0; k < NQ; k++) set(i['q' + k], this.q[k], this.q[k + 1])
    this.cl -= dt; E.cligner(this.cl < .12 ? .12 : 1); if (this.cl < 0) this.cl = 2 + Math.random() * 4
    void Quaternion; void X; E.poser()
  }
}
