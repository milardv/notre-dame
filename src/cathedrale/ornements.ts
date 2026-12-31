// Vocabulaire gothique : colonnettes, crochets, pinacles, balustrades, baies, roses, statues, gargouilles et chimères.
import { Matrix4 } from 'three'
import { arc, boudin, boule, box, cercle, type Champ, Chantier, filet, fleche, fondu, Geo, lobes, membre, moulure, ogive, pave, plaque, rect, taper, tour, trefle, trs, tube, union, type V2, type V3, rng } from '../kit.ts'

const PI = Math.PI
export const rot = (rx: number, ry: number, rz: number, x = 0, y = 0, z = 0, s = 1) => new Matrix4().makeRotationZ(rz).premultiply(new Matrix4().makeRotationX(rx)).premultiply(new Matrix4().makeRotationY(ry)).scale({ x: s, y: s, z: s } as never).setPosition(x, y, z)

/** Crochet : feuille enroulée qui pousse vers +x et se retourne. Taille 1. */
export const crochet = () => { const g = new Geo(), t = tube([[-.2, -.18, 0], [.2, .02, 0], [.5, .34, 0], [.7, .62, 0], [.72, .84, 0], [.52, .9, 0], [.44, .76, 0]], u => .11 + .06 * Math.sin(u * 3.1) - .05 * u, 5); g.add(t, new Matrix4().makeScale(1, 1, 1.5)); for (const s of [-1, 1]) g.add(tube([[.1, -.02, 0], [.4, .16, s * .26], [.62, .42, s * .46], [.5, .58, s * .5]], u => .13 * Math.sin(.6 + u * 2.3) , 4)); return g }
const filetBoule = (r: number) => tour([[0, -r], [r * .8, -r * .55], [r, 0], [r * .75, r * .6], [0, r * .9]], 6)
const tetra = () => taper(.5, .4, .3, .2, -.1, .9)
export const poseCrochet = (c: Chantier, nom: string, mat: 'sculpture' | 'plomb', m: Matrix4) => c.serie(nom, mat, crochet, m, false, tetra)
const quille = () => tour([[.12, 0], [.15, .5], [0, 1.08]], 4)
export const poseFleuron = (c: Chantier, m: Matrix4, solide = true) => c.serie('fleuron', 'sculpture', fleuron, m, solide, quille)
export const poseFigurine = (c: Chantier, m: Matrix4) => c.serie('figurine', 'sculpture', () => statue('figurine'), m, false, () => statue('figurine', true))
export const fleuron = () => { const g = tour([[.1, 0], [.09, .35], [.17, .42], [.09, .5], [.08, .78], [.13, .86], [.13, .96], [0, 1.08]], 8); for (let k = 0; k < 4; k++) g.add(crochet(), rot(0, k * PI / 2, 0, 0, .36, 0, .34)); return g }
export const croix = (h: number) => { const g = tour([[.09, 0], [.06, h * .3], [.13, h * .33], [.05, h * .37], [.045, h]], 8), y = h * .72, b = h * .2; g.add(box(-b, y - .05, -.045, b, y + .05, .045)); for (const [x, Y] of [[-b, y], [b, y], [0, h]]) g.add(filetBoule(.12), trs(x, Y, 0)); return g }

