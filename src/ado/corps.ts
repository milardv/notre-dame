// Déplacement de l'adolescent : course, escalade, sauts, franchissements, chutes. Même principe d'adhérence que l'écureuil, à taille humaine.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { dedans, type Commande, type Monde } from '../ecureuil/corps.ts'
import { anticiper, lisser, phase, sortie, type Geste } from './parcours.ts'
import { EAU } from '../monde/ville.ts'

export const RA = .28
const Y = new Vector3(0, 1, 0), G = 12.5, MI = .6
export type Mode = 'sol' | 'mur' | 'vol' | 'geste' | 'ko'
export type { Geste, Franchi } from './parcours.ts'
export type Reception = 'douce' | 'precision' | 'pliee' | 'roulade' | 'chute'
export class Ado {
  /** Centre de la sphère de contact : aux pieds debout, à mi-corps en escalade. */
  c = new Vector3(-30, RA, 0); n = new Vector3(0, 1, 0); v = new Vector3(); mode: Mode = 'sol'; air = 0; chuteY = 0; plane = false
  nl = new Vector3(0, 1, 0); cl = new Vector3(-30, 1, 0); avant = new Vector3(1, 0, 0); tourne = 0; vit = 0; dq = new Quaternion(); retours = 0
  /** Repère affiché : racine aux semelles. */
  pr = new Vector3(); qr = new Quaternion(); private dec = new Vector3(0, -RA, 0)
  geste?: Geste; elan = 0; chat = 0; approche = 0; private tampon = 0; private sursis = 0; private lance = 0; bond = 0; bondDir = new Vector3(); bloque = 0; bord = 0; hisse = 9; plafond = 9; etroit = false; ordre = new Vector3(); piedAppel = 1; impulsion = 0; dosMur = false; private lache = 0; private libre = 0; private fig = 0; private tEtroit = 0; private stable = 0
  saute?: (genre: 'course' | 'place' | 'mur' | 'prise' | 'bord') => void; atterrit?: (f: number, r: Reception) => void; plouf?: () => void; figure?: (nom: string) => void; franchit?: (g: Geste) => void; accroche?: (f: number) => void; frotte?: () => void
  private q = new Quaternion(); private a = new Vector3(); private b = new Vector3(); private p0 = new Vector3(); private s = new Vector3(); private d = new Vector3(); private trace: Vector3[] = []; private m: Monde
  constructor(m: Monde) { this.m = m }
  get vol() { return this.mode === 'vol' }
  /** Orientation moyenne de la paroi, sans le relief. */
  get moyenne() { return this.mode === 'mur' ? this.b.copy(this.np).normalize() : Y }
  get mur() { return this.mode === 'mur' }
  /** Vers le haut, dans le plan de la paroi. */
  haut(o = new Vector3()) { o.copy(Y).addScaledVector(this.nl, -this.nl.y); if (o.lengthSq() < .02) o.copy(this.avant).addScaledVector(this.nl, -this.avant.dot(this.nl)); return o.normalize() }
  poser(p: Vector3, face?: Vector3) {
    this.c.copy(p); const h = this.m.rayon(this.a.copy(p).addScaledVector(Y, .4), this.b.set(0, -1, 0), 4); if (h && h.point.y > p.y - 2.5) this.c.copy(h.point).addScaledVector(Y, RA); else { const g = this.m.proche(p); if (g) { this.n.copy(p).sub(g.point).normalize(); this.c.copy(g.point).addScaledVector(this.n, RA) } }
    this.n.copy(Y); this.nl.copy(Y); this.v.set(0, 0, 0); this.mode = 'sol'; this.geste = undefined; this.bloque = this.elan = this.bond = this.air = this.approche = this.chat = this.tampon = 0; this.montee = this.contour = this.piste = null; this.ref.set(0, -99, 0); this.hisse = 9; this.impulsion = this.stable = 0; if (face) this.avant.copy(face); this.avant.y = 0; if (this.avant.lengthSq() < .01) this.avant.set(1, 0, 0); this.avant.normalize(); this.dec.set(0, -RA, 0); this.pr.copy(this.c).add(this.dec); this.cadre(1); this.cl.copy(this.c).addScaledVector(Y, .95)
  }
  /** Déplace la sphère sans que le corps affiché ne saute. */
  private glisser(p: Vector3) { this.dec.add(this.c).sub(p); this.c.copy(p) }
  private retenir() { const s = this.s.copy(this.c).sub(this.p0), l = s.length(); if (l < 1e-7) return false; if (!this.m.rayon(this.p0, s.multiplyScalar(1 / l), l + .02)) return false; this.c.copy(this.p0); return true }
  /** Un pas collé à la surface ; faux si elle se dérobe. */
  private rouler(dt: number) {
    this.p0.copy(this.c); const x = this.n.x, y = this.n.y, z = this.n.z; this.c.addScaledVector(this.v, dt)
    for (let k = 0; k < 2; k++) { const g = this.m.proche(this.c, RA * 2.6); if (!g) return false; const w = this.b.copy(this.c).sub(g.point), l = w.length(); if (l < 1e-6) w.copy(this.n); else w.multiplyScalar(1 / l); if (k && l > RA * .94) break; if (this.n.dot(w) > -.999) { this.q.setFromUnitVectors(this.n, w); this.v.applyQuaternion(this.q) } this.n.copy(w); this.c.copy(g.point).addScaledVector(w, RA) }
    if (this.retenir()) { this.n.set(x, y, z); this.v.multiplyScalar(.5); this.v.addScaledVector(this.n, -this.v.dot(this.n)) } return true
  }
  private suivre(dt: number) { const N = Math.max(1, Math.ceil(this.v.length() * dt / (RA * .4))); for (let i = 0; i < N; i++) if (!this.rouler(dt / N)) return false; return true }
  /** Passe des pieds à mi-corps en remontant le long de la paroi ; peut franchir l'arête au passage. */
  private monter(l = MI) { const p = this.c.clone(), v = this.v.clone(), c0 = this.dec.clone(), n0 = this.n.clone(); let ok = false; for (let k = 0; k < 12; k++) { this.v.copy(Y).addScaledVector(this.n, -this.n.y); if (this.v.lengthSq() < .05) break; this.v.normalize(); if (!this.rouler(l / 12)) break; if (this.n.y > .7) { ok = true; break } } const f = this.c.clone(); this.c.copy(p); this.dec.copy(c0); this.glisser(f); this.v.copy(v); if (!ok) { this.v.addScaledVector(this.n, -this.v.dot(this.n)) } void n0; return ok }
  private descendre() { const h = this.m.rayon(this.c, this.a.set(0, -1, 0), MI + RA), d = h ? Math.max(0, h.distance - RA) : MI; this.glisser(this.a.copy(this.c).addScaledVector(Y, -d)); const g = this.m.proche(this.c, RA); if (g) { const w = this.b.copy(this.c).sub(g.point), l = w.length(); if (l > 1e-5) this.c.copy(g.point).addScaledVector(w, RA * 1.02 / l) } }
  private agripper(f: number) { this.mode = 'mur'; this.geste = undefined; this.air = 0; this.bond = 0; const haut = this.monter(); if (haut) { this.debout(); return } if (this.c.distanceTo(this.ref) > 2.2) { this.np.copy(this.n).setY(0); if (this.np.lengthSq() < .01) this.np.copy(this.avant).negate() } this.contour = null; if (this.c.distanceTo(this.ref) > 2.2) { this.hm = this.c.y; this.thm = 0; this.ref.copy(this.c) } this.impulsion = this.elan > 0 && this.v.y > 2.8 && Math.abs(this.n.y) < .35 ? .46 : 0
    if (this.impulsion || this.courtMur) this.nl.copy(this.n)
    if (this.impulsion) this.v.y = Math.min(4.5, this.v.y)
    this.accroche?.(f)
  }
  private debout() { this.mode = 'sol'; this.hisse = 0; this.stable = 0; this.v.multiplyScalar(.45); this.v.y = 0; this.bord = 0; const f = this.a.copy(this.nl).multiplyScalar(-1); f.y = 0; if (f.lengthSq() > .1 && this.v.lengthSq() < .5) this.avant.copy(f.normalize()) }
  private envol(genre: 'course' | 'place' | 'mur' | 'prise' | 'bord') { this.mode = 'vol'; this.air = 0; this.libre = .12; this.chuteY = this.c.y; this.fig = 0; this.lance = genre === 'bord' ? 0 : 1; this.approche = 0; this.saute?.(genre) }
  /** Hauteur du dessus de l'obstacle devant soi, depuis les pieds ; -1 si rien d'accessible. */
  private dessus(dir: Vector3, loin: number) { const o = this.a.copy(this.c).addScaledVector(dir, loin), up = this.m.rayon(this.c, Y, 2.9), h = (up ? up.distance - .1 : 2.9); o.y = this.c.y + h; const r = this.m.rayon(o, this.b.set(0, -1, 0), h + RA + .4); return r && r.distance > .15 && this.m.rayon(r.point.clone().addScaledVector(Y, .05), Y, 1.1) === null ? { h: r.point.y - (this.c.y - RA), p: r.point.clone() } : null }
  private marche(dir: Vector3) {
    const o = this.dessus(dir, RA + .16) ?? this.dessus(dir, RA + .3)
    if (!o || o.h > .5 || o.h < .02) return false
    const p = o.p.clone().addScaledVector(Y, RA + .01)
    if (this.m.proche(p, RA * .8)) return false
    this.glisser(p); this.n.copy(Y)
    return true
  }
  private engager(g: Geste) {
    this.geste = g; this.mode = 'geste'; this.franchit?.(g)
    this.elan = this.impulsion = this.stable = this.bord = 0
    this.hisse = 9
  }
  maj(dt: number, k: Commande) {
    // Saut mémorisé un instant avant l'appel, et toléré juste après le bord
    if (k.saut) this.tampon = .14; else this.tampon -= dt; this.sursis = this.mode === 'sol' ? .11 : this.sursis - dt; this.chat = Math.max(0, this.chat - dt); if (this.mode === 'sol' && this.tampon > 0 && !this.bloque) k.saut = true
    if (this.mode === 'vol' && k.saut && this.sursis > 0 && this.lance === 0) { this.v.y = 5.2; this.envol('course'); this.sursis = 0; k.saut = false }
    const T = this.trace; if (dedans(this.c)) { this.retours++; T.splice(-4); this.poser(T.at(-1) ?? new Vector3(-34, .1, 3)) } else if (this.mode === 'sol' && (!T.length || T[T.length - 1].distanceToSquared(this.c) > 1.5)) { T.push(this.c.clone()); if (T.length > 60) T.shift() }
    this.bloque = Math.max(0, this.bloque - dt); this.lache -= dt; this.bond = Math.max(0, this.bond - dt); this.impulsion = Math.max(0, this.impulsion - dt); this.elan = Math.max(0, this.elan - dt); this.hisse += dt; this.ordre.copy(k.dir).multiplyScalar(k.vite); this.dosMur = false
    if (this.mode === 'ko') { this.v.multiplyScalar(Math.exp(-5 * dt)); this.v.y = 0; if (!this.suivre(dt)) this.v.set(0, 0, 0); if (!this.bloque) this.mode = 'sol' } else if (this.mode === 'sol') this.sol(dt, k); else if (this.mode === 'mur') this.escalade(dt, k); else if (this.mode === 'vol') this.voler(dt, k); else this.script(dt)
    if (this.c.y < EAU + .15) { this.plouf?.(); return } this.cadre(dt)
  }
  private sol(dt: number, k: Commande) {
    const fige = this.bloque > 0, h = this.a.set(k.dir.x, 0, k.dir.z), l = h.length(); if (l > .01) h.divideScalar(l); const dir = this.d.copy(h).clone(); let vite = fige ? this.v.length() : l > .01 ? k.vite : 0; if (this.plafond < 1.62) vite = Math.min(vite, 2.1)
    if (!fige) { const va0 = this.v.length(), tourneFort = va0 > 4 && this.v.dot(h) < va0 * .3; this.v.lerp(h.multiplyScalar(vite), 1 - Math.exp(-(vite < .1 ? (va0 > 5 ? 6 : 10) : va0 > 4 && vite > va0 ? 2.6 : tourneFort ? 4.5 : 8) * dt)) } this.v.addScaledVector(this.n, -this.v.dot(this.n))
    // L'appel précède le contact. Un saut ou une figure demandés au clavier restent prioritaires.
    if (!fige && !k.saut && !k.figure && l > .01 && this.v.length() > 2.15 && this.n.y > .9) {
      const course = this.v.clone().setY(0).normalize()
      const g = anticiper(this.m, this.c, course, this.v.length(), RA, this.piedAppel)
      if (g) { this.engager(g); return }
    }
    // Au bord du vide : on s'arrête, on insiste pour descendre, on sprinte pour s'élancer
    const va = this.v.length(); if (va > .3 && !fige) { const e = this.b.copy(this.v).setY(0).normalize(), av = .3 + va * .045; if (!this.m.rayon(this.c, e, av + .1)) { const o = this.s.copy(this.c).addScaledVector(e, av); if (!this.m.rayon(o, this.a.set(0, -1, 0), RA + .62)) { if (k.vite > 6 && l > .01) { this.v.y = 2.6; this.envol('bord'); return } this.bord += dt; if (this.bord < .55 && k.vite > 2) { this.v.multiplyScalar(Math.exp(-26 * dt)) } else this.v.setLength(Math.min(va, 1.3)) } else this.bord = 0 } } else if (l < .01) this.bord = 0
    // Passe-muraille : on quitte le sol avant de toucher le mur, jambe d'appel tendue
    if (va > 3.8 && !fige && !k.saut && !k.figure && l > .01) { const e = this.b.copy(this.v).setY(0).normalize().clone(), r = this.m.rayon(this.s.copy(this.c).addScaledVector(Y, .75), e, .3 + va * .15); if (r && r.distance > .2) { const d = this.m.rayon(this.s.copy(this.c).addScaledVector(Y, 1.25), e, r.distance + .5); if (d) { this.v.y = 2.9; this.envol('course'); this.libre = 0; this.approche = va; return } } }
    if (k.saut && !fige) { const g = va > 2.2 ? 'course' : 'place'; if (this.plafond > 1.9) { this.tampon = 0; this.v.y = g === 'course' ? 5.2 : 5.7; if (l > .01 && g === 'place') this.v.addScaledVector(dir, 2); this.envol(g); return } }
    if (k.figure && !fige) { this.acrobatie(k); return }
    const v0 = this.v.clone(); if (!this.suivre(dt)) { this.v.copy(v0); this.v.y = Math.min(0, this.v.y); this.envol('bord'); return }
    if (this.n.y < .62) {
      const face = v0.x * this.n.x + v0.z * this.n.z
      if (face < 0) { // une paroi : enjamber, franchir ou grimper
        const d = this.a.set(-this.n.x, 0, -this.n.z).normalize().clone(), vv = v0.length(); if (!fige && this.marche(d)) return; if (fige || l < .01) { this.n.copy(Y); this.v.set(0, 0, 0); this.recaler(); return }
        this.v.copy(v0); const t = this.b.copy(v0).addScaledVector(this.n, -v0.dot(this.n)), biais = t.length() / Math.max(vv, .1); if (vv > 3.2) { this.elan = biais > .75 ? 1.15 : .62; this.v.copy(t).addScaledVector(Y, biais > .75 ? 1.6 : vv * .85).setLength(Math.min(6.4, vv * (biais > .75 ? .95 : .85))) } else this.v.copy(Y).multiplyScalar(1.4); this.mode = 'mur'; this.v.addScaledVector(this.n, -this.v.dot(this.n)); const e = this.elan; this.agripper(e ? 2 : 1); this.elan = e
      } else if (this.bord > .5 || k.vite < 2.2 && l > .01) { this.mode = 'mur'; this.bord = 0; this.bond = 0; const c = this.c.clone(); this.v.copy(Y).multiplyScalar(-1); for (let i = 0; i < 10; i++) { this.v.copy(Y).addScaledVector(this.n, -this.n.y).multiplyScalar(-1); if (this.v.lengthSq() < .02) this.v.copy(dir); this.v.normalize(); if (!this.rouler(.055)) break } const f = this.c.clone(); this.c.copy(c); this.glisser(f); this.v.set(0, -.6, 0); this.accroche?.(0) }
      else if (this.n.y < .5) { this.v.copy(v0); this.envol('bord') }
    }
    if ((this.tEtroit -= dt) < 0) { this.tEtroit = .15; const u = this.m.rayon(this.c, Y, 1.7); this.plafond = u ? u.distance + RA : 9; let vide = 0; if (va < 2) for (let i = 0; i < 4; i++) { const an = Math.atan2(this.avant.z, this.avant.x) + i * Math.PI / 2; this.a.set(Math.cos(an) * .36, 0, Math.sin(an) * .36).add(this.c); if (!this.m.rayon(this.a, this.b.set(0, -1, 0), RA + .5)) vide++ } this.etroit = vide > 1 }
  }
  private recaler() { const g = this.m.rayon(this.c, this.a.set(0, -1, 0), RA * 2.5); if (g) this.c.y = g.point.y + RA }
  private np = new Vector3(0, 0, 1); private rp = new Vector3(); private tb = 0; private contour: { a: Vector3; m: Vector3; b: Vector3; t: number} | null = null; contours = 0
  /** Coincé sous un surplomb : s'écarter de la paroi, passer devant et se raccrocher plus loin. */
  private passer(dir: Vector3, large = false): boolean {
    const N = this.np.clone().normalize(), c = this.c, o = new Vector3(), p = new Vector3(), libre = (a: Vector3, b: Vector3) => { const d = b.clone().sub(a), l = d.length(); return !this.m.rayon(a, d.divideScalar(l), l + RA * .6) }; const D = dir.clone().addScaledVector(N, -dir.dot(N)); if (D.lengthSq() < .05) return false; D.normalize()
    for (const s of [.35, .6, .9, 1.3, 1.8]) for (const l of [.55, .9, 1.35, 1.9]) { o.copy(c).addScaledVector(N, s); if (!libre(c, o)) break; p.copy(o).addScaledVector(D, l); if (!libre(o, p) || this.m.proche(p, RA * .7)) continue; const h = this.m.rayon(p, N.clone().negate(), s + .7), b = new Vector3(); if (h) { b.copy(h.point).addScaledVector(N, RA * 1.04); if (b.distanceTo(p) > s + .5) continue } else { const v = this.m.rayon(p.clone().addScaledVector(N, -s - .1), new Vector3(0, -1, 0), 1.2); if (!v) continue; b.copy(v.point).addScaledVector(Y, RA * 1.04) } if (this.m.proche(b, RA * .85) || b.distanceTo(c) < .4) continue; this.contour = { a: c.clone(), m: o.clone().lerp(p, .6).addScaledVector(N, .1), b, t: 0 }; this.bond = .5; this.contours++; this.saute?.('prise'); return true }
    if (!large) return false
    // Derrière une colonnette ou dans une niche : ressortir en façade, un peu plus haut ou sur le côté
    const S = new Vector3().crossVectors(D, N).normalize(); for (const l of [.7, 1.1, 1.6, 2.2, 2.9]) for (const e of [0, .5, -.5, 1, -1, 1.6, -1.6]) { p.copy(c).addScaledVector(D, l).addScaledVector(S, e).addScaledVector(N, 2.4); if (this.m.proche(p, RA)) continue; const h = this.m.rayon(p, N.clone().negate(), 4); if (!h) continue; const b = h.point.clone().addScaledVector(N, RA * 1.05); if (this.m.proche(b, RA * .8) || b.distanceTo(c) > 3.4) continue; const g = this.m.proche(b, RA * 1.4); if (!g || b.y - g.point.y < -.2) continue; this.contour = { a: c.clone(), m: c.clone().lerp(b, .5).addScaledVector(N, .75), b, t: 0 }; this.bond = .5; this.contours++; this.np.copy(N); this.saute?.('prise'); return true }
    return this.issue()
  }
  private piste: Vector3[] | null = null; private tissue = 0; private tpiste = 0
  /** Niche ou galerie fermée : cherche de proche en proche, sans quitter la pierre de plus d'un bras, un passage qui remonte. */
  private issue(): boolean {
    if (this.tissue > 0) return false; this.tissue = 2.5; const P = .45, c = this.c, vu = new Map<string, number>(), F: { p: Vector3; j: number; x: number; y: number; z: number }[] = [{ p: c.clone(), j: -1, x: 0, y: 0, z: 0 }], d = new Vector3(), D = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]; vu.set('0,0,0', 0)
    for (let i = 0; i < F.length && F.length < 1500; i++) { const f = F[i]; if (f.y >= 3 && this.m.proche(f.p, .75) && !this.m.rayon(f.p, Y, 1.8)) { const L: Vector3[] = []; for (let k = i; k >= 0; k = F[k].j) L.unshift(F[k].p); this.piste = L; this.tpiste = 0; this.contours++; return true }
      for (const [x, y, z] of D) { const X = f.x + x, Z = f.z + z, H = f.y + y, id = X + ',' + H + ',' + Z; if (Math.abs(X) > 13 || Math.abs(Z) > 13 || H < -10 || H > 6 || vu.has(id)) continue; const q = new Vector3(c.x + X * P, c.y + H * P, c.z + Z * P); if (this.m.rayon(f.p, d.set(x, y, z), P + RA * .8)) continue; vu.set(id, 1); if (this.m.proche(q, RA * .8) || !this.m.proche(q, 1.15)) continue; F.push({ p: q, j: i, x: X, y: H, z: Z }) } }
    return false
  }
  /** Suit le passage trouvé en restant accroché. */
  private suivrePiste(dt: number, k: Commande) {
    const L = this.piste!; this.tpiste += dt; while (L.length > 1 && this.c.distanceTo(L[0]) < .34) L.shift(); const d = this.a.copy(L[0]).sub(this.c), l = d.length(); this.v.lerp(d.multiplyScalar(2.6 / Math.max(.01, l)), 1 - Math.exp(-9 * dt)); this.c.addScaledVector(this.v, Math.min(dt, l / Math.max(.1, this.v.length()))); const g = this.m.proche(this.c, 1.3); if (g) { const w = this.b.copy(this.c).sub(g.point); if (w.lengthSq() > 1e-4) { const e = w.length(); this.n.lerp(w.divideScalar(e), 1 - Math.exp(-7 * dt)).normalize(); if (e < RA * .8) this.c.addScaledVector(w, RA * .8 - e) } }
    if (k.lacher || k.saut || this.tpiste > 9 || k.dir.lengthSq() < .01 && this.tpiste > .3 || L.length === 1 && this.c.distanceTo(L[0]) < .2) { this.piste = null; this.hm = -99; this.tb = 0; this.np.copy(this.n).setY(0); if (this.np.lengthSq() < .01) this.np.copy(this.avant).negate() }
  }
  private hm = 0; private thm = 0; private ref = new Vector3()
  private montee?: { g: Geste; de: Vector3; t: number } | null
  private escalade(dt: number, k: Commande) {
    this.tissue -= dt; if (this.piste) { this.suivrePiste(dt, k); if (this.piste) return }
    if (this.contour) { const q = this.contour; q.t = Math.min(1, q.t + dt / .52); const u = q.t * q.t * (3 - 2 * q.t), w = 1 - u; this.v.copy(this.c).negate(); this.c.set(0, 0, 0).addScaledVector(q.a, w * w).addScaledVector(q.m, 2 * u * w).addScaledVector(q.b, u * u); this.v.add(this.c).divideScalar(Math.max(dt, .001)); this.bond = Math.max(.07, .5 * (1 - q.t)); if (q.t >= 1) { this.contour = null; this.v.setLength(Math.min(1.5, this.v.length())); this.bond = 0; this.tb = 0; const g = this.m.proche(this.c, RA * 2); if (g) this.n.copy(this.c).sub(g.point).normalize() } else this.n.lerp(this.np, .1).normalize(); return }
    if (k.saut || k.lacher || k.dir.y < -.15 || Math.abs(k.dir.dot(this.np.clone().cross(Y))) > .7) this.montee = null
    if (!this.montee && !k.saut && !k.lacher && !this.bond && !this.elan && k.dir.y > .55 && Math.abs(this.n.y) < .19 && this.n.dot(this.nl) > .94) {
      const g = sortie(this.m, this.c, this.n, RA, this.piedAppel)
      if (g?.rampe) this.montee = { g, de: this.c.clone(), t: 0 }
      else if (g) { this.engager(g); return }
    }
    if (this.montee) {
      // Rester en grimpe à quatre appuis jusqu'à portée de la main courante.
      const m = this.montee, g = m.g
      const allure = k.vite > 6 ? .86 : k.vite > 2 ? .54 : .26
      m.t = Math.min(1, m.t + dt * allure * Math.max(0, k.dir.y) / m.de.distanceTo(g.a))
      this.v.copy(this.c).negate()
      this.c.lerpVectors(m.de, g.a, m.t).addScaledVector(g.dir, -.205 * Math.sin(Math.PI * m.t))
      this.v.add(this.c).divideScalar(dt)
      if (m.t === 1) { this.montee = null; g.cote = this.piedAppel; this.engager(g) }
      return
    }
    const envers = this.b.copy(this.n).setY(0).dot(this.np) < -.25 * this.np.length(), monte = !!k.voulu && k.dir.lengthSq() > .01 && k.voulu.y > .5; if ((!envers || !monte) && this.b.lengthSq() > .3) this.np.lerp(this.b, 1 - Math.exp(-1.6 * dt)); if (envers && monte) k.dir.copy(k.voulu!).addScaledVector(this.n, -k.voulu!.dot(this.n)).normalize();
    if (!monte || this.c.y > this.hm + .12 || Math.hypot(this.c.x - this.ref.x, this.c.z - this.ref.z) > 2) { this.hm = this.c.y; this.thm = 0; this.ref.copy(this.c) } else if ((this.thm += dt) > (envers || this.n.y < -.8 ? .5 : 1.3) && this.bond <= 0) { this.thm = 0; if (this.passer(k.voulu!, true)) { this.hm = -99; return } }
    if (this.np.lengthSq() < .01) this.np.copy(this.nl)
    // Au changement de sens, le freinage ne constitue pas un obstacle.
    if (k.dir.lengthSq() < .01 || this.bond > 0 || this.v.dot(k.dir) < -.01 || this.c.distanceToSquared(this.rp) > .0025) {
      this.rp.copy(this.c); this.tb = 0
    } else if ((this.tb += dt) > .3) {
      this.tb = 0
      if (this.passer(k.voulu ?? k.dir, monte)) return
    }
    // Un pas de 40 à 45 cm par membre. Le contrôle lent doit aussi pouvoir
    // progresser sans déclencher le contournement automatique d'un obstacle.
    const l = k.dir.length(), allure = k.vite > 6 ? .78 : k.vite > 2 ? .36 : k.vite > 0 ? .25 : 0
    const vm = allure * (1 - .2 * Math.max(0, -this.n.y) - .12 * Math.max(0, -k.dir.y))
    const cible = this.a.copy(k.dir).multiplyScalar(vm), va = this.v.length()
    if (this.impulsion > 0) {
      // La poussée de la jambe d'appel s'épuise avant la reprise sur les bras.
      this.v.lerp(cible, 1 - Math.exp(-1.25 * dt))
      this.v.y = Math.max(cible.y, this.v.y - 5.4 * dt)
    } else if (this.courtMur) {
      this.v.lerp(cible, 1 - Math.exp(-1.15 * dt))
      this.v.y -= 2.45 * dt
    } else if (this.bond <= .08) this.v.lerp(cible, 1 - Math.exp(-(va > 1.3 ? 6 : 12) * dt))
    this.v.addScaledVector(this.n, -this.v.dot(this.n)); if (va > 3.2 && this.v.y < -2) this.frotte?.()
    if (k.lacher) { this.lache = .45; this.descendre(); this.v.copy(this.n).multiplyScalar(1.1); this.envol('bord'); return }
    if (k.saut) {
      if (this.courtMur && Math.hypot(this.v.x, this.v.z) > 2.4) { const w = this.nl.clone().setY(0).normalize(), t = this.v.clone().setY(0); this.descendre(); this.v.copy(t).multiplyScalar(.95).addScaledVector(w, 3.9).addScaledVector(Y, 4.7); this.elan = 0; this.lache = .25; this.envol('course'); return }
      const U = this.haut(this.s), bas = l > .01 ? k.dir.dot(U) : -1; if (l > .01 && bas > -.4 && this.bond < .1) { this.bondDir.copy(k.dir); this.v.copy(k.dir).multiplyScalar(k.vite > 6 ? 6.6 : 5.6); this.bond = .5; this.elan = this.impulsion = 0; this.saute?.('prise') }
      else { const w = this.nl.clone().setY(Math.max(0, this.nl.y) * .3).normalize(); this.descendre(); this.v.copy(w).multiplyScalar(4.3).addScaledVector(Y, 5.2); this.avant.copy(w).multiplyScalar(-1).setY(0).normalize(); this.lache = .3; this.envol('mur'); this.fig = 1; return }
    }
    if (!this.suivre(dt)) { this.descendre(); this.envol('bord'); return }
    // Arrivée sur un replat : on se rétablit, sauf si la paroi continue juste derrière
    if (this.n.y > .62) {
      this.stable += dt
      // Sur un bandeau étroit, le mur suivant est à portée de bras.
      // Conserver les mains en appui et l'orientation verticale du buste.
      const f = this.a.copy(this.np).setY(0).negate().normalize()
      const suite = l > .01 && k.dir.dot(f) > -.2 && f.lengthSq() > .5 &&
        (this.m.rayon(this.c, f, .72) || this.m.rayon(this.b.copy(this.c).addScaledVector(Y, .52), f, .72))
      if ((!suite && this.stable > .04) || this.stable > 1.65) this.debout()
    } else this.stable = 0
    // Le sol sous les pieds
    if (this.mode === 'mur' && this.v.y < .05 && !(this.bond > .1)) { const h = this.m.rayon(this.c, this.a.set(0, -1, 0), 1.0); if (h && (this.v.y < -.12 ? h.distance < .9 : h.distance < .42)) { const nrm = this.m.rayon(this.b.copy(h.point).addScaledVector(this.nl, .1).addScaledVector(Y, .1), this.s.set(0, -1, 0), .3); if (nrm && Math.abs(nrm.point.y - h.point.y) < .08) { this.glisser(this.a.copy(h.point).addScaledVector(Y, RA)); this.mode = 'sol'; this.n.copy(Y); this.v.set(0, 0, 0); this.hisse = 9; this.avant.copy(this.nl).multiplyScalar(-1).setY(0).normalize() } } }
  }
  private acrobatie(k: Commande) { const va = this.v.length(), f = va > 5 ? 'saut_main' : va > 1.5 ? 'roue' : 'arriere'; if (f === 'arriere') { if (this.plafond < 2.4) return; this.v.set(-this.avant.x * .8, 5.4, -this.avant.z * .8); this.envol('place'); this.fig = 1; this.figure?.('arriere'); return } this.bloque = f === 'roue' ? 1.05 : 1.15; this.v.setLength(f === 'roue' ? 2.9 : 4.2); void k; this.figure?.(f) }
  private voler(dt: number, k: Commande) {
    this.air += dt; this.libre -= dt; const h = this.a.set(k.dir.x, 0, k.dir.z), l = h.length(); if (l > .01) { h.divideScalar(l); this.v.addScaledVector(h, 6 * dt); const o = this.b.copy(this.c).addScaledVector(Y, .8), r = this.v.y < 2 && this.lache < 0 ? this.m.rayon(o, this.s.copy(h), 1) : null; if (r) this.v.addScaledVector(h, 16 * dt) } const vh = Math.hypot(this.v.x, this.v.z); if (vh > 8.4) { this.v.x *= 8.4 / vh; this.v.z *= 8.4 / vh }
    if ((k.saut || k.figure) && this.air > .1 && this.fig < 3) { this.fig++; const av = l > .01 ? h.dot(this.avant) : 0, la = l > .01 ? this.avant.x * h.z - this.avant.z * h.x : 0; if (this.v.y > -5) this.v.y = Math.max(this.v.y + 1.2, 2.6); this.figure?.(l < .01 ? 'arriere' : av > .6 ? (this.fig % 2 ? 'avant' : 'vrille') : av < -.5 ? 'arriere' : la > 0 ? 'cote' : 'cote-') }
    this.v.y = Math.max(-30, this.v.y - G * dt * (this.v.y > 0 && !k.tenu ? 1.25 : 1)); if (this.v.y > 0 && this.m.rayon(this.c, Y, 1.52)) this.v.y *= -.1; if (this.v.y > 0) this.chuteY = Math.max(this.chuteY, this.c.y)
    const N = Math.max(1, Math.ceil(this.v.length() * dt / (RA * .5))); for (let i = 0; i < N && this.mode === 'vol'; i++) { this.p0.copy(this.c); this.c.addScaledVector(this.v, dt / N); this.toucher(l > .01 ? h : null); if (this.retenir()) this.v.multiplyScalar(-.1) }
  }
  private toucher(h: Vector3 | null) {
    const g = this.m.proche(this.c, RA * 1.5); if (!g) return; const w = this.b.copy(this.c).sub(g.point), l = w.length() || 1e-6; w.multiplyScalar(1 / l); const vers = -this.v.dot(w); if (this.libre > 0 && vers < 1.5) { if (l < RA) this.c.copy(g.point).addScaledVector(w, RA); return }
    if (w.y > .62) { if (l > RA * 1.04 || vers <= 0) return; const f = -this.v.y, vh = Math.hypot(this.v.x, this.v.z), recule = this.v.x * this.avant.x + this.v.z * this.avant.z < -1; this.n.copy(w); this.c.copy(g.point).addScaledVector(w, RA); this.v.y = 0; this.mode = 'sol'; this.bord = 0; this.hisse = 9
      const r: Reception = f < 6.6 ? (f > 3.6 && !h ? 'precision' : 'douce') : f < 18 && (vh > 2.4 && !recule || f > 13 && h) ? 'roulade' : f < 13 ? 'pliee' : 'chute'; if (r === 'precision') { this.v.multiplyScalar(.12); this.bloque = .1 } else if (r === 'pliee') { this.bloque = .16 + (f - 6.6) * .035; this.v.multiplyScalar(.25) } else if (r === 'roulade') { this.bloque = .82; if (h && vh < 2.4) this.v.copy(h).multiplyScalar(3); this.v.setLength(Math.max(3.6, Math.min(5.5, vh))) } else if (r === 'chute') { this.mode = 'ko'; this.bloque = 3.1; this.v.multiplyScalar(.5) } this.atterrit?.(f, r); return }
    if (l < RA * 1.25 && vers > -.4 && this.lache < 0 && this.libre <= 0) { const f = this.v.length(), vy = this.v.y; this.n.copy(w); this.c.copy(g.point).addScaledVector(w, RA); const va = this.approche; this.v.addScaledVector(w, vers); this.v.y = vy > 0 ? Math.min(vy, 4.5) : Math.max(vy, -9); if (va > 0) { const t = Math.hypot(this.v.x, this.v.z), biais = t / Math.max(.1, va); this.elan = biais > .7 ? .88 : .6; if (biais > .7) this.v.y = 1.9; else { this.v.multiplyScalar(.4); this.v.y = 5.4 - .16 * (va - 5.2) ** 2 } } else this.chat = f > 2.5 ? .42 : 0; if (this.v.length() > 9) this.v.setLength(9); const e = this.elan; this.approche = 0; this.agripper(f); this.elan = e; return }
    if (l < RA) { this.c.copy(g.point).addScaledVector(w, RA); if (vers > 0) this.v.addScaledVector(w, vers) }
  }
  private script(dt: number) {
    const g = this.geste!
    g.t = Math.min(1, g.t + dt / g.d)
    const t = phase(g), hisser = g.nom === 'retablir', haut = hisser || g.nom === 'monter'
    if (haut) {
      // La hanche reste hors de l'arête tant que le genou n'est pas passé.
      const avant = hisser ? .08 : .53
      const u = avant * lisser(t / .49) + (1 - avant) * lisser((t - .47) / .56)
      this.c.lerpVectors(g.a, g.b, t === 1 ? 1 : u)
      this.c.y = g.a.y + (g.b.y - g.a.y) * lisser((t - .045) / .83)
      if (g.rampe) this.c.y += .91 * lisser((t - .12) / .42) * lisser((1 - t) / .33)
    } else {
      this.c.lerpVectors(g.a, g.b, g.t)
      // Seule la montée du centre de masse déplace la caméra. Le groupé
      // des jambes fournit le reste du dégagement au-dessus de l'obstacle.
      const h = g.bord.y - (g.a.y + g.b.y) * .5 + RA
      this.c.y += Math.max(.18, h - .48) * 4 * t * (1 - t)
    }
    this.v.copy(g.dir).multiplyScalar(g.v * (haut ? .55 : .9)); this.n.copy(Y)
    if (t < 1) return
    this.geste = undefined
    const sol = this.m.rayon(this.c, this.a.set(0, -1, 0), RA + .48)
    if (sol) {
      this.glisser(sol.point.clone().addScaledVector(Y, RA))
      this.mode = 'sol'
      if (haut && this.ordre.lengthSq() < .01) this.v.set(0, 0, 0)
      if (!haut || g.rampe) this.atterrit?.(Math.min(5.5, 2.4 + (g.bord.y - sol.point.y) * 2), 'douce')
    } else {
      this.v.y = -1.5; this.envol('bord'); this.air = .2; this.libre = 0
    }
  }
  /** Oriente et place le corps affiché. */
  private x = new Vector3(); private y = new Vector3(); private z = new Vector3(); private o = new Vector3(); private qc = new Quaternion()
  get courtMur() { return this.mode === 'mur' && !this.impulsion && this.elan > 0 && this.v.length() > 3 && this.bond <= 0 }
  private cadre(dt: number) {
    const sec = dt >= 1, l = (k: number) => sec ? 1 : 1 - Math.exp(-k * dt), mur = this.mode === 'mur', X = this.x, A = this.y, F = this.z; this.vit = this.v.length(); const cn = mur ? (this.stable > 0 && this.np.lengthSq() > .1 ? this.np : this.n) : Y; if (this.nl.dot(cn) < -.95) this.nl.addScaledVector(this.avant, .2).normalize(); this.nl.lerp(cn, l(mur ? 6.5 : 10)).normalize()
    let an = 0; const vh = this.o.copy(this.v).setY(0); if (!mur && !(this.mode === 'vol' && this.fig) && this.mode !== 'ko' && vh.length() > .35) { vh.normalize(); an = Math.atan2(vh.x * this.avant.z - vh.z * this.avant.x, vh.dot(this.avant)); this.avant.applyAxisAngle(Y, an * l(this.mode === 'vol' ? 4 : 11)) } this.avant.normalize(); this.tourne += (Math.max(-1, Math.min(1, an * 1.2)) - this.tourne) * l(8)
    let r = 14; if (mur) { this.haut(A); if (this.courtMur) { A.multiplyScalar(.82).addScaledVector(this.nl, .53).normalize(); F.copy(this.v); r = 15 } else { F.copy(this.nl).multiplyScalar(-1); r = 8.5 } if (this.nl.y < .6) { this.avant.copy(this.nl).multiplyScalar(-1).setY(0); if (this.avant.lengthSq() < .01) this.avant.set(1, 0, 0); this.avant.normalize() } } else { A.copy(Y); const a = Math.min(1, this.vit / 7); if (this.mode === 'sol') { X.crossVectors(Y, this.avant); A.addScaledVector(X, this.tourne * .34 * a).normalize() } F.copy(this.avant); if (this.mode === 'vol') r = 9 }
    F.addScaledVector(A, -F.dot(A)); if (F.lengthSq() < 1e-4) F.copy(this.avant).addScaledVector(A, -this.avant.dot(A)); F.normalize(); X.crossVectors(A, F); const m = this.qc; matrice(X, A, F, m); if (sec) this.qr.copy(m); else this.qr.slerp(m, l(r))
    if (this.courtMur) {
      // Pivoter autour du bassin au premier pas, sans enfoncer la hanche
      // dans la paroi pendant la rotation du repère de la course.
      const u = lisser((.88 - this.elan) / .16)
      this.o.set(0, -.93, 0).applyQuaternion(this.qr).addScaledVector(this.nl, .18 + .065 * u).addScaledVector(Y, .07 + .32 * u)
      this.dec.copy(this.o)
    } else if (mur) this.o.copy(this.haut(this.a)).multiplyScalar(-.93)
    else this.o.set(0, -RA, 0)
    if (this.geste?.nom === 'retablir') this.o.y = -.93 + (.93 - RA) * lisser((this.geste.t - .22) / .58)
    this.dec.lerp(this.o, l(mur ? 9 : this.hisse < .7 ? 5.5 : 11)); this.pr.copy(this.c).add(this.dec); this.o.set(0, mur ? 1.12 : 1.05, 0).applyQuaternion(this.qr).add(this.pr); this.cl.lerp(this.o, l(20)); if (this.cl.distanceToSquared(this.o) > 4) this.cl.copy(this.o)
  }
}
const M = new Matrix4(), matrice = (x: Vector3, y: Vector3, z: Vector3, q: Quaternion) => q.setFromRotationMatrix(M.makeBasis(x, y, z))
