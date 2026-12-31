// Nef, transept, chœur, chevet, toitures et flèche. Positions des piles et des arcs : relevé OpenStreetMap ; hauteurs : LiDAR IGN.
import { boudin, box, cercle, Chantier, Geo, lobes, moulure, ogive, paroi, plaque, rect, taper, tour, trefle, trs, tube, type V2, type V3 } from '../kit.ts'
import { baie, poseCrochet, poseFleuron, poseFigurine, posePinacle, colonnette, corniche, crochet, crochets, croix, fleuron, gable, garde, poseGargouille, poseStatue, rose, rot } from './ornements.ts'
const PI = Math.PI, EG = 33, FA = 44, XT = 69.77, XC = 107.2
const angle = (dx: number, dz: number) => Math.atan2(-dz, dx)
const dalle = (P: V3[]) => { const g = new Geo(); for (let k = 1; k < P.length - 1; k++) g.tri(P[0], P[k], P[k + 1]); return g }

/** Arc-boutant à une seule volée. Repère : x = éloignement du vaisseau, y = hauteur. */
function volee(c: Chantier, m: ReturnType<typeof trs>, r1: number, yb: number, yt: number, r0 = 9, y0 = 30.7) {
  const P0: V2 = [r1 - .3, yb], P1: V2 = [r1 - 1.5, yb + (y0 - yb) * .61], P2: V2 = [r0 - .2, y0 - 1.35], I: V2[] = []; for (let k = 0; k <= 14; k++) { const t = k / 14, u = 1 - t; I.push([u * u * P0[0] + 2 * u * t * P1[0] + t * t * P2[0], u * u * P0[1] + 2 * u * t * P1[1] + t * t * P2[1]]) }
  c.dans(m, () => {
    c.pose('pierre', plaque([[r1, yb], [r1, yt], [r0 - .2, y0], ...I.slice().reverse()], [], -.36, .36))
    c.pose('pierre', moulure([[r1 + .1, yt + .06], [r0 - .1, y0 + .06]], [[-.14, -.46], [.1, -.46], [.16, -.3], [.06, -.14], [.06, .14], [.16, .3], [.1, .46], [-.14, .46]], 0))
    c.pose('pierre', moulure(I, [[-.05, -.42], [.22, -.42], [.22, .42], [-.05, .42]], 0))
  })
}
/** Édicule à toit de pierre qui charge les culées de la nef. */
const edicule = () => { const g = box(-.8, 0, -1.25, .8, .35, 1.25); for (const x of [-.55, .55]) for (const z of [-1, 0, 1]) g.add(colonnette(1.9, .1, 6), trs(x, .35, z)); g.add(box(-.35, .35, -.9, .35, 2.2, .2)); g.add(box(-.85, 2.25, -1.3, .85, 2.6, 1.3)); g.add(plaque([[-.98, 2.6], [.98, 2.6], [0, 4]], [], -1.4, 1.4)); for (const z of [-1.3, 1.3]) g.add(fleuron(), trs(0, 3.8, z, 0, .7)); return g }