export function colonnette(h: number, r: number, seg = 8) {
  return tour([[r * 1.9, 0], [r * 1.9, r * .7], [r * 1.5, r * 1.1], [r * 1.65, r * 1.6], [r, r * 2.1], [r, h - r * 4.6], [r * 1.25, h - r * 4.4], [r * 1.02, h - r * 4.1], [r * 1.25, h - r * 2.6], [r * 1.85, h - r * 1.1], [r * 2, h - r * .9], [r * 2, h]], seg)
}
/** Pinacle : fût carré, quatre gâbles, flèche à crochets et fleuron. Hauteur totale h. */
const pinLoin = (w: number, h: number, fut: number) => box(-w / 2, 0, -w / 2, w / 2, h * fut, w / 2).add(taper(w * 1.05, w * 1.05, .06, .06, h * fut, h * 1.02))
/** Pose un pinacle avec sa version simplifiée. */
export const posePinacle = (c: Chantier, nom: string, w: number, h: number, fut: number, m: Matrix4) => c.serie(nom, 'pierre', () => pinacle(w, h, fut), m, true, () => pinLoin(w, h, fut))
export function pinacle(w: number, h: number, fut = .42) {
  const g = new Geo(), y = h * fut, a = w / 2, hg = w * 1.15, n = Math.max(3, Math.round((h - y) / (w * .62)))
  g.add(box(-a, 0, -a, a, y, a, true)); g.add(box(-a * 1.12, y - w * .1, -a * 1.12, a * 1.12, y, a * 1.12))
  for (let k = 0; k < 4; k++) { const m = trs(0, 0, 0, k * PI / 2); g.add(plaque([[-a * 1.1, y], [a * 1.1, y], [0, y + hg]], [lobes(0, y + hg * .32, w * .17, 3, PI / 2, 3)], a * .72, a * 1.12), m); g.add(plaque(rect(-a * .7, y * .12, a * .7, y * .9), [trefle(0, w * .46, y * .16, y * .66, 3)], a, a * 1.08, false), m)
    g.add(crochet(), rot(0, k * PI / 2 - PI / 2, 0, a * .95 * Math.sin(k * PI / 2), y + hg * .92, a * .95 * Math.cos(k * PI / 2), w * .3)) }
  const top = h - w * .75; g.add(taper(w * .86, w * .86, w * .13, w * .13, y, top))
  for (let k = 0; k < 4; k++) for (let j = 1; j < n; j++) { const t = j / n, R = (w * .43 * (1 - t) + w * .065 * t) * 1.38, q = PI / 4 + k * PI / 2; g.add(crochet(), rot(0, q, 0, R * Math.cos(q), y + (top - y) * t, -R * Math.sin(q), w * .24)) }
  return g.add(fleuron(), trs(0, top - w * .06, 0, 0, w * .82))
}
/** Balustrade d'un mètre de large, posée à y = 0, épaisse de 24 cm. */
export function balustre(type: 'trefle' | 'quadri' | 'arcade') {
  const g = new Geo(), H = 1.14; g.add(box(-.5, 0, -.15, .5, .12, .15)); g.add(box(-.5, H - .15, -.17, .5, H, .17)); const y0 = .12, y1 = H - .15
  const t = type === 'quadri' ? [lobes(-.25, (y0 + y1) / 2 + .16, .19, 4, PI / 4, 4), lobes(.25, (y0 + y1) / 2 + .16, .19, 4, PI / 4, 4), trefle(-.25, .34, y0 + .02, y0 + .16, 3), trefle(.25, .34, y0 + .02, y0 + .16, 3)]
    : type === 'trefle' ? [trefle(-.25, .38, y0 + .03, y0 + .48), trefle(.25, .38, y0 + .03, y0 + .48)] : [ogive(-.25, .36, y0 + .02, y0 + .44, .9, 4), ogive(.25, .36, y0 + .02, y0 + .44, .9, 4)]
  return g.add(plaque(rect(-.5, y0, .5, y1), t, -.075, .075))
}
const balSolide = () => { const g = new Geo(); g.add(box(-.5, 0, -.15, .5, .12, .15)); g.add(box(-.5, .99, -.17, .5, 1.14, .17)); for (const x of [-.5, 0]) g.add(box(x - .06, .12, -.075, x + .06, 1, .075)); return g }
/** Balustrade droite entre deux points du plan (x, z). */
export function garde(c: Chantier, x0: number, z0: number, x1: number, z1: number, y: number, type: 'trefle' | 'quadri' | 'arcade' = 'trefle', des = true) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L)), a = Math.atan2(-(z1 - z0), x1 - x0), s = L / n, sol = c.modele('balSolide', balSolide)
  for (let k = 0; k < n; k++) { const t = (k + .5) / n; c.serie('bal-' + type, 'pierre', () => balustre(type), trs(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, a, [s, 1, 1]), sol) }
  if (des) for (const [x, z] of [[x0, z0], [x1, z1]]) c.serie('de', 'pierre', () => box(-.2, 0, -.2, .2, 1.22, .2).add(taper(.46, .46, 0, 0, 1.22, 1.46)), trs(x, y, z, a))
}
/** Corniche : profil saillant le long d'un segment, vers la droite du parcours. */
export function corniche(c: Chantier, x0: number, z0: number, x1: number, z1: number, y: number, h: number, s: number, feuilles = false) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), m = trs(x0, y, z0, a), g = new Geo(), P: V2[] = [[0, 0], [s * .35, h * .18], [s * .45, h * .45], [s * .85, h * .68], [s, h * .74], [s, h * .93], [0, h]]
  for (let k = 0; k < P.length - 1; k++) { const [u0, v0] = P[k], [u1, v1] = P[k + 1]; g.quad([0, v0, u0], [L, v0, u0], [L, v1, u1], [0, v1, u1]) }
  for (let k = 1; k < P.length - 1; k++) { g.tri([L, P[0][1], 0], [L, P[k + 1][1], P[k + 1][0]], [L, P[k][1], P[k][0]]); g.tri([0, P[0][1], 0], [0, P[k][1], P[k][0]], [0, P[k + 1][1], P[k + 1][0]]) }
  c.pose('pierre', g, m); if (feuilles) { const n = Math.round(L / .42), S = h * .42; for (let k = 0; k < n; k++) poseCrochet(c, 'crochet', 'sculpture', m.clone().multiply(rot(0, -PI / 2, 0, (k + .5) * L / n, h * .22, s * .32, S))) }
}
/** Rangée de crochets sur une pente, entre deux points d'un repère de paroi. */
export function crochets(c: Chantier, a: V3, b: V3, n: number, s: number, vers: 1 | -1) { for (let k = 0; k < n; k++) { const t = (k + .5) / n; poseCrochet(c, 'crochet', 'sculpture', rot(0, vers > 0 ? 0 : PI, 0, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, s)) } }

