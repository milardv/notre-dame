// Animation de l'adolescent : captures de mouvement fondues entre elles, puis mains et pieds posés sur la vraie pierre.
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Monde } from '../ecureuil/corps.ts'
import type { Ado, Geste } from './corps.ts'
import type { Modele } from './modele.ts'
import { phase } from './parcours.ts'
import { Prise, degager } from './appuis.ts'
import { ASSISE, jointMontant } from '../pierre.ts'
import { Drap } from './drap.ts'
import { CAP, Globale, HB, I, NB, PAR, Pose } from './squelette.ts'

type Cle = number[]
/** Interpolation douce entre poses clés ; premier nombre : instant. */
const cle = (K: Cle[], t: number) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), w = u * u * (3 - 2 * u); return a.map((x, k) => x + (b[k] - x) * w) }
interface Clip { nom: string; n: number; d: number; b: number; v: number; o: number }
export class Gestes {
  clips: Record<string, Clip> = {}; private a: Int16Array; private q = new Quaternion(); private p = new Vector3()
  constructor(b: ArrayBuffer) { const n = new DataView(b).getUint32(0, true); for (const c of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Clip[]) this.clips[c.nom] = c; this.a = new Int16Array(b.slice(4 + n)) }
  /** Pose d'un geste à l'instant t (secondes). */
  lire(nom: string, t: number, o: Pose) {
    const c = this.clips[nom], x = c.b ? ((t / c.d) % 1 + 1) % 1 * c.n : Math.max(0, Math.min(1, t / c.d)) * (c.n - 1), i = Math.min(c.n - 1, Math.floor(x)), j = c.b ? (i + 1) % c.n : Math.min(c.n - 1, i + 1), u = x - i, L = 3 + CAP.length * 4, A = this.a, k0 = c.o + i * L, k1 = c.o + j * L
    o.p.set(A[k0], A[k0 + 1], A[k0 + 2]).lerp(this.p.set(A[k1], A[k1 + 1], A[k1 + 2]), u).divideScalar(8000); CAP.forEach((os, m) => { const a = k0 + 3 + m * 4, b = k1 + 3 + m * 4; o.q[os].set(A[a], A[a + 1], A[a + 2], A[a + 3]).normalize().slerp(this.q.set(A[b], A[b + 1], A[b + 2], A[b + 3]).normalize(), u) }); return o
  }
}
const H = ['clavG', 'brasG', 'avbG', 'mainG', 'clavD', 'brasD', 'avbD', 'mainD'].map(n => I[n]), V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), lis = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }, bor = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), M = new Matrix4()
const base = (x: Vector3, y: Vector3, q: Quaternion) => { const X = x.clone().normalize(), Z = V().crossVectors(X, y).normalize(), Y = V().crossVectors(Z, X); return q.setFromRotationMatrix(M.makeBasis(X, Y, Z)) }
const NOMSF: Record<string, string> = { arriere: 'Salto arrière', avant: 'Salto avant', cote: 'Salto costal', 'cote-': 'Salto costal', vrille: 'Vrille', roue: 'Roue', saut_main: 'Saut de mains' }
export class Mouvement {
  private drap = new Drap()
  pose = new Pose(); private A = new Pose(); private B = new Pose(); private dep = new Pose(); g = new Globale(); private m: Modele; private ge: Gestes; private w: Monde; private reliefs?: Monde; phase = 0; t = 0; private etat = ''; private te = 0; private fondu = 1; private dfondu = .2
  private action: { nom: string; t: number; v: number; f: number } | null = null; private suite = ''; private figure: { nom: string; t: number; d: number; s: number } | null = null; tour = 0; private ecr = 0; private vecr = 0; private hanche = 0; private pr: Prise[]; private dernier = -1; private avance = 0; private enBond = false; private poids = 0; private repos = 0; private poing = [.4, .4]; private poing2 = [.4, .4]; private saut = 'bond'; private ap = [0, 0]; private rx = 0; private ry = 0; private bal = 0; pas?: (v: number, mur: boolean) => void; prise?: (p: Vector3, n: Vector3) => void; titre?: (s: string) => void; oeil = new Vector3(); private libreT = 0; private miroir = false; private vb = V(); private ov = V()
  constructor(m: Modele, ge: Gestes, w: Monde, reliefs?: Monde) { this.reliefs = reliefs; this.m = m; this.ge = ge; this.w = w; this.pr = [new Prise(1, false), new Prise(-1, false), new Prise(1, true), new Prise(-1, true)] }
  /** Branche les événements du corps sur les gestes. */
  ecoute(c: Ado) {
    c.saute = g => { this.action = null; this.figure = null; this.saut = g === 'course' ? (c.vit > 6 ? 'grandbond' : 'bond') : g === 'place' ? 'detente' : g === 'mur' ? 'mur' : 'bord'; if (g === 'mur') this.lancer('arriere', c); if (g === 'prise') this.saut = 'prise' }
    c.figure = n => { if (n === 'roue' || n === 'saut_main') { this.action = { nom: n, t: n === 'roue' ? .25 : .35, v: n === 'roue' ? 1.75 : 1.6, f: n === 'roue' ? 1.85 : 2.0 }; this.titre?.(NOMSF[n]) } else this.lancer(n, c) }
    c.franchit = () => {
      this.action = null; this.figure = null; this.contacts = 0
      this.appels[0].copy(this.g.P[I.piedG]).applyQuaternion(c.qr).add(c.pr)
      this.appels[1].copy(this.g.P[I.piedD]).applyQuaternion(c.qr).add(c.pr)
    }
    const b = c.atterrit; c.atterrit = (f, r) => { b?.(f, r); this.figure = null; this.tour = 0; this.vecr -= Math.min(5.5, .9 + f * .45); if (r === 'precision') this.action = { nom: 'detente', t: .82, v: .95, f: 1.12 }; else if (r === 'pliee') this.action = { nom: 'reception', t: .42, v: 1.35, f: 1.7 }; else if (r === 'roulade') this.action = { nom: 'roulade', t: .32, v: 1.3, f: 1.45 }; else if (r === 'chute') { const ar = this.miroir = !this.miroir; this.action = ar ? { nom: 'chute_ar', t: .42, v: 1.5, f: 1.0 } : { nom: 'chute_av', t: .72, v: 1.2, f: 1.3 }; this.suite = ar ? 'releve_ar' : 'releve_av' } }
  }
  private lancer(n: string, c: Ado) { const nom = n.replace('-', ''); this.figure = { nom, t: 0, d: nom === 'avant' ? .72 : nom === 'arriere' ? .8 : nom === 'vrille' ? .85 : .72, s: n.endsWith('-') ? -1 : 1 }; this.titre?.(NOMSF[n]); void c }
  private os(k: number, x: number, y: number, z: number, p = this.pose) { p.q[k].multiply(new Quaternion().setFromAxisAngle(V(1), x)).multiply(new Quaternion().setFromAxisAngle(V(0, 1), y)).multiply(new Quaternion().setFromAxisAngle(V(0, 0, 1), z)) }
  /** Pose fabriquée : angles globaux simples à partir du repos, bras le long du corps. */
  private neutre(o: Pose) { for (const q of o.q) q.identity(); o.p.set(0, HB, 0); this.os(I.brasG, 0, 0, -1.3, o); this.os(I.brasD, 0, 0, 1.3, o); this.os(I.avbG, 0, -.3, 0, o); this.os(I.avbD, 0, .3, 0, o); return o }
  private local(p: Vector3, c: Ado, o = V()) { return o.copy(p).sub(c.pr).applyQuaternion(this.qi) } private qi = new Quaternion()
  /** Cinématique inverse à deux segments, en repère du personnage ; `bout` : orientation finale. */
  private ik(k1: number, k2: number, k3: number, cible: Vector3, pole: Vector3, w: number, bout?: Quaternion, paroi?: { n: Vector3; p: Vector3; marge: number }) {
    if (w < .01) return; const G = this.g, a = G.P[k1], b = G.P[k2], c = G.P[k3], l1 = a.distanceTo(b), l2 = b.distanceTo(c), t = c.clone().lerp(cible, w), d = t.clone().sub(a); let D = d.length(); const mx = (l1 + l2) * .998, mn = Math.abs(l1 - l2) * 1.2 + .03; if (D > mx) { d.multiplyScalar(mx / D); D = mx } else if (D < mn) { d.setLength(mn); D = mn } t.copy(a).add(d); d.normalize()
    const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x))
    const e = pole.clone().addScaledVector(d, -pole.dot(d)).normalize()
    if (w < 1) {
      // Transporter le plan de flexion de la pose source vers le nouvel axe.
      // Reprojeter directement son genou peut l'inverser à mi-fondu.
      const avant = c.clone().sub(a).normalize(), ancien = b.clone().sub(a)
      ancien.addScaledVector(avant, -ancien.dot(avant))
      if (ancien.lengthSq() > 1e-6) {
        ancien.normalize().applyQuaternion(new Quaternion().setFromUnitVectors(avant, d))
        const angle = Math.atan2(d.dot(V().crossVectors(ancien, e)), ancien.dot(e))
        e.copy(ancien).applyAxisAngle(d, angle * w)
      }
    }
    const centre = a.clone().addScaledVector(d, x)
    if (paroi) degager(d, e, paroi.n, centre.clone().sub(paroi.p).dot(paroi.n) - paroi.marge, h)
    const b2 = centre.addScaledVector(e, h), r1 = new Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(), b2.clone().sub(a).normalize()), q1 = r1.clone().multiply(G.Q[k1]), c2 = c.clone().sub(b).applyQuaternion(r1).normalize(), r2 = new Quaternion().setFromUnitVectors(c2, t.clone().sub(b2).normalize()), q2 = r2.multiply(r1).multiply(G.Q[k2]), q3 = bout ? G.Q[k3].clone().slerp(bout, w) : G.Q[k3].clone()
    const P = this.pose.q; P[k1].copy(G.Q[PAR[k1]]).invert().multiply(q1); P[k2].copy(q1).invert().multiply(q2); P[k3].copy(q2).invert().multiply(q3); G.P[k2].copy(b2); G.P[k3].copy(t); G.Q[k1].copy(q1); G.Q[k2].copy(q2); G.Q[k3].copy(q3)
  }
  private changer(e: string, f: number) { if (this.etat === e) return; this.dep.copier(this.pose); this.etat = e; this.te = 0; this.fondu = 0; this.dfondu = f }
  maj(dt: number, c: Ado, regard: Vector3) {
    this.t += dt; this.te += dt; this.qi.copy(c.qr).invert(); const P = this.pose, L = this.ge, ac = this.action; let poing = .35, ikPieds = 0, vol = false; const v = c.vit
    if (ac) { ac.t += dt * ac.v * (this.suite === '' && ac.nom.startsWith('releve') && c.ordre.lengthSq() > .1 ? 1.35 : 1); const libre = c.mode === 'sol' && !c.bloque; if (ac.t >= ac.f || c.mode === 'vol' || c.mode === 'mur' || c.mode === 'geste' || libre && c.ordre.lengthSq() > .1 && !ac.nom.startsWith('chute')) { this.action = null; if (this.suite && c.mode === 'ko') { this.action = { nom: this.suite, t: this.suite === 'releve_ar' ? .5 : .3, v: this.suite === 'releve_ar' ? 1.75 : 1.5, f: this.suite === 'releve_ar' ? 4.1 : 3.4 }; this.suite = '' } } } if (c.mode !== 'ko') this.suite = ''
    const a = this.action
    // — Pose de base —
    if (a) { this.changer(a.nom, a.nom.startsWith('releve') ? .3 : .1); L.lire(a.nom, a.t, P); ikPieds = a.nom === 'reception' || a.nom === 'detente' ? .8 : 0; if (a.nom === 'detente') { P.p.y = HB - .2 * Math.sin(bor((a.t - .78) / .34) * Math.PI) } poing = .3 }
    else if (c.mode === 'geste') {
      const g = c.geste!
      this.changer('geste' + g.nom, g.nom === 'retablir' ? .23 : .105)
      this.franchir(c, g, P); poing = .07
    }
    else if (c.mode === 'vol') { vol = true; this.enLair(dt, c, P); poing = .3 }
    else if (c.mode === 'mur' && !c.courtMur) { this.changer('grimpe', .25); this.grimpe(dt, c, P); poing = .75 }
    else { const m = c.mode === 'mur'; this.changer(m ? 'mur' : 'sol', this.etat === 'grimpe' ? .38 : .2); this.locomotion(dt, c, P, m); if (!m && c.hisse < .75) { const u = 1 - lis((c.hisse - .15) / .6); this.ge.lire('accroupi', .35, this.A); P.vers(this.A, u * .85); this.os(I.cuisseD, -.75 * u, 0, 0); this.os(I.tibiaD, .7 * u, 0, 0); this.os(I.torse, .35 * u, 0, 0); P.p.y -= .16 * u } ikPieds = m ? 0 : 1; poing = .35 + bor((v - 2) / 4) * .5 }
    if (!vol) { this.tour = 0; if (this.figure && c.mode !== 'vol') this.figure = null }
    // Fondu depuis la pose affichée au changement d'état
    if (this.fondu < 1) { this.fondu = Math.min(1, this.fondu + dt / this.dfondu); const s = lis(this.fondu); this.B.copier(P); P.copier(this.dep).vers(this.B, s) }
    // Amorti des réceptions : un ressort abaisse le bassin, les jambes plient
    this.vecr += (-this.ecr * 190 - this.vecr * 21) * dt; this.ecr = bor(this.ecr + this.vecr * dt, -.34, .06); if (c.mode === 'sol' && !a) P.p.y += this.ecr; else if (c.mode !== 'sol') this.ecr *= .9
    // Le buste passe au-dessus du rebord avant la résolution des appuis.
    // Le faire après déplacerait les deux poignets avec les épaules.
    if (c.mode === 'sol' && c.hisse < .5 && !a) {
      const k = Math.sin(c.hisse / .5 * Math.PI)
      this.os(I.torse, .23 * k, 0, 0); this.os(I.poitrine, .12 * k, 0, 0)
    }
    // Buste et regard
    if (c.mode === 'sol' && !a) { this.os(I.torse, bor(v / 7) * .05, 0, c.tourne * -.1); if (c.plafond < 1.62) P.p.y -= Math.max(0, 1.5 - c.plafond) * .55 }
    const r = V().copy(regard).applyQuaternion(this.qi), my = Math.atan2(r.x, r.z), mp = -Math.asin(bor(r.y, -1, 1)), ok = c.mode === 'sol' && !a && Math.abs(my) < 2.2, gx = c.mur ? this.vb.x : ok ? bor(my, -1.05, 1.05) : 0, gy = c.mur ? this.vb.y : ok ? bor(mp, -.55, .6) : 0, kr = 1 - Math.exp(-5 * dt); this.ry += (gx - this.ry) * kr; this.rx += (gy - this.rx) * kr; if (!a) { this.os(I.cou, this.rx * .4, this.ry * .4, 0); this.os(I.tete, this.rx * .5, this.ry * .55, 0) } this.m.regarder(bor(this.ry * .3, -.35, .35), bor(-this.rx * .3, -.2, .2))
    this.g.de(P)
    if (ikPieds && this.fondu > .3) this.pieds(dt, c, ikPieds); else this.hanche *= .85
    if (c.courtMur) this.courseMurale(c, dt)
    // Mains et pieds sur la pierre
    this.poids += ((c.mode === 'mur' && !c.courtMur ? 1 : c.mode === 'sol' && c.hisse < .42 ? 1 - lis(c.hisse / .42) : 0) - this.poids) * (1 - Math.exp(-(c.mode === 'mur' ? 13 : 16) * dt)); if (this.poids > .02 && !c.courtMur && (c.mur || c.mode === 'sol') && !a) this.membres(c, this.poids); if (c.mode === 'geste') this.appui(c, c.geste!)
    // Doigts
    for (const [k, n, s] of [[0, 'G', -1], [1, 'D', 1]] as const) {
      const grimpe = (c.mode === 'mur' && !c.courtMur || c.mode === 'sol' && c.hisse < .3) && !a
      const libre = grimpe && this.quelle === -s
      const [f1, f2] = libre ? [.17, .24] : grimpe ? this.doigts(this.pr[k]) : [poing * 1.35, poing * 1.5]
      const kf = 1 - Math.exp(-(grimpe ? 30 : 14) * dt)
      this.poing[k] += (f1 - this.poing[k]) * kf
      this.poing2[k] += (f2 - this.poing2[k]) * kf
      const f = this.poing[k]
      P.q[I['doigtA' + n]].setFromAxisAngle(V(0, 0, 1), s * f)
      P.q[I['doigtB' + n]].setFromAxisAngle(V(0, 0, 1), s * this.poing2[k])
      P.q[I['pouce' + n]].setFromAxisAngle(V(0, 1), s * f * -.42)
    }
    if (c.mode === 'sol') c.piedAppel = this.g.P[I.piedG].z > this.g.P[I.piedD].z ? 1 : -1
    else if (c.mur) c.piedAppel = this.g.P[I.piedG].y > this.g.P[I.piedD].y ? 1 : -1
    this.m.appliquer(P); this.g.de(P); this.drap.maj(dt, this.g, c.pr, c.qr); this.oeil.set(0, .075, .1).applyQuaternion(this.g.Q[I.tete]).add(this.g.P[I.tete]).applyQuaternion(c.qr).add(c.pr); if (c.mode === 'mur' && !c.courtMur) this.oeil.addScaledVector(c.nl, .16 * this.poids).addScaledVector(c.haut(), .03); void NB
  }
  private locomotion(dt: number, c: Ado, P: Pose, mur: boolean) {
    const v = c.vit, L = this.ge
    if (mur) {
      if (!this.te) {
        this.phase = c.nl.clone().applyQuaternion(this.qi).x < 0 ? 0 : .5
        this.foulees.fill(null)
      }
      this.cycle = bor(2.28 / v, .395, .61)
      this.phase += dt / this.cycle
      L.lire('course', this.phase * L.clips.course.d, P)
      this.os(I.torse, .1, 0, 0)
      this.vb.set(0, 0, 0)
      return
    }
    if (v < .25) { this.repos += dt; if (c.etroit || c.bord > .02) { L.lire('equilibre', this.t, P); return } const k = this.repos % 17; if (k > 9 && k < 13.9) { const u = Math.min(lis((k - 9) / .6), lis((13.9 - k) / .6)); L.lire('repos', this.t, P); L.lire('attente', k - 9, this.A); P.vers(this.A, u) } else L.lire('repos', this.t, P); if (c.plafond < 1.62) { L.lire('accroupi', .3, this.A); P.vers(this.A, .9) } return } this.repos = 0
    const S: [string, number][] = c.plafond < 1.62 ? [['accroupi', .9], ['accroupi', 9]] : [['marche', 1.35], ['trot', 3.3], ['course', 5.1], ['sprint', 7]]; let i = 0; while (i < S.length - 2 && v > S[i + 1][1]) i++; const u = bor((v - S[i][1]) / (S[i + 1][1] - S[i][1])), a = L.clips[S[i][0]], b = L.clips[S[i + 1][0]], cad = (1 / a.d) * (1 - u) + (1 / b.d) * u, pv = a.v * (1 - u) + b.v * u, p0 = this.phase; this.phase += dt * cad * bor(v / pv, .55, 1.55); if (Math.floor(this.phase * 2) !== Math.floor(p0 * 2)) this.pas?.(v, false)
    // Les captures ne commencent pas sur le même pied. Aligner la pose
    // du gauche avant de mélanger course et sprint.
    const temps = (clip: Clip) => (this.phase + (clip.nom === 'sprint' ? -.23 : clip.nom === 'trot' ? .05 : 0)) * clip.d
    L.lire(a.nom, temps(a), P); L.lire(b.nom, temps(b), this.A); P.vers(this.A, u); if (v < 1.1 && !mur) { L.lire('repos', this.t, this.A); P.vers(this.A, 1 - bor((v - .25) / .85)) }
  }
  private cycle = .5
  private foulees: (Vector3 | null)[] = [null, null]
  /** Le corps avance le long du mur tandis que la semelle en charge
   * reste au même point. La chaussure pivote à plat sur la façade. */
  private courseMurale(c: Ado, dt: number) {
    const ext = c.nl.clone().applyQuaternion(this.qi), vers = c.v.clone().normalize()
    const plan = this.local(c.c, c).addScaledVector(ext, -.28)
    const sol = { n: ext, p: plan, marge: .095 }
    const axe = V().crossVectors(c.nl, vers).applyQuaternion(this.qi)
    const chaussure = base(axe, ext, new Quaternion())
    for (const [j, n, s] of [[0, 'G', 1], [1, 'D', -1]] as const) {
      const t = (this.phase + 1.12 - j * .5) % 1 - .12
      const w = lis((t + .12) / .12) * lis((.355 - t) / .15)
      if (t > .355) this.foulees[j] = null
      else if (!this.foulees[j]) {
        const o = c.c.clone().addScaledVector(vers, (.11 - t) * c.vit * this.cycle)
        o.addScaledVector(c.nl, .19).y -= .11 + .105 * s * Math.sign(ext.x)
        const r = this.w.rayon(o, c.nl.clone().negate(), .8)
        if (r) this.foulees[j] = r.point.clone().addScaledVector(c.nl, .095)
      }
      if (t >= 0 && t < dt / this.cycle && this.foulees[j]) this.pas?.(c.vit, true)
      const pied = I['pied' + n], ancre = this.foulees[j], cible = this.g.P[pied].clone()
      const charge = ancre ? w : 0
      if (ancre) cible.lerp(this.local(ancre, c), charge)
      const distance = cible.clone().sub(plan).dot(ext)
      const libre = .22 - .125 * charge
      cible.addScaledVector(ext, Math.max(0, libre - distance))
      const q = this.g.Q[pied].clone().slerp(chaussure, charge)
      this.ik(I['cuisse' + n], I['tibia' + n], pied, cible, V(s * .32, .16, 1), 1, q, sol)
      const main = I['main' + n], paume = this.g.P[main].clone()
      const d = paume.clone().sub(plan).dot(ext)
      if (d < .16) {
        paume.addScaledVector(ext, .16 - d)
        this.ik(I['bras' + n], I['avb' + n], main, paume, V(s * .57, -.94, -.48), 1, undefined, sol)
      }
    }
  }
  private enLair(dt: number, c: Ado, P: Pose) {
    const f = this.figure, vy = c.v.y; if (f) { f.t += dt / f.d; const u = Math.min(1, f.t); this.changer('fig' + f.nom + f.s, .09)
      if (f.nom === 'avant') { // salto avant groupé
        this.neutre(P); const g = Math.sin(bor(u * 1.15) * Math.PI) ** .6; for (const [n, s] of [['G', 1], ['D', -1]] as const) { this.os(I['cuisse' + n], -2.1 * g - .25, 0, s * .12, P); this.os(I['tibia' + n], 2.2 * g + .4, 0, 0, P); P.q[I['bras' + n]].identity(); this.os(I['bras' + n], 0, s * (-1.0 * g - .35), s * (-.85 * g + .5 * (1 - g)), P); this.os(I['avb' + n], 0, s * -1.2 * g, 0, P) } this.os(I.torse, .5 * g, 0, 0, P); this.os(I.poitrine, .4 * g, 0, 0, P); this.os(I.cou, .4 * g, 0, 0, P); this.tour = lis(u) * Math.PI * 2; P.q[0].setFromAxisAngle(V(1), this.tour); P.p.set(0, HB, 0) }
      else { const cl = this.ge.clips[f.nom], z: Record<string, [number, number]> = { arriere: [.12, .92], cote: [.22, .78], vrille: [.12, .8] }, [a, b] = z[f.nom]; this.ge.lire(f.nom, (a + (b - a) * u) * cl.d, P); if (f.s < 0) miroir(P); this.tour = f.nom === 'arriere' ? -lis(u) * Math.PI * 2 : 0; P.p.set(0, HB, 0) }
      if (f.t >= 1) { this.figure = null; this.tour = 0; this.saut = 'bord' } return }
    if (c.approche > 0) {
      // Appel du passe-muraille. La jambe qui monte amortira le choc,
      // l'autre achève sa poussée au sol. Le bras opposé cherche la prise.
      this.changer('appelMur', .105)
      this.neutre(P)
      const u = lis(c.air / .15), cote = c.piedAppel
      P.p.set(-cote * .037, HB - .055 * u, -.09 * u)
      this.os(0, -.13, cote * .24, 0)
      this.os(I.torse, .21, -cote * .38, 0)
      this.os(I.cou, -.33, 0, 0)
      for (const [n, z] of [['G', 1], ['D', -1]] as const) {
        const appel = z === cote
        this.os(I['cuisse' + n], appel ? -1.5 - .44 * u : .32, 0, z * (appel ? .44 : .07))
        this.os(I['tibia' + n], appel ? 1.53 + .46 * u : .52, 0, 0)
        this.os(I['pied' + n], appel ? .2 : .48, 0, 0)
        P.q[I['bras' + n]].identity()
        this.os(I['bras' + n], 0, -z * (appel ? .09 : 1.04), z * (appel ? -.75 : .44 + .34 * u))
        this.os(I['avb' + n], 0, -z * (appel ? 1.21 : .52), 0)
      }
      return
    }
    // Longue chute : les bras moulinent, les jambes pédalent
    if (vy < -8.5 || this.etat === 'chute' && vy < -6) { this.changer('chute', .35); this.neutre(P); const t = this.t * 7.5, k = bor((-vy - 7) / 9, .35, 1); for (const [n, s, d] of [['G', 1, 0], ['D', -1, 2.3]] as const) { P.q[I['bras' + n]].identity(); this.os(I['bras' + n], 0, s * (Math.cos(t + d) * .75 * k), s * (.35 + Math.sin(t + d) * .7 * k), P); this.os(I['avb' + n], 0, s * (-.55 - .3 * Math.sin(t + d)), 0, P); this.os(I['cuisse' + n], -.65 - Math.sin(t * .72 + d * 1.36) * .5 * k, 0, s * .16, P); this.os(I['tibia' + n], .85 + Math.cos(t * .72 + d * 1.36) * .4 * k, 0, 0, P) } this.os(0, .22 + .08 * Math.sin(this.t * 3), 0, .07 * Math.sin(this.t * 4.3), P); this.os(I.torse, -.12, .12 * Math.sin(t), 0, P); return }
    // Saut : la capture avance jusqu'à la suspension, puis se cale sur la distance au sol
    // Saut de bras : face au mur, les pieds partent devant pour encaisser, les bras cherchent l'arête
    const mur = vy < 3 && c.ordre.lengthSq() > .1 && c.air > .12 ? this.w.rayon(c.c.clone().addScaledVector(V(0, 1), .7), V(c.v.x, 0, c.v.z).normalize(), 1.5) : null; if (mur && Math.hypot(c.v.x, c.v.z) > 1) { this.changer('chat', .16); this.neutre(P); const u = 1 - bor((mur.distance - .4) / 1.1); this.os(0, -.22 * u, 0, 0, P); for (const [n, s] of [['G', 1], ['D', -1]] as const) { this.os(I['cuisse' + n], -.9 - .75 * u, 0, s * .1, P); this.os(I['tibia' + n], .75 + .35 * u - (s > 0 ? .15 : 0), 0, 0, P); P.q[I['bras' + n]].identity(); this.os(I['bras' + n], 0, s * -1.25, s * (.25 + .5 * u), P); this.os(I['avb' + n], 0, s * -.35, 0, P) } this.os(I.torse, .22, 0, 0, P); this.os(I.cou, -.2, 0, 0, P); return }
    const Z: Record<string, [string, number, number, number]> = { bond: ['bond', .1, .34, .56], grandbond: ['grandbond', .12, .34, .66], detente: ['detente', .22, .5, .82], bord: ['franchir', .34, .5, .64], mur: ['detente', .3, .5, .82], prise: ['detente', .3, .5, .82] }, [n, a, b, d] = Z[this.saut] ?? Z.bond; this.changer('saut' + n, .1); if (this.te <= dt * 1.5) this.libreT = a; let vise = b; if (vy < 0) { const h = this.w.rayon(c.c, V(0, -1, 0), 4), s = h ? (h.distance - .28) / Math.max(2, -vy) : 9; vise = s < .24 ? d : b + .04 } this.libreT += Math.max(0, vise - this.libreT) * (1 - Math.exp(-9 * dt)); this.ge.lire(n, this.libreT, P); P.p.set(0, HB, 0); const w = Math.sin(this.t * 5) * .06; this.os(I.brasG, 0, w, w); this.os(I.brasD, 0, w, w)
  }
  /** Les clés pilotent le buste et le bassin. Les extrémités suivent ensuite
   * leur propre trajectoire, dans le repère du rebord mesuré avant l'appel. */
  private franchir(c: Ado, g: Geste, P: Pose) {
    const t = phase(g), s = g.cote, f = g.nom, hisse = f === 'retablir', haut = hisse || f === 'monter'
    if (f === 'saut') {
      this.ge.lire('franchir', .08 + t * .62, P)
      P.p.y = HB
      return
    }
    const bord = this.local(g.bord, c)
    const debut = hisse ? g.a.y - g.bord.y : g.a.y - .28 + HB - g.bord.y
    const fin = g.b.y - .28 + HB - g.bord.y
    // Hauteur au-dessus de la prise, inclinaison avant, bascule vers la
    // main en charge, torsion, recul du menton.
    const courbe = hisse ? [
      [0, debut, .08, 0, 0, -.26], [.16, debut + .055, .12, .09, -.12, -.3],
      [.4, -.21, .5, .15, -.18, -.35], [.57, .105, 1, .07, -.15, -.55],
      ...(g.rampe ? [
        [.665, .365, .72, -.94, -.69, -.39], [.76, .39, .31, -.72, -.73, -.25],
        [.88, .18, .24, -.18, -.25, -.15], [1, fin, .22, 0, 0, -.15]
      ] : [
        [.71, .35, 1.18, -.08, .19, -.58], [.84, .57, .75, .08, .11, -.43], [1, fin, .14, 0, 0, -.13]
      ])
    ] : f === 'monter' ? [
      [0, debut, .24, 0, 0, -.18], [.18, debut - .025, .67, .04, -.11, -.32],
      [.36, .12, 1.03, .11, -.13, -.54], [.54, .35, 1.17, .01, .12, -.58],
      [.72, .57, .77, -.11, .16, -.42], [1, fin, .17, 0, 0, -.14]
    ] : f === 'kong' ? [
      [0, debut, .21, 0, 0, -.14], [.12, debut + .045, .72, 0, .04, -.35],
      [.25, .21, 1.18, 0, 0, -.48], [.38, .4, 1.43, 0, 0, -.57],
      [.55, .565, .85, 0, 0, -.4], [.74, .44, .24, 0, -.06, -.15], [1, fin, .18, 0, 0, -.1]
    ] : f === 'assis' ? [
      [0, debut, .18, 0, 0, -.15], [.2, .02, -.09, .04, -.06, .16], [.38, .18, -.55, .04, 0, .36],
      [.53, .16, -.62, 0, 0, .43], [.71, .235, -.14, 0, .04, .14], [1, fin, .15, 0, 0, -.12]
    ] : [
      [0, debut, .18, 0, 0, -.14], [.17, debut + .035, .29, .45, -.08, -.21],
      [.36, .32, .16, 1.13, -.25, -.1], [.5, .39, .1, 1.29, -.36, 0],
      [.67, .4, .04, .83, -.24, -.1], [.82, .29, .14, .3, -.15, -.12], [1, fin, .17, 0, 0, -.14]
    ]
    this.neutre(P)
    const [, y, penche, roulis, torsion, cou] = cle(courbe, t)
    const cote = f === 'lateral' || f === 'passe', groupe = f === 'kong'
    const transfert = lis((t - .1) / .32) * lis((.95 - t) / .32)
    const retrait = hisse ? lis((t - .12) / .16) * lis((.5 - t) / .17) : 0
    P.p.set(s * transfert * (cote ? -.115 : haut ? .055 : 0), bord.y + y, -.12 * retrait)
    const pivot = g.rampe ? lis((t - .36) / .29) * lis((.96 - t) / .19) : 0
    P.p.x += .195 * s * pivot
    this.os(0, 0, 0, -s * roulis)
    this.os(0, penche * .75, torsion * s, 0)
    this.os(I.torse, penche * .16, -torsion * s * .35, s * roulis * .09)
    this.os(I.poitrine, penche * .09, -torsion * s * .4, s * roulis * .06)
    this.os(I.cou, cou, 0, s * roulis * .44)
    this.os(I.tete, cou * .45, 0, s * roulis * .16)
    for (const [n, z] of [['G', 1], ['D', -1]] as const) {
      const libre = cote && z !== s, avance = z === s ? -1 : 1
      this.os(I['clav' + n], 0, -z * transfert * .18, -z * transfert * .16)
      P.q[I['bras' + n]].identity()
      const envoi = lis(t * 4) * lis((1 - t) / .38)
      const balancier = groupe ? -.76 + 1.75 * lis((t - .27) / .38) : .42 * avance
      this.os(I['bras' + n], 0, z * (libre ? -.82 : balancier) * envoi, z * (-1.12 + (libre ? 1.34 : .26) * envoi))
      this.os(I['avb' + n], 0, -z * (libre ? .55 : .32), 0)
      if (g.rampe && z === s) {
        const ouvre = lis((t - .36) / .21) * lis((.94 - t) / .25)
        this.os(I['bras' + n], 0, -z * ouvre * .52, z * ouvre * .98)
        this.os(I['avb' + n], 0, -z * ouvre * .42, 0)
      }
      this.os(I['cuisse' + n], -.46 - .28 * avance - .6 * transfert, 0, z * .08)
      this.os(I['tibia' + n], .74 - avance * .35 + .7 * transfert, 0, 0)
    }
    // Sortie dans la foulée, avec le bon pied en avant.
    const reprise = g.rampe ? lis((t - .91) / .09) : lis((t - (haut ? .82 : .76)) / (haut ? .18 : .24))
    if (reprise > 0) {
      const clip = this.ge.clips[haut ? 'trot' : 'course']
      this.phase = (s > 0 ? .5 : 0) + .1 - (1 - t) * g.d / clip.d
      this.ge.lire(clip.nom, this.phase * clip.d, this.A)
      P.vers(this.A, reprise)
    }
  }

  private contacts = 0
  private appels = [V(), V()]
  private appui(c: Ado, g: Geste) {
    const t = phase(g), f = g.nom, hisse = f === 'retablir', haut = hisse || f === 'monter'
    const cote = f === 'lateral' || f === 'passe'
    const bord = this.local(g.bord, c), dir = g.dir.clone().applyQuaternion(this.qi)
    const [entree, sortie] = hisse ? [.15, g.rampe ? .71 : .65] : haut ? [.31, .49] : f === 'kong' ? [.24, .385] :
      f === 'assis' ? [.5, .59] : f === 'passe' ? [.34, .54] : [.395, .545]
    const appui = (s: number) => {
      if (f === 'saut' || (cote && s !== g.cote)) return 0
      const delta = haut && s === g.cote ? .055 : 0
      const duree = f === 'passe' ? .29 : !hisse && haut ? .19 : .145
      const lache = g.rampe && s === g.cote ? .425 : sortie - delta
      return lis((t - entree + duree - delta) / duree) * lis((lache + .135 - t) / .135)
    }
    // Coupler la trajectoire du bassin aux deux épaules : tant que les paumes
    // sont chargées, le bras doit rester à portée et garder un peu de flexion.
    for (let i = 0; i < 2; i++) {
      const correction = V()
      for (const [j, n, s] of [[0, 'G', 1], [1, 'D', -1]] as const) {
        const d = this.local(g.mains[j], c).sub(this.g.P[I['bras' + n]]).sub(correction)
        const l = d.length()
        if (l > .51) correction.addScaledVector(d, (1 - .51 / l) * appui(s) ** 3)
      }
      if (correction.lengthSq() < 1e-10) break
      this.pose.p.add(correction.clampLength(0, .13)); this.g.de(this.pose)
    }
    for (const [j, n, s] of [[0, 'G', 1], [1, 'D', -1]] as const) {
      const w = appui(s), reprise = hisse && t < entree + .055
      if (w > 0 || reprise) {
        const cible = this.local(g.mains[j], c)
        base(dir.clone().multiplyScalar(s).add(V(.19)), V(0, 1), this.q2)
        if (reprise) {
          // Reprendre l'arête une main à la fois, depuis la prise précédente.
          const p = this.pr[j], u = bor((t - (s === g.cote ? .085 : 0)) / .12)
          const arc = 4 * u * (1 - u)
          cible.lerp(this.local(p.position, c), 1 - lis(u))
          cible.y += .10 * arc
          cible.z -= .125 * arc
          // Contourner le nez de la main courante avant de rabattre la paume.
          if (g.rampe && cible.y < bord.y + .034) cible.z = Math.min(cible.z, bord.z - .048)
          this.q2.slerp(p.orientation.clone().premultiply(this.qi), 1 - lis(u))
        }
        if (!hisse && t < entree + .055) cible.y += (f === 'passe' ? .25 : .145) * 4 * w * (1 - w)
        if (g.rampe && t > .41) cible.y += .18 * 4 * w * (1 - w)
        const libre = g.rampe && s === g.cote
        const releve = libre ? lis((t - .31) / .135) : 0
        const coude = V(s * (1.12 + .8 * releve), hisse ? -.28 + 1.69 * releve : .22, -.82)
        const dessus = lis((t - .365) / .17)
        const paroi = hisse ? { n: V(0, dessus, dessus - 1).normalize(), p: bord.clone().add(V(0, 0, -.08)), marge: .008 - .125 * releve } : undefined
        this.ik(I['bras' + n], I['avb' + n], I['main' + n], cible, coude, reprise ? 1 : w, this.q2, paroi)
        if (!(this.contacts & 1) && w > .98 && this.g.P[I['main' + n]].distanceTo(cible) < .035) {
          this.prise?.(g.mains[j], V(0, 1)); this.contacts |= 1
        }
      }
      if (g.rampe) this.piedBalustrade(c, g, n, s, bord)
      else if (haut) this.piedRebord(c, g, n, s, bord)
      else this.piedPassement(c, g, n, s, bord)
    }
  }

  /** La première jambe passe à l'extérieur du bras qui vient de lâcher.
   * L'autre reste en opposition, puis suit pendant la rotation du bassin.
   * Clés exprimées depuis la traverse (côté libre, hauteur, profondeur). */
  private piedBalustrade(c: Ado, g: Geste, n: string, s: number, bord: Vector3) {
    const t = g.t, premier = s === g.cote, ancre = this.pr[s > 0 ? 2 : 3]
    const [, x, y, z] = cle(premier ? [
      [0, .23, -1.32, -.32], [.34, .27, -.91, -.32], [.46, .47, -.51, -.42],
      [.57, .66, .16, -.29], [.69, .62, .2, .53], [.80, .41, .15, .95],
      [.85, .27, .11, 1.01], [1, .14, g.b.y - g.bord.y - .18, 1.01]
    ] : [
      [0, -.24, -1.43, -.32], [.39, -.22, -.92, -.32], [.52, -.11, -.64, -.41],
      [.62, .25, -.27, -.41], [.7, .39, .16, -.29], [.79, .46, .18, .44], [.835, .18, .16, .67],
      [.87, -.04, .08, .74], [1, -.14, g.b.y - g.bord.y - .18, .74]
    ], t)
    const fixe = 1 - lis((t - .14) / .18)
    const cible = bord.clone().add(V(g.cote * x, y, z)).lerp(this.local(ancre.position, c), fixe)
    const u = lis((t - (premier ? .42 : .52)) / .22), fin = lis((t - .77) / .18)
    const pole = V(s * (1.2 - .35 * u), .32 + .85 * u, .52 + .38 * u)
    pole.lerp(V(s * .14, .2, 1), fin)
    const q = this.q2.setFromAxisAngle(V(1), (1 - u) * .32 - .12 * u * (1 - fin))
    q.slerp(ancre.orientation.clone().premultiply(this.qi), fixe)
    const paroi = t < .82 ? { n: V(0, u, u - 1).normalize(), p: bord.clone().add(V(0, 0, -.075)), marge: .085 } : undefined
    this.ik(I['cuisse' + n], I['tibia' + n], I['pied' + n], cible, pole, lis((1 - t) / .085), q, paroi)
  }

  private piedRebord(c: Ado, g: Geste, n: string, s: number, bord: Vector3) {
    const t = g.t, hisse = g.nom === 'retablir', premier = s === g.cote
    const depart = hisse ? (premier ? .36 : .6) : (premier ? .18 : .44)
    const arrivee = hisse ? (premier ? .69 : .91) : (premier ? .54 : .84)
    const u = bor((t - depart) / (arrivee - depart)), pose = lis((u - .53) / .47)
    const poids = (hisse ? 1 : lis(t / .17)) * lis((1 - t) / (premier ? .17 : .1))
    const hanche = this.g.P[I['cuisse' + n]]
    const repli = Math.sin(Math.PI * u)
    const z = Math.min(bord.z - .33, hanche.z - (premier ? .05 : .32))
    const y = Math.max(.095, hanche.y - .65)
    const sol = g.bord.clone().addScaledVector(g.dir, premier ? .17 : .37)
    sol.addScaledVector(V().crossVectors(V(0, 1), g.dir), s * .155).y += .098
    const cible = V(s * (.21 + .12 * repli), y + (bord.y + .195 - y) * lis(u / .56), z)
    cible.lerp(this.local(sol, c), pose)
    // Au départ de la foulée, le talon se lève autour de la pointe.
    cible.y += (premier ? .079 : .013) * lis((t - .8) / .10)
    const q = this.q2.setFromAxisAngle(V(1), (1 - pose) * (premier ? .23 : .38))
    if (hisse) {
      const ancre = this.pr[s > 0 ? 2 : 3], fixe = 1 - lis((t - .13) / .16)
      cible.lerp(this.local(ancre.position, c), fixe)
      q.slerp(ancre.orientation.clone().premultiply(this.qi), fixe)
    }
    // Ouvrir le genou du côté libre tant qu'il est sous l'arête.
    const dessus = lis((u - .17) / .27)
    const paroi = { n: V(0, dessus, dessus - 1).normalize(), p: bord.clone().add(V(0, 0, -.085)), marge: .085 }
    this.ik(I['cuisse' + n], I['tibia' + n], I['pied' + n], cible, V(s * (1.1 - pose * .9), .4 + .93 * repli, .68), poids, q, paroi)
    if (premier && u >= 1 && !(this.contacts & 2)) {
      this.pas?.(2, false); this.contacts |= 2
    }
  }

  private piedPassement(c: Ado, g: Geste, n: string, s: number, bord: Vector3) {
    const t = phase(g), cote = g.nom === 'lateral' || g.nom === 'passe'
    const av = s !== g.cote, groupe = g.nom === 'kong'
    const poids = lis(t / .12) * lis((1 - t) / .235)
    const hanche = this.g.P[I['cuisse' + n]]
    const cible = hanche.clone(), avancement = groupe ? lis((t - .20) / .39) : lis((t - .3) / .38)
    const z = groupe ? -.46 + .79 * avancement : av ? .51 : -.28 + .54 * avancement
    const x = cote ? -g.cote * (av ? .35 : .49) : s * .055
    cible.add(V(x, groupe ? -.41 : -.24, z))
    // La dernière chaussure en appui finit sa poussée au sol. La jambe
    // libre est déjà en flexion quand la seconde se décolle.
    const avance = av && !groupe, assis = g.nom === 'assis'
    if (assis) {
      // Un passement assis décrit un arc devant la hanche. Une ligne
      // droite entre les poses ferait traverser la cuisse par la cheville.
      const angle = 1.86 * lis(t / .285) - .59 * lis((t - .34) / .42)
      const longueur = .51 + .25 * lis((t - .14) / .23)
      cible.z = hanche.z + longueur * Math.sin(angle)
      cible.y = hanche.y - longueur * Math.cos(angle)
    }
    const envol = assis ? lis(t / .22) : lis((t - (avance ? 0 : .055)) / (avance ? .285 : .32))
    if (envol < 1) {
      const origine = this.local(this.appels[s > 0 ? 0 : 1], c)
      cible.lerp(origine, 1 - envol)
      if (!assis) cible.y += .12 * 4 * envol * (1 - envol)
    }
    // Échelonner la réception en laissant passer en premier le pied
    // opposé à la main d'appui, puis ramener la jambe de course.
    if (t > .68) {
      const r = lis((t - .68) / .32)
      const sol = this.local(g.b, c).add(V(s * .115, av ? -.18 : -.065, av ? .16 : -.36))
      cible.lerp(sol, r)
    }
    // Les pointes restent au-dessus de la tablette jusqu'au passage du talon.
    const fin = g.nom === 'passe' ? .80 : .63 + g.profondeur * .095
    const debut = groupe ? .17 : assis ? .13 : avance ? 0 : .10
    const clearance = lis((t - debut) / (groupe ? .255 : assis ? .115 : .24)) * lis((fin + .18 - t) / .21)
    const y = bord.y + .17 + (groupe ? .075 : assis ? .04 : 0)
    cible.y += Math.max(0, y - cible.y) * clearance
    const q = this.q2.setFromAxisAngle(V(1), groupe ? .54 * (1 - avancement) : av ? -.18 : .22)
    const pied = I['pied' + n], axe = this.g.P[pied].clone().lerp(cible, poids).sub(hanche)
    const pole = cote ? V(-g.cote * .27, .93, .66) : axe.cross(V(1, 0, -s * .17))
    const paroi = groupe ? { n: V(0, 1), p: bord, marge: .10 - 1.45 * (1 - lis((t - .17) / .204) * lis((.78 - t) / .17)) } : undefined
    this.ik(I['cuisse' + n], I['tibia' + n], pied, cible, pole, poids, q, paroi)
  }
  private q2 = new Quaternion()
  /** Choisit le membre en retard dans le sens du déplacement. À retard
   * comparable, on monte un pied, puis on allonge la main opposée. */
  private prochain(c: Ado, U: Vector3, S: Vector3, N: Vector3, dy: number, dx: number) {
    const precedent = this.pr[this.dernier]
    let choix = -1, meilleur = -Infinity
    for (const [i, p] of this.pr.entries()) {
      const delta = this.ideal(p, c, U, S, N, 0, 0).sub(p.p)
      const retard = delta.dot(U) * dy + delta.dot(S) * dx
      const travers = delta.dot(S) * dy - delta.dot(U) * dx
      const alterne = precedent && p.pied !== precedent.pied
      const bonCote = alterne && (p.pied ? p.s === precedent.s : p.s !== precedent.s)
      const priorite = p.pied && dy > 0 ? bor((-p.p.clone().sub(c.c).dot(U) - .81) * 2.2, 0, .22) : 0
      const score = priorite + retard + Math.abs(travers) * .28 + (bonCote ? .095 : alterne ? .045 : 0)
        + (p.ok ? 0 : .18) - (i === this.dernier ? .18 : 0)
      if (score > meilleur) { choix = i; meilleur = score }
    }
    return choix
  }

  // La pointe monte la première. Le bras opposé se déplie une fois le
  // pied chargé. À l'entrée du mur, dégager la chaussure la plus basse.
  private prochainVertical(c: Ado, U: Vector3) {
    const p = this.pr[this.dernier]
    const bas = this.pr[2].p.dot(U) < this.pr[3].p.dot(U) ? 2 : 3
    // En inversant le sens juste après une désescalade, il faut parfois
    // remonter le pied qu'on vient de poser avant de pouvoir se hisser.
    if (!p || this.pr[bas].p.dot(U) < c.c.dot(U) - .93) return bas
    return p.pied ? (p.s > 0 ? 1 : 0) : (p.s > 0 ? 2 : 3)
  }
  private relais = .5
  private vertical = 0
  private charge = 0
  private pousse = 0
  private jambeAppel = 0
  private grimpe(dt: number, c: Ado, P: Pose) {
    const U = c.haut(), N = c.nl, S = V().crossVectors(N, U).normalize()
    const du = c.v.dot(U), ds = c.v.dot(S), vit = Math.hypot(du, ds)
    const saute = c.bond > .06, glisse = du < -3.4, pend = lis((-N.y - .25) * 2.4)
    const [HG, HD, PG, PD] = this.pr
    const viser = (p: Prise, y: number, x: number, vertical = false) => {
      this.viser(p, c, U, S, N, y, x, glisse || saute, vertical)
      if (p.pied) {
        p.ancienneCarre = p.carre
        const largeur = p.p.clone().sub(c.c).dot(S) * p.s
        const autre = p.s > 0 ? PD : PG
        // Une pointe décalée permet de présenter la carre externe. Ne
        // rentrer qu'un genou et conserver l'autre en opposition.
        const jambe = this.g.P[p.s > 0 ? I.cuisseG : I.cuisseD].distanceTo(this.g.P[p.s > 0 ? I.piedG : I.piedD])
        if (p.genre !== 'joint' || saute || glisse) p.carre = 1
        else if (jambe > .715) {
          p.carre = vertical && autre.carre > 0 && largeur > .29 && largeur < .36 && Math.abs(N.y) < .09 ? -1 : 1
        }
      }
      p.caler(U, S, N)
      if (!saute && !glisse && !c.impulsion) this.aPortee(p, c, U, S, N)
    }
    const debut = this.te === 0 || (!saute && !this.enBond && this.pr.every(p => p.p.distanceToSquared(c.c) > 4.84))
    if (debut || glisse) {
      this.relais = .5
      this.vertical = this.charge = this.pousse = this.bal = this.piv = this.bas = 0
      this.enBond = false; this.dernier = -1; this.avance = 0; this.pause = this.sec = this.quelle = 0
      for (const p of this.pr) {
        p.carre = 1
        viser(p, p.pied ? .012 - .095 * p.s : .01 + .098 * p.s, p.pied ? 0 : -.06 * p.s)
        p.memoriser(); p.t = 1; p.erreur = p.attente = 0
      }
    }
    const rapide = lis((vit - .47) / .31)
    const monte = du > .075 && du > 1.65 * Math.abs(ds) && Math.abs(N.y) < .48 && !c.impulsion && !saute && !c.chat
    // Un changement de main et un de pied par demi-assise de pierre.
    const pasVertical = ASSISE / 2 + rapide * .034
    const intervalle = monte ? pasVertical * (this.pr[this.dernier]?.pied ? this.relais : 1 - this.relais) : .106 + rapide * .01
    const duree = bor(.099 / Math.max(.1, vit), .155, .34)
    if (c.impulsion && !saute) {
      // Un pied bloque la course. L'autre se replace plus haut, avant que
      // le premier ne quitte la paroi. Les mains se ferment en décalé.
      if (debut) {
        this.jambeAppel = c.piedAppel
        for (const p of this.pr) {
          const appel = p.s === this.jambeAppel
          const k = I[(p.pied ? 'pied' : 'main') + (p.s > 0 ? 'G' : 'D')]
          p.de.copy(this.g.P[k]).applyQuaternion(c.qr).add(c.pr)
          p.depart.multiplyQuaternions(c.qr, this.g.Q[k])
          this.viser(p, c, U, S, N, p.pied ? (appel ? .43 : .86) : (appel ? .78 : .51), 0, true)
          p.caler(U, S, N)
          p.t = 0; p.d = p.pied ? (appel ? .056 : .18) : (appel ? .34 : .168)
        }
      } else if (this.jambeAppel && c.impulsion < .28) {
        const p = this.jambeAppel > 0 ? PG : PD
        p.memoriserPose(); viser(p, .44, 0); p.t = 0; p.d = .235
        this.jambeAppel = 0
      }
      this.avance = 0
    } else if (saute || this.enBond) {
      // La trajectoire peut contourner un balcon : la vitesse au départ
      // n'indique pas où sera le mur à l'arrivée. Recibler pendant le vol.
      for (const p of this.pr) {
        if (!this.enBond) {
          if (debut) p.memoriser()
          else p.memoriserPose()
          p.t = p.pied ? -.16 : 0; p.d = p.pied ? .47 : .43
        }
        const anticipation = Math.min(.18, Math.max(0, c.bond - .06))
        viser(p, du * anticipation + (p.pied ? .09 : 0), ds * anticipation)
        if (!saute) {
          p.memoriserPose()
          p.t = 0; p.d = p.pied ? .21 : .105
        }
      }
      this.enBond = saute; this.avance = 0
    } else if (!glisse && !this.sec) {
      // La cadence dépend de la distance parcourue, même à faible fréquence
      // d'affichage. Seul le sprint permet un recouvrement des gestes.
      this.avance = Math.min(intervalle * 1.6, this.avance + vit * dt)
      // À un changement de face, ramener en priorité le membre qui n'a
      // plus d'appui, même si le joueur s'arrête au milieu du mouvement.
      const perdu = this.pr.findIndex(p => p.erreur > .065 && p.t >= 1 && p.attente <= 0)
      const pas = this.avance >= intervalle && vit > .075
      if ((pas || perdu >= 0) && this.pr.every(p => p.t >= 1 - .34 * rapide)) {
        const dy = du / Math.max(.075, vit), dx = ds / Math.max(.075, vit)
        const i = perdu >= 0 ? perdu : monte ? this.prochainVertical(c, U) : this.prochain(c, U, S, N, dy, dx)
        const p = this.pr[i]
        if (perdu >= 0) p.memoriserPose()
        else p.memoriser()
        if (monte && perdu < 0) {
          // Prévoir la hauteur du bassin à la fin de la poussée. La main
          // haute reste tendue, le pied aval reste en place jusqu'au relais.
          const reste = pasVertical * (p.pied ? 1 : 1 - this.relais) - (this.avance - intervalle)
          const devant = (p.pied ? .42 : .32) * dx
          viser(p, reste * dy + (p.pied ? -.013 + rapide * .042 : .176), devant + (p.pied ? .074 : .005) * p.s, true)
          if (p.pied) {
            // Si la main opposée est basse, lui réserver davantage de
            // temps. Un haut placement de pied demande l'inverse.
            const main = p.s > 0 ? HD : HG
            const hauteur = p.cible.clone().sub(p.de).dot(U)
            const prise = main.p.clone().sub(c.c).dot(U)
            this.relais = bor(.49 + .32 * (hauteur - .4) + .27 * (prise - .8), .415, .565)
          }
        } else {
          const avance = perdu >= 0 ? .09 : .22 + rapide * .055
          viser(p, dy * avance, dx * avance)
        }
        p.t = 0
        if (perdu >= 0) p.d = .14
        else if (monte) {
          const temps = pasVertical * (p.pied ? this.relais : 1 - this.relais) / vit
          const geste = bor(.56 + .75 * p.cible.distanceTo(p.de), .61, .94)
          p.d = bor(temps * geste, .155, .4)
        } else p.d = duree * (p.pied ? .91 : 1)
        p.attente = p.d + (perdu >= 0 ? .42 : .12)
        this.dernier = i; this.avance = Math.max(0, this.avance - intervalle)
      }
    } else {
      // Pendant le retour de la main au repos, le corps recommence déjà
      // à avancer. Relancer le pas dès que les quatre appuis sont repris.
      this.avance = glisse ? 0 : Math.min(intervalle, this.avance + vit * dt)
    }
    for (const p of this.pr) {
      p.attente -= dt
      if (p.t >= 1) continue
      p.t = Math.min(saute ? .92 : 1, p.t + dt / p.d)
      if (p.t === 1 && p.ok) {
        if (p.pied) this.pas?.(1, true)
        else this.prise?.(p.p, p.n)
      }
    }

    // Secouer une main seulement si les trois autres appuis sont établis.
    this.pause = vit < .055 && !saute && this.pr.every(p => p.ok && p.t >= 1 && p.erreur < .045) ? this.pause + dt : 0
    const cy = this.pause % 8, repos = lis((cy - 3) / .6) * lis((6 - cy) / .65)
    if (repos > 0 && !this.quelle) {
      // Rester suspendu au bras le plus haut quand les prises sont décalées.
      const denivele = HG.cible.dot(U) - HD.cible.dot(U)
      this.quelle = Math.abs(denivele) > .085 ? -Math.sign(denivele) : Math.floor(this.pause / 8) % 2 ? -1 : 1
    }
    this.sec = Math.max(repos, this.sec - dt * 2.85)
    if (!this.sec) this.quelle = 0

    // Décharger le pied libre, fléchir puis pousser sur l'autre jambe.
    // La hanche du côté de la main haute se rapproche de la pierre.
    this.neutre(P)
    const main = HG.t < 1 ? HG : HD.t < 1 ? HD : null
    const pied = PG.t < 1 ? PG : PD.t < 1 ? PD : null
    const preparation = saute || glisse || c.impulsion || vit < .075 ? 0 : lis((this.avance - .065) / .046)
    const suivant = preparation ? this.pr[monte ? this.prochainVertical(c, U) : this.prochain(c, U, S, N, du / vit, ds / vit)] : null
    // Le bassin se déplace vers le pied porteur avant de libérer l'autre.
    const porteur = pied ? -pied.s : main ? -main.s : this.dernier >= 0 ? -this.pr[this.dernier].s : 0
    const appui = suivant ? porteur - (suivant.s + porteur) * preparation : porteur
    const allonge = main ? main.s * Math.sin(bor(main.t) * Math.PI) : 0
    const charge = pied ? Math.sin(bor(pied.t) * Math.PI) : 0
    const niveau = (p: Prise) => p.de.clone().lerp(p.cible, lis(p.t)).dot(U)
    const haut = bor((niveau(HG) - niveau(HD)) * 2.8, -1, 1)
    const appuiRepos = -this.quelle * this.sec
    const kr = 1 - Math.exp(-10 * dt), effort = bor(vit / .28)
    // Le contrôleur se déplace régulièrement, mais le bassin attend le
    // nouveau pied avant de monter. Le décalage se résorbe à chaque pas.
    const mobile = this.pr[this.dernier]
    const s = mobile ? (mobile.pied ? mobile.s : -mobile.s) : 0
    const fraction = bor(this.avance / (pasVertical * (mobile?.pied ? this.relais : 1 - this.relais)))
    const phase = ((mobile?.pied ? 0 : 1) + fraction) * .5
    const transfert = lis((phase - .23) / .47)
    const extension = lis((phase - .36) / .59)
    const k = 1 - Math.exp(-19 * dt)
    this.vertical += ((monte && mobile ? 1 : 0) - this.vertical) * kr
    const v = this.vertical, ordinaire = 1 - v
    const appuiHaut = s > 0 ? PG : PD, appuiBas = s > 0 ? PD : PG
    const aplomb = (p: Prise) => bor(p.cible.clone().sub(c.c).dot(S) * .59, -.139, .139)
    const poids = aplomb(appuiBas) * (1 - transfert) + aplomb(appuiHaut) * transfert
    const reposPied = aplomb(niveau(PG) > niveau(PD) ? PG : PD) * (1 - effort) * (1 - this.sec)
    this.charge += (s * (2 * transfert - 1) * v - this.charge) * k
    this.pousse += (Math.sin(Math.PI * extension) * v - this.pousse) * k
    this.bal += ((appui * .103 * effort * ordinaire + appuiRepos * .075 + poids * v + reposPied * .69) - this.bal) * k
    const tourne = s * (2 * lis((phase - .22) / .55) - 1)
    this.piv += ((-.31 * haut - .12 * allonge) * ordinaire + .18 * appuiRepos
      + tourne * (appuiHaut.carre < 0 ? .68 : .5) * v - this.piv) * k
    const flexion = -.045 * charge + .035 * Math.abs(allonge) * Math.sign(du)
    const distance = mobile?.pied ? fraction * this.relais : this.relais + fraction * (1 - this.relais)
    const montee = pasVertical * (extension - distance)
    this.bas += ((-.088 * (1 - effort) + flexion * ordinaire + montee * v) - this.bas) * k
    const ch = Math.sin(bor(c.chat / .42) * Math.PI), bond = saute ? bor(1 - c.bond / .5) : 0
    // Garder du dégagement devant un meneau en saillie.
    const relief = Math.max(0, ...this.pr.map(p => p.p.clone().sub(c.c).dot(N) + .21))
    this.recul += (Math.min(.15, relief) - this.recul) * kr
    const souffle = Math.sin(this.t * 1.7) * .006
    P.p.set(this.bal * (1 - pend), .93 + souffle + this.bas - .16 * ch - (glisse ? .12 : 0),
      -.041 - this.recul - .042 * charge + .032 * Math.abs(allonge) - .14 * Math.sin(bond * Math.PI)
      - pend * .12 + v * .052 + .046 * this.pousse)
    // La hanche entre sous la prise, l'épaule opposée monte. Répartir
    // l'inclinaison entre le bassin, le dos et les clavicules.
    const epaule = haut * (1 - .5 * v) - this.charge * .5
    this.os(0, .13 + .16 * pend - .09 * v, this.piv, -.10 * haut * ordinaire + .265 * this.charge)
    this.os(I.torse, -.065 + .064 * v, -this.piv * .25, .13 * epaule - .115 * this.charge)
    this.os(I.poitrine, -.055 + .053 * v, -this.piv * .22 - .1 * allonge, .115 * epaule + .08 * allonge - .103 * this.charge)
    for (const [n, s] of [['G', 1], ['D', -1]] as const) {
      const moi = this.quelle === s ? this.sec : 0, tr = Math.sin(this.t * 23 + s) * .12 * moi
      const levee = bor(s * (epaule * .96 + allonge * .45))
      this.os(I['clav' + n], 0, -s * .12 * levee, s * (.115 + .29 * levee - .28 * moi))
      P.q[I['bras' + n]].identity()
      this.os(I['bras' + n], 0, s * (-.6 + .75 * moi), s * (.7 - 2.05 * moi))
      this.os(I['avb' + n], tr, s * tr * 1.4, 0)
      this.os(I['main' + n], tr * 2, 0, tr * 2.4)
      this.os(I['cuisse' + n], -.7 + pend * (.45 + .18 * Math.sin(this.t * 2.6 + s)), 0, s * .3)
      this.os(I['tibia' + n], 1.1, 0, 0)
    }
    // La tête s'écarte des saillies
    let but = 0; for (const a of [0, .28, .55, .85, 1.1]) { const d = U.clone().multiplyScalar(Math.cos(a)).addScaledVector(N, Math.sin(a)), h = c.c.clone().addScaledVector(d, .72); but = a; if (!this.w.rayon(c.c, d, .84) && !this.w.proche(h, .2)) break } this.penche += (but - this.penche) * (1 - Math.exp(-7 * dt)); this.os(0, -this.penche, 0, 0)
    // Un coup d'œil au pied qui monte, puis l'œil précède la main.
    // En désescalade, suivre la pointe jusqu'au contact.
    const vue = main ?? (du < -.1 || (monte && pied && pied.t < .46) ? pied : null)
    const anticipe = suivant && (monte || !suivant.pied || du < -.1) && preparation > .25
    if (anticipe || vue) {
      const point = anticipe ? this.ideal(suivant, c, U, S, N, .24 * du / vit, .24 * ds / vit) : vue!.p
      const l = this.local(point, c).sub(V(0, 1.55, 0))
      this.vb.set(bor(Math.atan2(l.x, Math.max(.2, l.z)), -.8, .8), -bor(Math.atan2(l.y, Math.hypot(l.x, l.z)), -.7, .8), 0)
    } else if (this.pause > .8) this.vb.set(Math.sin(this.t * .5) * .5, -.25 + Math.sin(this.t * .37) * .3, 0)
    else this.vb.set(bor(ds, -.6, .6), -bor(du, -.55, .55), 0)
    this.pend = pend
  }
  private recul = 0; private penche = 0; private pend = 0
  private pause = 0; private quelle = 0; private sec = 0; private piv = 0; private bas = 0
  /** Point visé : au-dessus de la tête pour les mains, buste penché compris ; sous le bassin pour les pieds. */
  private ideal(p: Prise, c: Ado, U: Vector3, S: Vector3, N: Vector3, du: number, ds: number) { const a = p.pied ? 0 : this.penche, h = p.pied ? -.70 + .24 * lis(c.chat / .3) + .21 * lis((-N.y - .15) * 2) : .94 + .04 * lis(c.chat / .3); return V().copy(c.c).addScaledVector(U, h * Math.cos(a) + du).addScaledVector(N, h * Math.sin(a) - .2 * Math.cos(a)).addScaledVector(S, p.s * (p.pied ? .235 : .265) + ds) }
  /** Cherche autour du point idéal une corniche, une arête ou une colonnette ; sinon les doigts vont dans le joint le plus proche. */
  private viser(p: Prise, c: Ado, U: Vector3, S: Vector3, N: Vector3, du: number, ds: number, vite = false, vertical = false) {
    const i = this.ideal(p, c, U, S, N, du, ds), h = this.w.proche(i, .75); if (!h) { p.p.copy(i); p.n.copy(N); p.f.copy(U); p.genre = 'joint'; p.ok = false; return } const sp = h.point.clone(), d0 = V().copy(sp).sub(c.c).dot(N); p.ok = true
    const plan = i.clone().addScaledVector(N, d0 - V().copy(i).sub(c.c).dot(N)), epaule = c.c.clone().addScaledVector(U, p.pied ? du * .6 : .48 * Math.cos(this.penche) + du * .67).addScaledVector(N, p.pied ? 0 : .48 * Math.sin(this.penche)).addScaledVector(S, p.s * (p.pied ? .09 : .17) + ds * .67), long = p.pied ? .82 : .63, o = V(), nU = V().copy(U).negate(); let best = p.pied ? .3 : .36, tr: { q: Vector3; n: Vector3; g: Prise['genre'] } | null = null
    if (!vite) {
      for (const dx of p.pied ? [0, .1, -.1, .2] : [0, .11, -.11, .22, -.22, .34]) { let bord: { q: Vector3; y: number } | null = null; for (const e of [.025, .06, .11, .17, .24]) { o.copy(plan).addScaledVector(S, dx * p.s).addScaledVector(N, e).addScaledVector(U, .34); const r = this.w.rayon(o, nU, .7); if (!r || r.distance < .015 || !r.face) { if (bord) break; continue } if (Math.abs(r.face.normal.dot(U)) < .62) { if (bord) break; continue } const y = r.point.dot(U); if (bord && Math.abs(bord.y - y) > .045) { if (y < bord.y) break; bord = null } bord = { q: r.point.clone(), y } }
        if (bord) { const l = bord.q.distanceTo(epaule), s = bord.q.distanceTo(plan) + Math.abs(dx) * .15 - .16; if (l < long && l > .2 && s < best && !this.voie(epaule, bord.q.clone().addScaledVector(U, .03).addScaledVector(N, .03))) { best = s; tr = { q: bord.q, n: V().copy(U), g: 'bord' } } } }
      if (!p.pied) for (const dy of [0, .15, -.15]) for (const e of [.05, .12]) { const dS = S.clone().multiplyScalar(-p.s); o.copy(plan).addScaledVector(U, dy).addScaledVector(N, e).addScaledVector(dS, -.3); const r = this.w.rayon(o, dS, .62); if (!r || r.distance < .02 || !r.face || Math.abs(r.face.normal.dot(S)) < .6) continue; const l = r.point.distanceTo(epaule), s = r.point.distanceTo(plan) - .03; if (l < long && l > .2 && s < best && !this.voie(epaule, r.point.clone().addScaledVector(S, p.s * .03))) { best = s; tr = { q: r.point.clone(), n: S.clone().multiplyScalar(p.s), g: 'arete' } } }
    }
    // Face aux vitraux, chercher le flanc d'un meneau à portée. Le rayon
    // part devant le relief, pour ne pas accrocher sa face arrière.
    if (this.reliefs && !vite && !tr && Math.abs(N.y) < .45) {
      const versMur = N.clone().negate()
      for (const offset of [0, .055, -.055, .11, -.11, .165, .22, .275]) {
        o.copy(i).addScaledVector(S, offset * p.s).addScaledVector(N, .5)
        const r = this.reliefs.rayon(o, versMur, .68)
        if (!r || r.point.distanceTo(epaule) > long + .025 || r.point.clone().sub(sp).dot(N) < -.015) continue
        if (this.voie(epaule, r.point)) continue
        p.p.copy(r.point)
        p.genre = p.pied ? 'joint' : 'arete'
        p.n.copy(N).addScaledVector(S, p.pied ? 0 : p.s * .82).normalize()
        p.f.copy(U)
        return
      }
    }
    // Pierre en travers du bras : c'est elle qu'on saisit
    const ob = tr ? null : this.voie(epaule, V().copy(sp).addScaledVector(V().copy(epaule).sub(sp).normalize(), .02)); if (ob) { sp.copy(ob.point); const m = ob.face!.normal; i.copy(sp).addScaledVector(m, m.dot(V().copy(epaule).sub(sp)) < 0 ? -.2 : .2).addScaledVector(N, -.22) }
    if (tr) { p.p.copy(tr.q); p.genre = tr.g; if (tr.g === 'bord') { p.f.copy(U).multiplyScalar(.8).addScaledVector(N, -.6); p.n.copy(U).multiplyScalar(.6).addScaledVector(N, .8) } else { p.n.copy(tr.n); p.f.copy(U).multiplyScalar(.72).addScaledVector(N, -.7) } }
    else {
      const n = i.clone().addScaledVector(N, .22).sub(sp)
      if (n.lengthSq() > 1e-4) n.normalize()
      else n.copy(N)
      n.lerp(N, .5).normalize()
      p.genre = 'joint'; p.p.copy(sp); p.n.copy(n)
      p.f.copy(U).addScaledVector(n, -U.dot(n))
      if (p.f.lengthSq() < .05) p.f.copy(N).negate().addScaledVector(n, N.dot(n))
      if (Math.abs(n.y) < .3 && !vite) {
        if (vertical && Math.abs(N.y) < .045 && n.dot(N) > .99 && !ob) {
          this.chercherJoint(p, c, N, S)
        } else {
          const y = Math.round(sp.y / ASSISE) * ASSISE
          const q = sp.clone().setY(y).addScaledVector(N, .15), r = this.w.rayon(q, V().copy(N).negate(), .3)
          if (r && Math.abs(y - sp.y) < (p.pied ? .055 : .09) && (p.pied || y - c.c.y < 1.18)
            && r.point.distanceTo(epaule) < long + .03) p.p.copy(r.point)
        }
      }
    }
    p.f.addScaledVector(p.n, -p.f.dot(p.n)).normalize()
  }
  /** Une projection sur la pierre la plus proche peut viser l'autre côté
   * d'une corniche ou le fond d'un creux. Chercher alors un contact
   * intermédiaire, en vérifiant la portée au poignet ou à la cheville. */
  private aPortee(p: Prise, c: Ado, U: Vector3, S: Vector3, N: Vector3) {
    const d = p.pied ? 0 : .49
    const origine = c.c.clone().addScaledVector(S, p.s * (p.pied ? .09 : .17))
      .addScaledVector(U, d * Math.cos(this.penche)).addScaledVector(N, d * Math.sin(this.penche))
      .addScaledVector(c.v, Math.min(.25, .1 / Math.max(.1, c.vit)))
    const limite = p.pied ? .81 : .565
    if (p.ok && p.cible.distanceTo(origine) <= limite) return
    const cible = p.p.clone(), rayon = N.clone().negate()
    const candidat = new Prise(p.s, p.pied)
    let meilleur = p.ok ? p.cible.distanceTo(origine) - limite : Infinity
    for (const h of (p.pied ? [-.64, -.49, -.34] : [.51, .38, .23])) {
      const o = origine.clone().addScaledVector(U, h).addScaledVector(N, .21)
      for (const largeur of [.095, 0, .195]) {
        const r = this.w.rayon(o.clone().addScaledVector(S, p.s * largeur), rayon, .83)
        if (!r?.face || Math.abs(r.face.normal.dot(N)) < .55) continue
        candidat.p.copy(r.point)
        candidat.n.copy(r.face.normal)
        if (candidat.n.dot(N) < 0) candidat.n.negate()
        candidat.f.copy(U).addScaledVector(candidat.n, -candidat.n.dot(U)).normalize()
        candidat.carre = p.carre
        candidat.caler(U, S, N)
        const cout = Math.max(0, candidat.cible.distanceTo(origine) - limite)
          + .12 * cible.distanceTo(r.point)
        if (cout >= meilleur || this.voie(origine, candidat.cible)) continue
        meilleur = cout
        p.p.copy(candidat.p); p.f.copy(candidat.f); p.n.copy(candidat.n)
        p.genre = 'joint'; p.ok = true
        p.caler(U, S, N)
      }
    }
  }
  /** Les lits de pierre sont espacés de 40 cm. Entre deux assises, viser
   * une fente verticale accessible, sinon laisser le pied en adhérence. */
  private chercherJoint(p: Prise, c: Ado, N: Vector3, S: Vector3) {
    const a = Math.round(Math.atan2(N.z, N.x) * 4 / Math.PI) * Math.PI / 4
    const tangent = V(Math.sin(a), 0, -Math.cos(a))
    const dx = jointMontant(p.p.dot(tangent), p.p.y) / tangent.dot(S)
    const lateral = p.p.clone().sub(c.c).dot(S) * p.s
    const dy = Math.floor((p.p.y + (p.pied ? .11 : .033)) / ASSISE) * ASSISE - p.p.y
    const montant = Math.abs(dx) < (p.pied ? .118 : .145) && lateral + dx * p.s > (p.pied ? .14 : .21)
      && Math.abs(dy) > (p.pied ? .055 : .11)
    if (!montant && p.pied && dy < -.012) return
    // Sur un lit horizontal, décaler les doigts ou la pointe vers le
    // bord du bloc sans chercher un joint montant hors de portée.
    const bord = bor(dx, -.16, .16) * (p.pied ? .32 : .22)
    const q = p.p.clone().addScaledVector(S, montant ? dx : bord)
    if (!montant) q.y += dy
    const r = this.w.rayon(q.addScaledVector(N, .12), N.clone().negate(), .24)
    if (!r || Math.abs(r.distance - .12) > .025) return
    p.p.copy(r.point)
    // La main prend la fente de côté, pouce vers l'intérieur.
    if (!p.pied) p.f.addScaledVector(S, p.s * (montant ? .46 : -.11)).normalize()
  }
  /** Premier obstacle entre l'épaule et un point ; rien si la voie est libre. */
  private voie(a: Vector3, b: Vector3) { const d = b.clone().sub(a), l = d.length(); if (l < .08) return null; const r = this.w.rayon(a, d.divideScalar(l), l - .05); return r && r.distance > .02 && r.face ? r : null }
  /** Doigts : [première phalange, seconde], ouverts pendant le trajet, refermés sur la prise. */
  private doigts(p: Prise): [number, number] { const F: Record<Prise['genre'], [number, number]> = { bord: [1.12, .42], arete: [.62, .62], joint: [.36, .58] }, [a, b] = F[p.genre], q = p.t < 1 ? lis((p.t - .72) / .24) : 1, o = p.t < .2 ? 1 - lis(p.t / .2) : 0, w = Math.max(q, o); return [.1 + (a - .1) * w, .18 + (b - .18) * w] }
  private membres(c: Ado, w: number) {
    const ext = c.nl.clone().applyQuaternion(this.qi), haut = c.haut().applyQuaternion(this.qi)
    const cibles = this.pr.map(p => {
      const s = p.s, n = s > 0 ? 'G' : 'D', pied = p.pied
      const t = bor(p.t), pivot = pied && p.ancienneCarre !== p.carre
      const u = pivot ? lis((t - .16) / .84) : lis(t)
      const arc = 16 * t * t * (1 - t) * (1 - t)
      const repos = !pied && this.quelle === s ? lis(this.sec) : 0
      const point = this.local(p.de.clone().lerp(p.cible, u), c)
      // Le pied se décolle avant de monter, puis se pose de haut en bas.
      // La main décrit une courbe plus courte et les doigts s'ouvrent.
      point.addScaledVector(ext, arc * (c.bond > 0 ? .24 : pied ? .092 : .075))
        .addScaledVector(haut, arc * (pivot ? .058 * lis((t - .21) / .3) : pied ? .058 : .048))
      point.x += s * arc * (pied ? .055 : .036)
      const rotation = p.depart.clone().slerp(p.rotation, u).premultiply(this.qi)
      if (pied) rotation.multiply(this.q2.setFromAxisAngle(V(1), .26 * arc))
      else rotation.multiply(this.q2.setFromAxisAngle(V(0, 0, 1), -s * .28 * arc))
      let poids = (c.impulsion ? 1 : w) * (p.ok ? 1 : .32)
      if (pied) poids *= c.mur ? (p.ok ? 1 : 1 - this.pend) : 0
      else if (repos) {
        // La main libre descend à côté du buste et se détend. En repartant,
        // le poignet remonte par le même arc sans traverser l'épaule.
        const tremble = Math.sin(22 * this.t) * repos
        const hanche = this.g.P[I['bras' + n]].clone().add(V(s * .157, -.44 + .023 * tremble, .026))
        point.lerp(hanche, repos)
        point.x += s * .22 * 4 * repos * (1 - repos)
        const libre = this.q2.setFromAxisAngle(V(0, 0, 1), -s * (1.34 + tremble * .19))
        rotation.slerp(libre, repos)
      }
      if (c.mode === 'sol') {
        if (point.y > 1.2) poids = 0
        base(V(0, 0, s), V(0, 1), rotation)
      }
      const os = pied ? [I['cuisse' + n], I['tibia' + n], I['pied' + n]] : [I['bras' + n], I['avb' + n], I['main' + n]]
      return { p, point, rotation, poids, os, arc, repos }
    })
    // Avant de plier chaque membre, rapprocher le bassin des appuis en
    // limite d'extension. La correction est commune aux quatre chaînes.
    if (c.mur && !c.courtMur && c.bond <= 0) {
      // À bout de bras, l'omoplate accompagne le poignet. Faire pivoter
      // la clavicule avant d'entraîner le bassin et de décoller un pied.
      let reajuste = false
      for (const { p, point, os, poids } of cibles) {
        if (p.pied || !p.ok || poids < .5) continue
        const epaule = this.g.P[os[0]], clav = PAR[os[0]]
        const bras = point.clone().sub(epaule)
        const effort = lis((bras.length() - .433) / .11) * poids
        if (!effort) continue
        const a = epaule.clone().sub(this.g.P[clav]).normalize()
        const axe = V().crossVectors(a, bras.normalize())
        if (axe.lengthSq() < 1e-6) continue
        const rotation = new Quaternion().setFromAxisAngle(axe.normalize(), effort * .42)
        const parent = this.g.Q[PAR[clav]]
        this.pose.q[clav].premultiply(parent.clone().invert().multiply(rotation).multiply(parent))
        reajuste = true
      }
      if (reajuste) this.g.de(this.pose)
      const delta = V(), d = V()
      for (let j = 0; j < 5; j++) for (const { os, point, poids, arc } of cibles) {
        const [a, b, e] = os, G = this.g.P
        const longueur = (G[a].distanceTo(G[b]) + G[b].distanceTo(G[e])) * .985
        d.copy(point).sub(G[a]).sub(delta)
        const l = d.length()
        if (l > longueur) delta.addScaledVector(d, (1 - longueur / l) * poids * (1 - arc))
      }
      delta.clampLength(0, .13 + .045 * lis(this.recul / .12))
      this.pose.p.add(delta); this.g.de(this.pose)
    }
    for (const { p, point, rotation, poids, os, arc, repos } of cibles) {
      const [a, b, e] = os, s = p.s
      // Garder les coudes sous les poignets. Quand la chaussure change
      // de carre, pivoter la jambe au décollement, encore en extension.
      const axe = point.clone().sub(this.g.P[a])
      let pole: Vector3
      if (p.pied) {
        const pivot = lis(p.t / .43)
        const carre = p.ancienneCarre + (p.carre - p.ancienneCarre) * pivot
        if (p.ancienneCarre !== p.carre && pivot > 0 && pivot < 1) {
          // Laisser passer le genou devant la hanche avant de replier
          // la jambe. Le pied libre effleure le mur en décrivant un arc.
          const allonge = bor(.819 - axe.length(), 0, .125) * (1 - carre ** 2)
          point.addScaledVector(axe.normalize(), allonge)
        }
        pole = V(s * (.92 - s * this.charge * .31) * carre, .12, .85)
      } else {
        // Partir de l'extérieur du bras et tourner vers le bas autour de
        // l'axe épaule-poignet. Une direction fixe peut s'inverser quand
        // le poignet passe au ras du visage.
        axe.normalize()
        const plie = lis((.34 - axe.y) / .48)
        const bas = .68 + .46 * plie + .34 * bor(axe.x * s)
        pole = V(s).applyAxisAngle(axe, -s * bas)
        // En traversée, l'axe du bras peut devenir presque horizontal.
        pole.lerp(V(s * .22, -1, -.38), lis((axe.x * s - .57) / .25))
        if (repos) pole.lerp(V(s * .6, -.15, -.88), lis(repos * 2))
      }
      const retrait = p.pied ? .173 + arc * .092 : .055 + arc * .075
      const paroi = c.mur && p.ok ? { n: ext, p: point.clone().addScaledVector(ext, -retrait - repos * .22), marge: p.pied ? .108 : .075 } : undefined
      this.ik(a, b, e, point, pole, poids, rotation, paroi)
      p.position.copy(this.g.P[e]).applyQuaternion(c.qr).add(c.pr)
      p.orientation.multiplyQuaternions(c.qr, this.g.Q[e])
      p.erreur = !p.ok ? 1 : poids > .95 && !this.sec ? p.position.distanceTo(p.cible) : 0
    }
  }
  /** Pieds posés sur les marches et les pentes ; le bassin descend au plus bas des deux. */
  private pieds(dt: number, c: Ado, w: number) {
    const G = this.g, d = [0, 0], ok = [false, false]; for (const [k, n] of [[0, 'G'], [1, 'D']] as const) { const f = G.P[I['pied' + n]], o = f.clone().setY(.55).applyQuaternion(c.qr).add(c.pr), h = this.w.rayon(o, V(0, -1, 0), 1.0); let y = 0; if (h) { y = h.point.y - c.pr.y; if (Math.abs(y) > .42) y = 0; else ok[k] = true } this.ap[k] += (y - this.ap[k]) * (1 - Math.exp(-18 * dt)); d[k] = this.ap[k] } void ok
    this.hanche += (Math.min(0, d[0], d[1]) - this.hanche) * (1 - Math.exp(-12 * dt)); const P = this.pose; P.p.y += this.hanche * w; G.de(P); for (const [k, n, s] of [[0, 'G', 1], [1, 'D', -1]] as const) { const p = G.P[I['pied' + n]], y = p.y - this.hanche * w, cible = p.clone(); cible.y = Math.max(y + d[k] * w - this.ecrT(y), .088 + d[k]); if (Math.abs(cible.y - p.y) < .004) continue; const ge = G.P[I['tibia' + n]], m = G.P[I['cuisse' + n]].clone().add(p).multiplyScalar(.5), pole = ge.clone().sub(m); if (pole.lengthSq() < .0004) pole.set(s * .1, 0, 1); pole.z += .06; this.ik(I['cuisse' + n], I['tibia' + n], I['pied' + n], cible, pole, 1) }
  }
  private ecrT(y: number) { return Math.min(0, this.ecr) * bor(1 - (y - .1) * 4) * 0 }
}
const PAIRES = Object.keys(I).filter(n => n.endsWith('G') && I[n.slice(0, -1) + 'D'] !== undefined).map(n => [I[n], I[n.slice(0, -1) + 'D']]), axe = Object.keys(I).filter(n => !/[GD]$/.test(n)).map(n => I[n])
/** Échange la gauche et la droite. */
function miroir(p: Pose) { const f = (q: Quaternion) => q.set(q.x, -q.y, -q.z, q.w); for (const k of axe) f(p.q[k]); for (const [a, b] of PAIRES) { const t = p.q[a].clone(); f(p.q[a].copy(p.q[b])); f(p.q[b].copy(t)) } p.p.x *= -1 }
void H; void HB