/** Un côté du vaisseau : s = −1 au nord, +1 au sud ; X = piles, de l'ouest vers l'est. */
function flanc(c: Chantier, s: number, X: number[], fin: number, choeur: boolean, deb: number) {
  const Zc = choeur ? 22.7 : 23.3, yc = choeur ? 10.9 : 12.3, yt = choeur ? 21.1 : 21.6, B = [deb, ...X.filter(x => x > deb + .5 && x < fin - .5), fin]
  const P = (z: number, x0: number, x1: number, y0: number, y1: number, ep: number, t: (f: (x: number) => number) => V2[][]) => c.dans(paroi(0, s * z, 0, s), () => { const f = (x: number) => s * x; c.pose('pierre', plaque(rect(Math.min(f(x0), f(x1)), y0, Math.max(f(x0), f(x1)), y1), t(f), -ep, 0)) })
  P(Zc, deb, fin, 0, yc, .7, f => B.slice(1).map((b, k) => { const a = B[k], l = b - a; return baie(c, { x: f((a + b) / 2), w: Math.min(4.05, l - 1.75), y0: 3.3, ys: choeur ? 6.1 : 7.4, niv: 2, prof: .5, gable: choeur ? 3.1 : undefined, archivolte: 1 }) }))
  P(13.7, deb, fin, yc, yt, .7, f => B.slice(1).flatMap((b, k) => { const a = B[k]; return [baie(c, { x: f((a + b) / 2), w: 2.9, y0: 15.7, ys: 18, niv: 1, prof: .45 })] }))
  P(9, deb, fin, yt - .3, EG - .6, .8, f => B.slice(1).map((b, k) => { const a = B[k]; return baie(c, { x: f((a + b) / 2), w: Math.min(3.9, b - a - 1.4), y0: 23.3, ys: 28.1, niv: 1, prof: .5, archivolte: 1 }) }))
  // Terrasses : chapelles, puis tribunes
  const sol = (z0: number, y0: number, z1: number, y1: number) => { const q: V3[] = [[deb, y0, s * z0], [deb, y1, s * z1], [fin, y1, s * z1], [fin, y0, s * z0]]; c.pose('plomb', dalle(s > 0 ? q : q.reverse())) }
  sol(13.6, choeur ? 12.8 : 14.6, Zc, yc); sol(8.9, yt, 13.7, yt - .15)
  const cor = (z: number, y: number, h: number, sa: number, f = false) => s > 0 ? corniche(c, deb, z, fin, z, y, h, sa, f) : corniche(c, fin, -z, deb, -z, y, h, sa, f)
  cor(Zc, yc - .55, .6, .35, true); cor(13.7, yt - .6, .6, .4, true); cor(9, EG - .9, .9, .6, true)
  garde(c, deb, s * (Zc + .1), fin, s * (Zc + .1), yc, 'trefle', false); garde(c, deb, s * 13.8, fin, s * 13.8, yt, 'trefle', false); garde(c, deb, s * 9.35, fin, s * 9.35, EG, 'arcade', false)
  for (const x of X) {
    const m = trs(x, 0, 0, -s * PI / 2), B2 = (z0: number, z1: number, y0: number, y1: number, l: number) => c.pose('pierre', box(x - l, y0, Math.min(s * z0, s * z1), x + l, y1, Math.max(s * z0, s * z1)))
    if (!choeur) {
      B2(20.7, 25.1, 0, 1.4, .9); B2(20.7, 24.95, 1.4, 12.6, .8); B2(20.7, 24.55, 12.6, 21.4, .78); B2(20.6, 24.75, 21.2, 21.65, .9); B2(20.7, 25.05, 12.35, 12.75, .88)
      c.serie('edicule', 'pierre', edicule, trs(x, 21.65, s * 23.15)); volee(c, m, 21, 15.2, 22.1); poseGargouille(c, paroi(x, s * 24.6, 0, s, 20.6), 2.3, Math.round(x)); B2(13.5, 14.5, yc, yt + .1, .45)
    } else {
      B2(21.7, 24.6, 0, 1.4, .85); B2(21.7, 24.4, 1.4, 11.2, .75); B2(21.8, 24.2, 11.2, 18.4, .7); B2(21.7, 24.35, 18.1, 18.55, .82)
      posePinacle(c, 'pinculee', 1.35, 11.6, .42, trs(x, 18.5, s * 23.2)); volee(c, m, 22, 12.8, 18.5); poseGargouille(c, paroi(x, s * 24.3, 0, s, 17.6), 2.3, Math.round(x)); poseGargouille(c, paroi(x, s * 24.5, 0, s, 10.5), 1.8, Math.round(x) + 1)
    }
    // Pilier contre le mur haut, colonne isolée sous l'arc et pinacle de balustrade
    B2(8.8, 9.5, yt - .2, EG, .5); c.serie('colarc', 'pierre', () => colonnette(8.2, .2), trs(x, yt, s * 9.75)); posePinacle(c, 'pinbal', .62, 2.9, .5, trs(x, EG, s * 9.35)); poseGargouille(c, paroi(x, s * 9.5, 0, s, EG - 1.4), 1.3, Math.round(x)); posePinacle(c, 'pintrib', .5, 2.3, .5, trs(x, yt, s * 13.85))
  }
}