// — Fenêtres —
const remplage = (cx: number, w: number, y0: number, ys: number, niv: number, m: number, k: number): V2[][] => {
  if (!niv) return [trefle(cx, w - m, y0, ys, 3)]
  const yl = ys - w * .175, r = w * .185, q = w / 2
  return [...remplage(cx - q / 2, q, y0, yl, niv - 1, m, k), ...remplage(cx + q / 2, q, y0, yl, niv - 1, m, k), lobes(cx, ys + w * .31, r, niv > 1 ? 6 : 4, PI / 2, 4)]
}
export interface Baie { x?: number; w: number; y0: number; ys: number; niv?: number; k?: number; prof?: number; gable?: number; colonnes?: boolean; aveugle?: boolean; archivolte?: number }
/** Fenêtre dans le repère d'une paroi (face à z = 0). Renvoie le trou à percer dans le mur. */
export function baie(c: Chantier, o: Baie): V2[] {
  const { x = 0, w, y0, ys, niv = 1, k = .85, prof = .55 } = o, h = ogive(x, w, y0, ys, k, 9), m = Math.max(.12, w * .045), z = -prof
  c.pose('verre', plaque(ogive(x, w + .1, y0 - .05, ys, k, 6), [], z - .02, z, false, false))
  if (!o.aveugle) c.pose('pierre', plaque(ogive(x, w + .1, y0 - .05, ys, k, 9), remplage(x, w - m, y0 + m * .5, ys, niv, m, k), z + .02, z + .16 + w * .012, false, false))
  if (!o.aveugle) for (let j = 1; j < 2 ** niv; j++) c.serie(`meneau${(ys - y0 - w * .25).toFixed(1)}`, 'pierre', () => colonnette(ys - y0 - w * .25, .055, 6), trs(x - w / 2 + j * w / 2 ** niv, y0, z + .17 + w * .012), false)
  const A = arc(x, w, ys, k, 8); c.pose('pierre', moulure([[x - w / 2, y0], ...A, [x + w / 2, y0]].reverse() as V2[], boudin(.075), -.04), undefined, false)
  c.pose('pierre', moulure(arc(x, w + .5, ys - .02, k, 8).reverse(), [[-.1, 0], [.1, 0], [.12, .12], [-.02, .17]], 0))
  if (o.colonnes !== false) for (const s of [-1, 1]) c.serie(`jamb${(ys - y0).toFixed(1)}`, 'pierre', () => colonnette(ys - y0, .08, 7), trs(x + s * (w / 2 + .02), y0, .05), false)
  if (o.archivolte) for (let j = 1; j <= o.archivolte; j++) c.pose('pierre', moulure(arc(x, w - j * .22, ys, k, 9).reverse(), boudin(.085), -.06 - j * .15), undefined, false)
  if (o.gable) gable(c, x, w * 1.12, ys + w * .12, o.gable, .16)
  return h
}
/** Gâble ajouré au-dessus d'une ouverture, avec crochets et fleuron. */
export function gable(c: Chantier, x: number, w: number, y: number, h: number, z = .16, ep = .2) {
  const a = w / 2, e = Math.min(.32, w * .08), r = Math.min(w * .15, h * .15), Y = y + h
  c.pose('pierre', plaque([[x - a, y], [x - a + e * 1.5, y], [x, Y - e * 2.4], [x + a - e * 1.5, y], [x + a, y], [x, Y]], [], z, z + ep))
  const cy = y + h * .47; if (cy + r < Y - e * 2.4) c.pose('pierre', plaque(cercle(x, cy, r * 1.25, 16), [lobes(x, cy, r, 3, PI / 2, 4)], z + .02, z + ep * .7))
  const n = Math.max(3, Math.round(h / .75)); crochets(c, [x - a, y + .1, z + ep / 2], [x, Y - .1, z + ep / 2], n, .3, -1); crochets(c, [x + a, y + .1, z + ep / 2], [x, Y - .1, z + ep / 2], n, .3, 1)
  poseFleuron(c, trs(x, Y - .15, z + ep / 2, 0, Math.min(1.2, .5 + w * .12)))
}
const petale = (r0: number, r1: number, a: number, h: number, m: number): V2[] => {
  const t = Math.tan(h), e = m / 2 / Math.cos(h), rc = (r1 + e) / (1 + t), q = rc * t - e, P: V2[] = [[r0, -Math.max(.02, r0 * t - e)]]
  for (let s = 0; s <= 6; s++) { const b = -PI / 2 + PI * s / 6; P.push([rc + q * Math.cos(b), q * Math.sin(b)]) } P.push([r0, Math.max(.02, r0 * t - e)])
  return P.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)])
}
/** Rose : anneaux de pétales. Retourne le trou rond à percer. */
export function rose(c: Chantier, x: number, y: number, R: number, n: number, type: 'ouest' | 'transept' | 'petite', z = -.6): V2[] {
  const T: V2[][] = [], m = type === 'petite' ? .1 : .15, D = (g: V2[]) => T.push(g.map(p => [p[0] + x, p[1] + y] as V2)), tour_ = (r0: number, r1: number, k: number, d = 0, e = m) => { for (let j = 0; j < k; j++) D(petale(r0 * R, r1 * R, PI / 2 + (j + d) / k * 2 * PI, PI / k, e)) }
  D(lobes(0, 0, R * .13, type === 'petite' ? 6 : 8, PI / 2, 3))
  if (type === 'petite') tour_(.2, .93, n, .5)
  else if (type === 'ouest') { tour_(.19, .56, n, .5, .2); tour_(.6, .965, n * 2, .5, .17) }
  else { tour_(.17, .47, n); tour_(.5, .83, n * 2, .5); for (let j = 0; j < n * 2; j++) { const a = PI / 2 + j / n * PI; D(lobes(Math.cos(a) * R * .905, Math.sin(a) * R * .905, R * .062, 3, a, 3)) } }
  const g = plaque(cercle(x, y, R + .05, 64), T, z + .03, z + .3, false); c.pose('pierre', g); c.pose('verre', plaque(cercle(x, y, R + .05, 48), [], z - .02, z, false, false))
  for (const [f, r] of type === 'petite' ? [[.97, .08]] : [[.99, .14], [type === 'ouest' ? .58 : .485, .09]]) c.pose('pierre', moulure(cercle(x, y, R * f, 56), boudin(r), z + .3, true), undefined, false)
  return cercle(x, y, R, 56)
}