/** Façade de croisillon : s = −1 au nord (rose à 16 divisions), +1 au sud (12 divisions). */
function croisillon(c: Chantier, s: number, xf: number, zf: number) {
  const L = 8.9, yr = 21.25, R = 6.45
  c.dans(paroi(xf, zf, 0, s), () => {
    const portail = ogive(0, 5.6, 0, 4.7, .85, 10), hauts: V2[][] = []
    for (let k = 0; k < 9; k++) hauts.push(baie(c, { x: (k - 4) * 1.45, w: 1.2, y0: 9.3, ys: 12.9, niv: 0, prof: .5, colonnes: false }))
    const coins: V2[][] = []; for (const a of [-1, 1]) for (const [q, y] of [[5.55, yr - 5.55], [5.55, yr + 5.55]]) { const t = lobes(a * q, y, .92, 3, a > 0 ? (y < yr ? -PI / 4 : PI / 4) : (y < yr ? -PI * .75 : PI * .75)); coins.push(t); c.pose('verre', plaque(cercle(a * q, y, 1, 12), [], -.52, -.5, false, false)) }
    c.pose('pierre', plaque(rect(-6.9, 0, 6.9, 32), [portail, ...hauts, rose(c, 0, yr, R, s > 0 ? 12 : 16, 'transept'), ...coins], -.9, 0))
    c.pose('pierre', moulure(cercle(0, yr, R + .16, 64), boudin(.13), .02, true), undefined, false); c.pose('pierre', moulure([[-6.75, 14.62], [6.75, 14.62], [6.75, 28], [-6.75, 28]], boudin(.1), .03, true), undefined, false); c.pose('pierre', box(-6.9, 14.35, 0, 6.9, 14.7, .35)); c.pose('pierre', box(-6.9, 8.8, 0, 6.9, 9.1, .3))
    // Portail sous gâble
    for (let j = 1; j < 5; j++) { c.pose('pierre', plaque(rect(-3, 0, 3, 7.6), [ogive(0, 5.6 - j * .5, 0, 4.7, .85, 10)], -.9 - j * .32, -.9 - (j - 1) * .32, false)); c.pose('pierre', moulure(ogive(0, 5.6 - (j - 1) * .5, .3, 4.7, .85, 9).slice(1).concat([[2.8 - (j - 1) * .25, .3]]).reverse(), boudin(.08), -.9 - (j - 1) * .32 + .02), undefined, false) }
    const zt = -2.15; c.pose('pierre', plaque(ogive(0, 3.7, 3.7, 4.7, .85), [], zt - .2, zt)); c.pose('bois', box(-1.9, 0, zt - .3, 1.9, 3.8, zt - .12)); c.pose('pierre', box(-.22, 0, zt - .2, .22, 3.8, zt + .15)); poseStatue(c, 'vierge', 0, 1.7, zt + .3, 1.9); for (let k = 0; k < 7; k++) poseFigurine(c, trs((k - 3) * .46, 3.85, zt + .12, 0, .85)); for (let k = 0; k < 4; k++) poseFigurine(c, trs((k - 1.5) * .46, 4.85, zt + .12, 0, .85))
    gable(c, 0, 7.2, 5.9, 7.6, .25, .32); for (const a of [-1, 1]) { gable(c, a * 5.1, 2.7, 6.4, 4.4, .2, .24); c.pose('pierre', plaque(rect(a * 5.1 - 1.3, 1, a * 5.1 + 1.3, 6.5), [trefle(a * 5.1 - .62, 1, 1.8, 5), trefle(a * 5.1 + .62, 1, 1.8, 5)], 0, .3)); for (const q of [-.62, .62]) poseStatue(c, q > 0 ? 'apotre' : 'eveque', a * 5.1 + q, 2.3, .12, 2.2); posePinacle(c, 'pinportail', .55, 7.2, .55, trs(a * 3.75, 5.6, .35)) }
    // Contreforts et tourelles à flèche
    for (const a of [-1, 1]) { const x = a * 7.75; c.pose('pierre', box(x - 1.15, 0, -2.2, x + 1.15, 32.6, .75)); c.pose('pierre', box(x - 1.25, 0, -2.2, x + 1.25, 1.4, .95)); for (const y of [9, 20, 28.2]) c.pose('pierre', box(x - 1.25, y, -2.2, x + 1.25, y + .35, .9)); for (const y of [2.4, 10.4, 21.4]) { c.pose('pierre', plaque(rect(x - .95, y, x + .95, y + 5.8), [trefle(x, 1.35, y + .5, y + 4)], .72, .95)); if (y > 20) poseStatue(c, a > 0 ? 'apotre' : 'eveque', x, y + 1.3, .8, 2.3) }
      gable(c, x, 2.4, 29, 2.6, .72, .22); c.pose('pierre', box(x - 1.3, 32.4, -2.3, x + 1.3, 33.2, .9)); poseGargouille(c, trs(x, 31.9, .75), 2.1, a + 1)
      c.pose('pierre', tour([[.42, 33.2], [.42, 38.2]], 8, false), trs(x, 0, -.7)); for (let k = 0; k < 8; k++) { const q = k * PI / 4 + PI / 8; c.serie('coltourelle', 'pierre', () => colonnette(4.4, .11, 6), trs(x + Math.cos(q) * .95, 33.2, -.7 + Math.sin(q) * .95)); c.dans(trs(x, 0, -.7, k * PI / 4), () => { c.pose('pierre', plaque(rect(-.42, 37.1, .42, 38.4), [trefle(0, .58, 37.1, 37.25, 3)], .82, .98)); gable(c, 0, .82, 38.3, 1.5, .84, .16) }) }
      c.pose('pierre', tour([[1.05, 38.4], [.95, 38.7], [.1, 48.6], [0, 48.7]], 8, false, PI / 8), trs(x, 0, -.7)); for (let k = 0; k < 8; k += 1) for (let j = 1; j < 13; j++) { const t = j / 13, q = PI / 8 + k * PI / 4, r = .97 * (1 - t) + .1 * t; poseCrochet(c, 'crochet', 'sculpture', rot(0, q, 0, x + r * Math.cos(q), 38.7 + t * 9.9, -.7 - r * Math.sin(q), .3)) } poseFleuron(c, trs(x, 48.4, -.7, 0, 1.15)) }
    // Balustrade et pignon ajouré
    corniche(c, -6.7, 0, 6.7, 0, 31.2, .9, .5, true); c.pose('pierre', box(-6.9, 31.6, -1.6, 6.9, 32.1, .1)); garde(c, -6.6, .25, 6.6, .25, 32.1, 'trefle', false)
    const yp = 37.7, rp = 2.55; c.pose('pierre', plaque([[-6.7, 32], [6.7, 32], [6.7, 33.1], [0, 45.6], [-6.7, 33.1]], [rose(c, 0, yp, rp, 12, 'petite', -1.6), ...[-1, 1].map(a => lobes(a * 3.95, 34.4, .8, 3)), lobes(0, 42.1, .75, 3)], -1.75, -1.1)); c.pose('pierre', moulure(cercle(0, yp, rp + .2, 40), boudin(.12), -1.08, true), undefined, false)
    for (const a of [-1, 1]) c.pose('verre', plaque(cercle(a * 3.95, 34.4, .8, 12), [], -1.6, -1.58, false, false)); c.pose('verre', plaque(cercle(0, 42.1, .75, 12), [], -1.6, -1.58, false, false))
    c.pose('pierre', moulure([[6.8, 33.1], [0, 45.75], [-6.8, 33.1]], [[-.2, -.5], [.18, -.5], [.18, .5], [-.2, .5]], -1.4)); crochets(c, [-6.6, 33.6, -1.4], [-.2, 45.5, -1.4], 14, .48, -1); crochets(c, [6.6, 33.6, -1.4], [.2, 45.5, -1.4], 14, .48, 1)
    c.pose('pierre', box(-.35, 45.4, -1.75, .35, 46.6, -1.05)); poseStatue(c, s > 0 ? 'roi2' : 'ange', 0, 46.6, -1.4, 2.6); for (const a of [-1, 1]) { posePinacle(c, 'pinpignon', .7, 3.4, .5, trs(a * 5.75, 33.1, -1.3)) }
  })
}
function transept(c: Chantier) {
  croisillon(c, 1, 70.4, 24.1); croisillon(c, -1, 69.4, -25)
  for (const s of [-1, 1]) { const zf = s > 0 ? 24.1 : 25; for (const [x, n] of [[62.2, -1], [77.35, 1]]) {
    c.dans(paroi(x, s * (9 + zf) / 2, n, 0), () => { const h = (zf - 9) / 2, k = n * s; c.pose('pierre', plaque(rect(-h, 0, h, EG - .6), [-1, 1].flatMap(a => [baie(c, { x: a * 3.1 - k * 0, w: 2.7, y0: 23.3, ys: 28.6, niv: 1, prof: .5, archivolte: 1 }), baie(c, { x: a * 3.1, w: 2.2, y0: 15.8, ys: 18.6, niv: 1, prof: .45 })]), -.8, 0)); c.pose('pierre', box(-.6, 0, -.1, .6, EG, .7)); posePinacle(c, 'pinbal', .62, 2.9, .5, trs(0, EG, .4)); poseGargouille(c, trs(0, EG - 1.4, .6), 1.3, 1); corniche(c, -h, 0, h, 0, EG - .9, .9, .6, true) })
    garde(c, x + n * .35, s * 9.35, x + n * .35, s * (zf - 1.2), EG, 'arcade', false) } }
}

/** Toitures de plomb, crêtes, lucarnes. */
function toits(c: Chantier) {
  const h = 8.35, t = h * .985, W0 = 17.2, pan = (a: V3, b: V3, d: V3, e: V3) => c.pose('plomb', new Geo().quad(a, b, d, e)), y = EG + .05
  // Nef et chœur, jusqu'à la croupe ; croisillons
  pan([W0, y, h], [XC, y, h], [XC, FA, 0], [W0, FA, 0]); pan([XC, y, -h], [W0, y, -h], [W0, FA, 0], [XC, FA, 0])
  for (const s of [-1, 1]) { const z = s * (s > 0 ? 22.7 : 23.6), a: V3[] = [[XT + 7.7, y, 0], [XT + 7.7, y, z], [XT, FA, z], [XT, FA, 0]], b: V3[] = [[XT - 7.7, y, z], [XT - 7.7, y, 0], [XT, FA, 0], [XT, FA, z]]; for (const q of [a, b]) { const r = s > 0 ? q.slice().reverse() : q; pan(r[0], r[1], r[2], r[3]) } }
  c.pose('plomb', tour([[h, y], [0, FA]], 36, true), trs(XC, 0, -.2)); c.pose('plomb', box(W0, EG - .1, -9.6, XC, EG + .02, 9.6)); for (const s of [-1, 1]) c.pose('plomb', box(XT - 7.9, EG - .1, s > 0 ? 9 : -23.8, XT + 7.9, EG + .02, s > 0 ? 22.9 : -9)); c.pose('plomb', tour([[9.7, EG - .1], [9.7, EG + .02], [0, EG + .02]], 36), trs(XC, 0, -.2)); void t
  const crete = () => { const g = box(-.5, 0, -.05, .5, .08, .05); g.add(plaque([[-.5, .08], [.5, .08], [.5, .3], [.3, .42], [0, .78], [-.3, .42], [-.5, .3]], [lobes(0, .34, .15, 4, PI / 4, 3), cercle(-.36, .2, .08, 8), cercle(.36, .2, .08, 8)], -.03, .03)); return g }
  const file = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L); for (let k = 0; k < n; k++) { const q = (k + .5) / n; c.serie('crete', 'plomb', crete, trs(x0 + (x1 - x0) * q, FA - .04, z0 + (z1 - z0) * q, angle(x1 - x0, z1 - z0))) } c.pose('plomb', tube([[x0, FA, z0], [x1, FA, z1]], .16, 6)) }
  file(W0, 0, XT - 3.4, 0); file(XT + 3.4, 0, XC, 0); file(XT, 3.4, XT, 22.6); file(XT, -3.4, XT, -23.5)
  c.pose('bronze', croix(7.4), trs(XC, FA - .1, -.2)); c.pose('plomb', tour([[.7, 0], [.35, .5], [.5, .8], [.2, 1.4], [0, 1.6]], 8), trs(XC, FA - .4, -.2))
  const lucarne = () => { const g = box(-.35, -.6, -.9, .35, .45, .35); g.add(plaque([[-.5, .4], [.5, .4], [0, 1]], [], -1.2, .5)); g.add(plaque(rect(-.22, -.1, .22, .36), [], .35, .37)); return g }
  const grande = () => { const g = box(-.95, -1.6, -2, .95, 1.4, .3); g.add(plaque([[-1.15, 1.3], [1.15, 1.3], [0, 3.6]], [lobes(0, 2, .32, 3)], .1, .5)); g.add(plaque([[-1.15, 1.3], [1.15, 1.3], [0, 3.6]], [], -3.1, .1)); g.add(plaque(rect(-1, -1.4, 1, 1.3), [trefle(-.45, .7, -1, .4), trefle(.45, .7, -1, .4)], .3, .5)); g.add(fleuron(), trs(0, 3.4, .3, 0, 1)); return g }
  for (const s of [-1, 1]) { const pt = (u: number): [number, number] => [EG + (FA - EG) * u, s * h * (1 - u)], ry = s > 0 ? 0 : PI
    for (const x of [24, 35.5, 47, 58, 84, 93, 102]) { const [Y, z] = pt(x % 2 ? .4 : .32); c.serie('lucarne', 'plomb', lucarne, trs(x, Y + .3, z, ry)) }
    for (const x of [41, 90]) { const [Y, z] = pt(.2); c.serie('grlucarne', 'plomb', grande, trs(x, Y + .5, z, ry)) }
    for (const n of [-1, 1]) for (const z of [13, 18.5]) c.serie(z > 15 ? 'grlucarne' : 'lucarne', 'plomb', z > 15 ? grande : lucarne, trs(XT + n * 7.7 * (z > 15 ? .8 : .62), EG + (FA - EG) * (z > 15 ? .2 : .38) + .4, s * z, n * PI / 2)) }
}