// — Sculpture —
export type Genre = 'roi' | 'roi2' | 'roi3' | 'apotre' | 'apotre2' | 'vierge' | 'ange' | 'adam' | 'eve' | 'figurine' | 'eveque'
/** Statue debout, haute de 1, tournée vers +z. */
export function statue(t: Genre, leger = false): Geo {
  const fin = t === 'figurine' ? leger ? .11 : .055 : leger ? .045 : .0135, nu = t === 'adam' || t === 'eve', s = { roi: 1, roi2: 2, roi3: 3, apotre: 4, apotre2: 5, vierge: 6, ange: 7, adam: 8, eve: 9, figurine: 10, eveque: 11 }[t]
  const P: Champ[] = [boule([0, .912, .006], [.046, .06, .05]), membre([0, .8, -.004], [0, .88, 0], .03), membre([-.072, .782, 0], [.072, .782, 0], .04), boule([0, .7, .004], [.098, .12, .066])]
  if (nu) P.push(boule([0, .52, 0], [.088, .075, .065]), membre([-.05, .5, 0], [-.055, .28, .015], .05, .034), membre([-.055, .28, .015], [-.055, .05, -.005], .035, .021), membre([.05, .5, 0], [.06, .28, .02], .05, .034), membre([.06, .28, .02], [.065, .05, 0], .035, .021), boule([-.055, .03, .025], [.028, .02, .052]), boule([.065, .03, .03], [.028, .02, .052]))
  else { const jupe: Champ = (x, y, z) => { const a = Math.atan2(x, z * 1.35), h = Math.max(0, Math.min(1, (.66 - y) / .6)), r = .078 + .05 * h + .006 * Math.sin(y * 9 + s) + (.011 * Math.sin(a * 7 + y * 4 + s) + .006 * Math.sin(a * 13 - y * 7 + s * 2)) * h; return Math.max((Math.hypot(x, z * 1.35) - r) * .72, y - .74, -y + .01) }; P.push(jupe, boule([-.045, .035, .085], [.026, .024, .045]), boule([.05, .035, .08], [.026, .024, .045]), membre([.095, .72, .03], [-.075, .46, .075], .022, .016), membre([-.075, .46, .075], [.03, .2, .098], .016, .012)) }
  const D = nu ? .0 : .07, g1: V3 = t === 'roi2' || t === 'apotre2' ? [.03, .66, .12] : [.07, .6, .12], g2: V3 = t === 'vierge' ? [-.09, .62, .12] : nu ? [-.03, .5, .09] : t === 'roi3' ? [-.1, .7, .11] : [-.05, .58, .12]
  P.push(membre([.115, .765, 0], [.15, .63, .01 + D * .3], .036, .03), membre([.15, .63, .01 + D * .3], g1, .03, .022), membre([-.115, .765, 0], [-.15, .63, .01 + D * .3], .036, .03), membre([-.15, .63, .01 + D * .3], g2, .03, .022))
  const barbe = t !== 'eve' && t !== 'vierge' && t !== 'ange'; if (barbe) P.push(boule([0, .862, .034], [.028, .042, .024])); P.push(boule([0, .915, -.014], [.053, .062, .046]), membre([-.048, .92, -.01], [-.052, .84, -.012], .017, .012), membre([.048, .92, -.01], [.052, .84, -.012], .017, .012))
  let f = union(.022, ...P); if (!leger && t !== 'figurine') { const p = f; f = (x, y, z) => { let d = p(x, y, z); if (y > .85 && z > .01) { for (const e of [-1, 1]) { d = Math.max(d, -(Math.hypot(x - e * .0175, (y - .917) * 1.5, z - .058) - .0085)); d = fondu(d, Math.hypot(x - e * .0175, (y - .931) * 2.4, z - .049) - .0085, .008) } d = fondu(d, Math.hypot(x * 1.2, (y - .905) * .42, z - .055) - .0072, .008); d = Math.max(d, -(Math.hypot(x * .55, (y - .884) * 2.2, z - .057) - .0055)) } return d } }
  const dur = (...q: Champ[]) => { const p = f; f = (x, y, z) => { let d = p(x, y, z); for (const k of q) d = Math.min(d, k(x, y, z)); return d } }
  if (t.startsWith('roi')) dur((x, y, z) => Math.max(Math.abs(Math.hypot(x, z - .005) - .056 - .012 * Math.max(0, (y - .955) * 12)) - .009, Math.abs(y - .972) - .022 - .012 * Math.cos(Math.atan2(x, z) * 8)))
  if (t === 'roi' || t === 'roi3') dur(membre([g1[0], .38, .13], [g1[0] + .02, .82, .1], .013), boule([g1[0] + .021, .84, .1], .024))
  if (t === 'roi2' || t === 'apotre' || t === 'eveque') dur(pave([-.02, .64, .13], [.045, .06, .02]))
  if (t === 'apotre2') dur(membre([.1, .05, .11], [.05, .92, .12], .012), pave([.055, .84, .12], [.055, .012, .012]))
  if (t === 'eveque') dur(boule([0, 1, .01], [.045, .09, .035]))
  if (t === 'vierge') dur(union(.02, boule([-.1, .75, .1], .036), membre([-.1, .7, .1], [-.09, .62, .1], .04, .045)), (x, y, z) => Math.max(Math.abs(Math.hypot(x, z) - .055) - .008, Math.abs(y - .975) - .022))
  if (t === 'ange') for (const e of [-1, 1]) dur(union(.03, membre([e * .06, .74, -.07], [e * .2, .86, -.12], .03, .02), boule([e * .19, .62, -.11], [.055, .26, .025])))
  const g = filet(f, [-.3, -.02, -.2], [.3, 1.1, .22], fin); return t === 'figurine' ? g : g.add(box(-.17, -.03, -.13, .17, .02, .15))
}
export function poseStatue(c: Chantier, t: Genre, x: number, y: number, z: number, h: number, ry = 0, mat: 'sculpture' | 'bronze' = 'sculpture', dais = false) {
  c.serie(`st-${t}-${mat}`, mat, () => statue(t), trs(x, y, z, ry, h), true, () => statue(t, true)); if (dais) c.serie('dais', 'pierre', daisGeo, trs(x, y + h * 1.06, z, ry, h / 2))
}
const daisGeo = () => { const g = new Geo(); for (let k = 0; k < 3; k++) { const m = trs(0, 0, 0, (k - 1) * PI / 3); g.add(plaque([[-.26, 0], [.26, 0], [.26, .28], [0, .62], [-.26, .28]], [trefle(0, .34, 0, .12, 3)], .36, .44), m) } return g.add(box(-.32, .26, -.4, .32, .34, .3)).add(taper(.5, .5, .06, .06, .34, 1.1)).add(fleuron(), trs(0, 1.02, 0, 0, .28)) }