/** Chevet : murs à pans, chapelles rayonnantes et arcs du rond-point. */
function chevet(c: Chantier) {
  const cz = -.3, Q = [-90, -59, -22, 17, 55, 90].map(a => a * PI / 180), pt = (r: number, a: number): V2 => [XC + r * Math.cos(a), cz + r * Math.sin(a)], rc = (a: number) => 1 / Math.hypot(Math.cos(a) / 25.9, Math.sin(a) / 23)
  const pans = (R: (a: number) => number, A: number[], y0: number, y1: number, ep: number, f: (l: number) => V2[][]) => { for (let k = 0; k < A.length - 1; k++) { const a = pt(R(A[k]), A[k]), b = pt(R(A[k + 1]), A[k + 1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; c.dans(paroi((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, nx, nz), () => c.pose('pierre', plaque(rect(-l / 2 - .15, y0, l / 2 + .15, y1), f(l), -ep, 0))) } }
  const bord = (R: (a: number) => number, A: number[], y: number, h: number, s: number, bal: 'trefle' | 'arcade', yb: number) => { for (let k = 0; k < A.length - 1; k++) { const a = pt(R(A[k]), A[k]), b = pt(R(A[k + 1]), A[k + 1]), a2 = pt(R(A[k]) + .25, A[k]), b2 = pt(R(A[k + 1]) + .25, A[k + 1]); corniche(c, b[0], b[1], a[0], a[1], y, h, s, true); garde(c, a2[0], a2[1], b2[0], b2[1], yb, bal, false) } }
  const fin = (n: number) => Array.from({ length: n + 1 }, (_, k) => -PI / 2 + PI * k / n), F = fin(15)
  pans(rc, F, 0, 10.9, .7, () => [baie(c, { w: 3.15, y0: 2.9, ys: 6.4, niv: 2, prof: .5, gable: 3.3, archivolte: 1 })])
  pans(() => 13.9, Q, 10.5, 21.1, .7, l => (l > 7 ? [-1, 1] : [-1, 1]).map(s => baie(c, { x: s * l * .24, w: 2.5, y0: 15.2, ys: 17.9, niv: 1, prof: .45, gable: 2.3 })))
  const Q2 = Q.flatMap((a, k) => k ? [(a + Q[k - 1]) / 2, a] : [a]); void Q2
  pans(() => 9.15, Q, 20.8, EG - .6, .8, l => [baie(c, { w: Math.min(3.7, l - 1.3), y0: 23.2, ys: 28.1, niv: 1, prof: .5, archivolte: 1 })])
  bord(rc, F, 10.35, .6, .35, 'trefle', 10.9); bord(() => 13.9, Q, 20.5, .6, .4, 'trefle', 21.1); bord(() => 9.15, Q, EG - .9, .9, .6, 'arcade', EG)
  const anneau = (r0: (a: number) => number, y0: number, r1: (a: number) => number, y1: number, A: number[]) => { for (let k = 0; k < A.length - 1; k++) { const a = pt(r0(A[k]), A[k]), b = pt(r0(A[k + 1]), A[k + 1]), d = pt(r1(A[k + 1]), A[k + 1]), e = pt(r1(A[k]), A[k]); c.pose('plomb', new Geo().quad([a[0], y0, a[1]], [b[0], y0, b[1]], [d[0], y1, d[1]], [e[0], y1, e[1]])) } }
  anneau(() => 13, 12.8, rc, 10.9, F); anneau(() => 8.6, 21.1, () => 13.9, 20.95, Q)
  for (const a of F.slice(1, -1)) { const r = rc(a) + .25, [x, z] = pt(r, a); c.pose('pierre', box(-.45, 0, -.5, .45, 10.9, .5), trs(x, 0, z, PI / 2 - a)); posePinacle(c, 'pinchap', .6, 4.6, .45, trs(x, 10.9, z, PI / 2 - a)); poseGargouille(c, paroi(x, z, Math.cos(a), Math.sin(a), 10.2), 1.5, Math.round(a * 9 + 40)) }
  for (const [px, pz] of [[130.6, -10.8], [131.85, 6.76], [121, 19.8], [119.05, -21.9]]) {
    const a = Math.atan2(pz - cz, px - XC), r = Math.hypot(px - XC, pz - cz), m = trs(px, 0, pz, -a), dv = trs(XC, 0, cz, -a)
    c.pose('pierre', box(-1.6, 0, -.85, 1.7, 11.4, .85), m); c.pose('pierre', box(-1.4, 11.4, -.75, 1.3, 18.6, .75), m); c.pose('pierre', box(-1.5, 18.2, -.88, 1.4, 18.7, .88), m); posePinacle(c, 'pinculee', 1.35, 11.6, .42, trs(px, 18.6, pz, -a)); volee(c, dv, r - 1.2, 12.6, 18.6, 9.2); poseGargouille(c, paroi(px, pz, Math.cos(a), Math.sin(a), 17.6).multiply(trs(0, 0, 1.2)), 2.4, Math.round(px)); poseGargouille(c, paroi(px, pz, Math.cos(a), Math.sin(a), 10.6).multiply(trs(0, 0, 1.6)), 2, 1)
  }
  for (const a of Q) { const [x, z] = pt(9.45, a), [u, v] = pt(14, a); c.pose('pierre', box(-.35, 20.9, -.5, .35, EG, .5), trs(x, 0, z, -a)); c.serie('colarc', 'pierre', () => colonnette(8.2, .2), trs(x + Math.cos(a) * .45, 21.1, z + Math.sin(a) * .45)); posePinacle(c, 'pinbal', .62, 2.9, .5, trs(x, EG, z, -a)); c.pose('pierre', box(-.6, 10.8, -.5, .4, 21.1, .5), trs(u, 0, v, -a)); posePinacle(c, 'pinchap', .6, 4.6, .45, trs(u, 21.1, v, -a)); poseGargouille(c, paroi(x, z, Math.cos(a), Math.sin(a), EG - 1.4), 1.3, 2) }
}

/** Flèche de Viollet-le-Duc, rebâtie en 2024 : 96 m, coq compris. */
export function fleche96(c: Chantier) {
  c.dans(trs(XT, 0, -.35), () => {
    const oct = (r0: number, y0: number, r1: number, y1: number) => c.pose('plomb', tour([[r0, y0], [r1, y1]], 8, false, PI / 8)), A = Array.from({ length: 8 }, (_, k) => k * PI / 4 + PI / 8), pl = (y: number, r: number, e = .35) => c.pose('plomb', tour([[r - .25, y - e], [r + .12, y - e * .4], [r + .12, y], [0, y]], 8, false, PI / 8))
    oct(3.5, 36, 3.25, 47.6); pl(48, 3.6, .7)
    const etage = (y0: number, y1: number, r: number, r2: number) => { const ap = r * Math.cos(PI / 8), l = 2 * r * Math.sin(PI / 8), h = y1 - y0
      A.forEach((a, k) => { const m = trs(0, 0, 0, a - PI / 8 + PI / 2); c.dans(m, () => { c.pose('plomb', plaque(rect(-l / 2, y0, l / 2, y1), [ogive(0, l - .55, y0 + .1, y0 + h * .52, .9, 6)], ap - .2, ap)); c.pose('plomb', plaque(ogive(0, l - .5, y0 + h * .42, y0 + h * .52, .9, 6), [trefle(-(l - .55) / 4, (l - .8) / 2, y0 + h * .42, y0 + h * .47, 3), trefle((l - .55) / 4, (l - .8) / 2, y0 + h * .42, y0 + h * .47, 3), lobes(0, y0 + h * .68, l * .16, 4)], ap - .14, ap - .04)); c.serie(`colfl${h.toFixed(1)}`, 'plomb', () => colonnette(h * .5, .06, 6), trs(0, y0 + .1, ap - .1)); c.serie('bal-fl', 'plomb', () => { const g = box(-.5, 0, -.05, .5, .08, .05); g.add(box(-.5, .72, -.06, .5, .82, .06)); for (let q = 0; q < 5; q++) g.add(box(-.43 + q * .2, .08, -.03, -.37 + q * .2, .72, .03)); return g }, trs(0, y0, ap + .18, 0, [l * 1.08, 1, 1])) })
        c.pose('plomb', tube([[r * Math.cos(a), y0, r * Math.sin(a)], [r2 * Math.cos(a), y1, r2 * Math.sin(a)]], .17, 6)); void k }); c.pose('bois', tube([[0, y0 - .5, 0], [0, y1 + .5, 0]], .32, 8)); for (let q = 0; q < 4; q++) { const a = q * PI / 2 + PI / 8; c.pose('bois', tube([[2.2 * Math.cos(a), y0, 2.2 * Math.sin(a)], [-2 * Math.cos(a), y1, -2 * Math.sin(a)]], .1, 5)) } }
    etage(48, 54.4, 3.15, 3.0); pl(54.9, 3.25, .6); etage(54.9, 60.6, 2.75, 2.6); pl(61, 2.85, .5)
    // Aiguille, gâbles et clochetons étagés
    const ye = 61, yh = 89.6, r = (y: number) => 2.05 + (.2 - 2.05) * (y - ye) / (yh - ye); oct(2.05, ye, .2, yh)
    A.forEach((a, k) => { for (let y = ye + 6; y < yh - .6; y += 1.12) poseCrochet(c, 'crfl', 'plomb', rot(0, -a, 0, r(y) * Math.cos(a), y, r(y) * Math.sin(a), .52)); c.pose('plomb', tube([[r(ye) * Math.cos(a), ye, r(ye) * Math.sin(a)], [r(yh) * Math.cos(a), yh, r(yh) * Math.sin(a)]], t => .1 - .06 * t, 5))
      c.dans(trs(0, 0, 0, a - PI / 8 + PI / 2), () => { c.pose('plomb', plaque([[-.98, 61], [.98, 61], [0, 66.6]], [ogive(0, .8, 61.2, 62.4, .9, 5), lobes(0, 63.9, .24, 3)], 1.95, 2.12)); crochets2(c, 61.3, 66.4, 2.05) })
      const h = k % 2 ? 11.4 : 8.6, R = k % 2 ? 2.62 : 2.82; c.serie('clocheton' + k % 2, 'plomb', () => { const g = box(-.17, -6, -.17, .17, 2.4, .17); g.add(box(-.24, 2.2, -.24, .24, 2.5, .24)); g.add(taper(.42, .42, .05, .05, 2.4, h)); for (let q = 0; q < 4; q++) for (let j = 1; j < 9; j++) { const t = j / 9, d = (.21 * (1 - t) + .03) * 1.4, b = PI / 4 + q * PI / 2; g.add(crochet(), rot(0, b, 0, d * Math.cos(b), 2.4 + (h - 2.4) * t, -d * Math.sin(b), .26)) } return g.add(fleuron(), trs(0, h - .1, 0, 0, .7)) }, trs(R * Math.cos(a), 61, R * Math.sin(a), -a)) })
    // Couronne, croix et coq doré
    c.pose('plomb', tour([[.2, 89.3], [.34, 89.6], [.3, 89.9], [.62, 90.3], [.66, 90.75], [.5, 90.8], [.16, 90.9], [.12, 92]], 12)); for (let k = 0; k < 12; k++) { const a = k * PI / 6; poseCrochet(c, 'crfl', 'plomb', rot(0, a, 0, .6 * Math.cos(a), 90.75, -.6 * Math.sin(a), .22)) }
    c.pose('bronze', tube([[0, 91.8, 0], [0, 95.2, 0]], .045, 6)); c.pose('bronze', tube([[-.85, 93.7, 0], [.85, 93.7, 0]], .04, 6)); for (const [x, y] of [[-.85, 93.7], [.85, 93.7]]) poseFleuron(c, rot(0, 0, x < 0 ? PI / 2 : -PI / 2, x, y, 0, .35), false); c.pose('bronze', moulure(cercle(0, 93.7, .42, 20), boudin(.028, 5), 0, true))
    c.pose('or', coq(), trs(0, 95.15, 0, .5, .95))
  })
  // Seize statues dans les noues : douze apôtres et les symboles des évangélistes
  const g = ['apotre', 'apotre2', 'apotre', 'ange'] as const; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let k = 0; k < 4; k++) {
    const u = .2 + k * .155, x = XT + sx * 7.7 * (1 - u) * .98, z = -.2 + sz * 8.35 * (1 - u) * .98, y = EG + (FA - EG) * u + .55, a = Math.atan2(sx, sz), th = sx > 0 && sz > 0 && k === 2 // saint Thomas, tourné vers la flèche
    c.pose('plomb', box(-.5, -1.6, -.5, .5, 1.05, .5), trs(x, y, z, a)); poseStatue(c, th ? 'apotre2' : g[3 - k], x, y + 1.05, z, k === 0 ? 2.2 : 3.1, th ? a + PI : a, 'bronze') }
}
const crochets2 = (c: Chantier, y0: number, y1: number, z: number) => { for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const t = (k + .5) / 7; poseCrochet(c, 'crfl', 'plomb', rot(0, s > 0 ? 0 : PI, 0, s * .95 * (1 - t), y0 + (y1 - y0) * t, z, .26)) } }
function coq() { const S: V2[] = [[-.16, .0], [.12, 0], [.3, .16], [.36, .36], [.42, .52], [.56, .5], [.47, .6], [.45, .7], [.38, .78], [.3, .72], [.26, .6], [.16, .44], [-.02, .36], [-.16, .44], [-.3, .74], [-.5, .84], [-.66, .7], [-.68, .46], [-.55, .56], [-.52, .34], [-.36, .16]]; return plaque(S, [], -.07, .07).add(tube([[0, -.05, 0], [0, .1, 0]], .05, 6)) }

/** Sacristie et maison du chapitre, au sud du chœur. */
function sacristie(c: Chantier) {
  const salle = (x0: number, z0: number, x1: number, z1: number, h: number, nx: number, nz: number, yb: number) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const [a, b, q, w, n] of [[cx, z0, -1, x1 - x0, nx], [cx, z1, 1, x1 - x0, nx], [x0, cz, -2, z1 - z0, nz], [x1, cz, 2, z1 - z0, nz]]) c.dans(paroi(a, b, Math.abs(q) > 1 ? Math.sign(q) : 0, Math.abs(q) > 1 ? 0 : q), () => {
      const l = w / n; c.pose('pierre', plaque(rect(-w / 2, 0, w / 2, h), Array.from({ length: n }, (_, k) => baie(c, { x: (k + .5) * l - w / 2, w: Math.min(2.6, l - 1.5), y0: yb, ys: h - 3.6, niv: 1, prof: .4, gable: 2.2 })), -.6, 0)); corniche(c, -w / 2, 0, w / 2, 0, h - .5, .5, .35, true)
      for (let k = 0; k <= n; k++) { const x = k * l - w / 2; c.pose('pierre', box(x - .4, 0, -.3, x + .4, h - 1.5, .75)); posePinacle(c, 'pinchap', .6, 4.6, .45, trs(x, h - 1.5, .3)) } })
    c.dans(trs(cx, 0, cz), () => { const a = x1 - x0, b = z1 - z0, m = Math.min(a, b), H = h + m * .62; c.pose('ardoise', taper(a, b, Math.max(.05, a - m), Math.max(.05, b - m), h, H)); for (const s of [-1, 1]) poseFleuron(c, trs(a > b ? s * (a - m) / 2 : 0, H - .1, a > b ? 0 : s * (b - m) / 2, 0, 1.6)) }) }
  salle(90, 34, 110, 44.4, 9.6, 4, 2, 2.8); salle(95.2, 44.4, 105.2, 51.7, 11.6, 2, 1, 4)
  // Galeries du cloître
  for (const [x0, z0, x1, z1] of [[81, 24, 86.1, 45], [104.6, 24, 109, 34], [86.1, 40, 90, 46]]) { c.pose('pierre', box(x0, 0, z0, x1, 5.6, z1)); c.pose('ardoise', taper(x1 - x0 + .4, z1 - z0 + .4, .3, z1 - z0 - 3, 5.6, 8.6), trs((x0 + x1) / 2, 0, (z0 + z1) / 2)); const n = Math.round((z1 - z0) / 2.6); for (let k = 0; k < n; k++) for (const s of [-1, 1]) c.dans(paroi(s > 0 ? x1 : x0, z0 + (k + .5) * (z1 - z0) / n, s, 0), () => { baie(c, { w: 1.7, y0: 1.6, ys: 3.3, niv: 1, prof: -.03, colonnes: false }); c.pose('pierre', box(-1.35, 0, 0, -1.05, 5, .4)) }) }
}

export function vaisseau(c: Chantier) {
  const S = [21.1, 27.25, 33.3, 38.9, 44.45, 50.05, 55.65], N = [21.05, 27.2, 33.2, 38.9, 44.4, 50, 55.6], CS = [85.4, 91.2, 96.7, 102.15, 106.8], CN = [84.45, 89.7, 95.05, 99.9, 105.5]
  flanc(c, 1, S, 62.2, false, 16.1); flanc(c, -1, N, 62.2, false, 16.1); flanc(c, 1, CS, XC, true, 77.35); flanc(c, -1, CN, XC, true, 77.35)
  transept(c); chevet(c); toits(c); fleche96(c); sacristie(c)
}