/** Gargouille longue de 1, tendue vers +z, gueule ouverte. */
export function gargouille(v: number, pas = .028): Geo {
  const h = v % 3, f0 = union(.05, membre([0, -.02, -.12], [0, .02, .34], .105, .1), membre([0, .02, .34], [0, .09, .7], .09, .055), boule([0, .115, .78], [.062, .06, .085]))
  const c: Champ[] = [f0, membre([0, .125, .82], [0, .105 + h * .012, .985], .034, .02), membre([0, .075, .8], [0, .02, .95], .024, .014)]
  for (const s of [-1, 1]) { c.push(membre([s * .09, 0, .18], [s * .1, -.12, .3], .04, .028), membre([s * .1, -.12, .3], [s * .075, -.1, .46], .026, .02), membre([s * .09, -.02, -.02], [s * .12, -.13, .08], .05, .03), membre([s * .035, .16, .76], [s * (.06 + h * .02), .24, .69 - h * .03], .018, .006), boule([s * .035, .15, .83], .016)); if (h !== 1) c.push(boule([s * .13, .09, .16], [.018, .09, .17])) }
  const u = union(.03, ...c); return filet((x, y, z) => u(x, y, z) + .006 * Math.sin(z * 60) * (z < .7 ? 1 : 0), [-.24, -.22, -.12], [.24, .3, 1.05], pas)
}
export const poseGargouille = (c: Chantier, m: Matrix4, l = 2.2, v = 0) => c.serie(`gar${v % 3}`, 'sculpture', () => gargouille(v % 3), m.clone().multiply(trs(0, 0, 0, 0, l)), true, () => gargouille(v % 3, .06))

/** Chimères de la grande galerie, hautes d'environ 1, posées sur la balustrade et tournées vers +z. */
export function chimere(v: number, pas = .024): Geo {
  const P: Champ[] = [], S = [-1, 1]
  if (v === 0) { // La Stryge : accoudée, joues dans les mains, langue tirée
    P.push(boule([0, .3, -.12], [.2, .3, .17]), membre([-.17, .5, -.06], [.17, .5, -.06], .085), membre([0, .5, -.02], [0, .62, .04], .075), boule([0, .74, .07], [.115, .14, .125]), membre([0, .75, .17], [0, .69, .235], .035, .024), membre([0, .64, .16], [0, .585, .2], .026, .014), boule([0, .66, .13], [.07, .035, .06]))
    for (const s of S) P.push(membre([s * .2, .48, -.04], [s * .19, .22, .16], .06, .045), membre([s * .19, .22, .16], [s * .1, .62, .13], .045, .034), boule([s * .1, .68, .12], [.03, .06, .035]), membre([s * .06, .84, .06], [s * .1, .99, .0], .032, .01), membre([s * .12, .76, .02], [s * .19, .83, -.04], .026, .008), boule([s * .24, .44, -.22], [.05, .34, .11]), boule([s * .045, .775, .175], .024), membre([s * .1, .1, -.05], [s * .16, .12, .16], .09, .07))
  } else if (v === 1) { // Aigle
    P.push(boule([0, .36, 0], [.14, .28, .16]), membre([0, .55, .03], [0, .75, .06], .09, .07), boule([0, .82, .08], [.075, .08, .09]), membre([0, .81, .15], [0, .75, .24], .035, .01), membre([0, .15, -.08], [0, .02, -.24], .08, .05))
    for (const s of S) P.push(boule([s * .15, .36, -.06], [.05, .3, .15]), membre([s * .07, .12, .06], [s * .08, .0, .12], .045, .04), boule([s * .04, .85, .13], .018))
  } else if (v === 2) { // Éléphant
    P.push(boule([0, .36, -.06], [.2, .22, .3]), boule([0, .56, .2], [.13, .15, .13]), membre([0, .5, .3], [0, .24, .4], .055, .035), membre([0, .24, .4], [0, .17, .34], .035, .026))
    for (const s of S) P.push(boule([s * .16, .56, .12], [.03, .15, .12]), membre([s * .11, .24, .1], [s * .11, .0, .12], .075, .065), membre([s * .11, .24, -.22], [s * .11, .0, -.22], .08, .065), membre([s * .06, .46, .3], [s * .07, .4, .42], .02, .008))
  } else if (v === 3) { // Diable cornu, les bras croisés
    P.push(boule([0, .28, -.04], [.19, .26, .17]), membre([-.15, .5, 0], [.15, .5, 0], .085), boule([0, .72, .05], [.1, .13, .11]), boule([0, .66, .14], [.055, .05, .06]), membre([.18, .48, .02], [-.08, .36, .19], .055, .04), membre([-.18, .48, .02], [.08, .32, .19], .055, .04))
    for (const s of S) P.push(membre([s * .05, .82, .04], [s * .13, 1.0, .08], .03, .008), boule([s * .23, .5, -.17], [.045, .3, .13]), boule([s * .04, .75, .14], .02), membre([s * .11, .12, .0], [s * .15, .02, .18], .09, .06))
  } else { // Chien hurlant assis
    P.push(boule([0, .26, -.05], [.14, .24, .17]), membre([0, .4, .02], [0, .68, .1], .11, .075), boule([0, .74, .13], [.075, .075, .09]), membre([0, .76, .18], [0, .84, .32], .042, .024), membre([0, .71, .18], [0, .73, .29], .03, .016))
    for (const s of S) P.push(membre([s * .08, .42, .06], [s * .09, .02, .15], .05, .035), membre([s * .1, .15, -.1], [s * .13, .03, .06], .09, .05), membre([s * .05, .8, .09], [s * .09, .92, .02], .028, .008))
  }
  const r = rng(v + 3), a = r() * 6, u = union(.045, ...P); return filet((x, y, z) => u(x, y, z) + .004 * Math.sin(y * 55 + a) * Math.sin(Math.atan2(x, z) * 9), [-.36, -.02, -.42], [.36, 1.08, .5], pas)
}
export const poseChimere = (c: Chantier, v: number, m: Matrix4, h = 1.35) => c.serie(`chim${v}`, 'sculpture', () => chimere(v), m.clone().multiply(trs(0, 0, 0, 0, h)), true, () => chimere(v, .05))
export { fleche, fondu }
