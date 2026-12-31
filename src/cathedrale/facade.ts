// Façade occidentale et tours. Repère : x vers le chevet, z vers le sud, origine au milieu de la façade.
import { arc, boudin, box, cercle, Chantier, fleche, lobes, moulure, ogive, paroi, plaque, rect, taper, tour, trefle, trs, tube, type V2, type V3 } from '../kit.ts'
import { baie, poseCrochet, poseFleuron, poseFigurine, posePinacle, colonnette, corniche, gable, garde, type Genre, poseChimere, poseGargouille, poseStatue, rose, rot } from './ornements.ts'
const PI = Math.PI
/** Contreforts de la façade, en z : gauche (nord) à droite (sud). */
const CF: V2[] = [[-23.4, -20.2], [-8.3, -6.1], [6.1, 8.3], [19.7, 22.9]]
const mur = (c: Chantier, x0: number, x1: number, y0: number, y1: number, z: number, ep: number, trous: V2[][] = []) => c.pose('pierre', plaque(rect(x0, y0, x1, y1), trous, z - ep, z))

function portail(c: Chantier, cx: number, W: number, ys: number, k: number, st: Genre[], trumeau: Genre) {
  const N = 6, pas = .42, pr = .56, z0 = -.9, L = (j: number) => W - 2 * pas * j, wi = L(N), bas = 5.7
  for (let j = 0; j <= N; j++) {
    const w = L(j), z = z0 - pr * j; if (j) c.pose('pierre', plaque(rect(cx - W / 2 - .2, 0, cx + W / 2 + .2, ys + fleche(W, k) + .2), [ogive(cx, w, 0, ys, k, 10)], z - pr, z, false))
    c.pose('pierre', moulure(arc(cx, w, ys, k, 10).reverse(), boudin(.11), z - .02), undefined, false)
    if (j === N) break
    // Voussures peuplées et ébrasements
    const wm = w - pas * 1.05, P = arc(cx, wm, ys + .05, k, 24); let d = .55; for (let q = 1; q < P.length; q++) { const [a, b] = [P[q - 1], P[q]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); d += l; if (d > 1.02 && Math.abs(b[0] - cx) > .4) { d = 0; const inc = (b[0] < cx ? -1 : 1) * Math.min(1, (b[1] - ys) / (fleche(W, k))) * .85; poseFigurine(c, rot(0, 0, inc, b[0], b[1] - .1, z - pr * .45, .84)) } }
    for (const s of [-1, 1]) {
      const x = cx + s * (wm / 2 + .04), i = s < 0 ? j : N + j; c.serie('jambp', 'pierre', () => colonnette(2.1, .13), trs(x, .35, z - pr * .5), false)
      if (st.length > 8 || (j > 0 && j < 5)) poseStatue(c, st[i % st.length], x, 2.65, z - pr * .42, 2.9, -s * .55, 'sculpture', true); else c.serie('jambh', 'pierre', () => colonnette(3.6, .12), trs(x, 2.5, z - pr * .5), false)
    }
  }
  for (const s of [-1, 1]) { const x = cx + s * (W / 2 - pas * N / 2); c.pose('pierre', plaque([[x - s * pas * N / 2 - s * .1, 0], [x + s * pas * N / 2 + s * .02, 0], [x + s * pas * N / 2 + s * .02, .3], [x - s * pas * N / 2 - s * .1, .3]], [], z0 - pr * N, z0 - pr * N * .2)) }
  const zt = z0 - pr * (N + 1) + .1; c.pose('pierre', plaque(ogive(cx, wi + .1, bas, ys, k), [], zt - .3, zt, false))
  for (const [y, h] of [[bas, 1.15], [bas + 1.5, 1.15]] as V2[]) { c.pose('pierre', box(cx - wi / 2, y - .2, zt, cx + wi / 2, y, zt + .32)); const n = Math.floor(wi * .92 / .46); for (let q = 0; q < n; q++) poseFigurine(c, trs(cx + (q - (n - 1) / 2) * .46, y, zt + .15, Math.sin(q * 7) * .3, h)) }
  const yc = bas + 3; c.pose('pierre', box(cx - wi * .36, yc - .2, zt, cx + wi * .36, yc, zt + .4)); poseStatue(c, trumeau === 'vierge' ? 'vierge' : 'roi2', cx, yc, zt + .22, 2.1); for (const s of [-1, 1]) { poseStatue(c, 'ange', cx + s * 1.05, yc, zt + .2, 1.5, -s * .5); poseFigurine(c, trs(cx + s * 1.75, yc, zt + .2, -s * .6, 1)) }
  // Trumeau, vantaux et pentures
  c.pose('pierre', box(cx - .42, 0, zt - .35, cx + .42, bas - .2, zt + .25)); poseStatue(c, trumeau, cx, 2.2, zt + .42, 2.7, 0, 'sculpture', true); c.pose('pierre', box(cx - .36, 1.9, zt + .2, cx + .36, 2.2, zt + .7))
  c.pose('bois', box(cx - wi / 2, 0, zt - .5, cx + wi / 2, bas - .15, zt - .3, true))
  for (const s of [-1, 1]) for (const y of [1, 2.8, 4.6]) { const X = (t: number) => cx + s * (wi / 2 - t * (wi / 2 - .55)); c.pose('fer', tube([[X(0), y, zt - .28], [X(.95), y, zt - .28]], .05, 5), undefined, false); for (const t of [.3, .55, .8]) for (const d of [-1, 1]) { const p: V3[] = []; for (let q = 0; q <= 9; q++) { const a = q / 9 * 4.6, r = .38 * (1 - q / 13); p.push([X(t) + s * -r * Math.sin(a) * .8, y + d * (.36 - r * Math.cos(a) * .95), zt - .28]) } c.pose('fer', tube(p, .026, 4), undefined, false) } }
}

function occidentale(c: Chantier) {
  const baies: [number, number, number, number, Genre[], Genre][] = [[-14.25, 9.9, 6.3, .78, ['eveque', 'ange', 'roi', 'apotre', 'vierge', 'apotre2', 'eveque', 'ange'], 'vierge'], [0, 11.2, 6.6, .78, ['apotre', 'apotre2', 'eveque', 'apotre2', 'apotre', 'apotre2', 'apotre2', 'apotre', 'apotre2', 'apotre', 'apotre', 'apotre2'], 'apotre'], [14, 9.9, 6.3, .78, ['apotre', 'roi2', 'roi', 'apotre2', 'apotre', 'roi3', 'vierge', 'eveque'], 'eveque']]
  mur(c, -23.4, 22.9, 0, 15.2, -.9, .56, baies.map(b => ogive(b[0], b[1], 0, b[2], b[3], 12)))
  for (const b of baies) portail(c, ...b)
  { const P: V2[] = [[-14.25 + 5.5, 9.6], [-14.25, 15], [-14.25 - 5.5, 9.6]]; c.pose('pierre', moulure(P, [[-.18, 0], [.18, 0], [.14, .32], [-.14, .32]], -.9)) }
  for (const [a, b] of CF) { c.pose('pierre', box(a, 0, -1, b, 15.2, 0)); c.pose('pierre', box(a - .12, 0, -1, b + .12, 1.1, .14)); const m = (a + b) / 2; c.pose('pierre', box(m - .75, 5.6, 0, m + .75, 5.95, .5)); c.pose('pierre', plaque(rect(m - .85, 6, m + .85, 10.2), [trefle(m, 1.3, 6.05, 8.6)], 0, .22)); poseStatue(c, a < -20 || a > 10 ? 'eveque' : 'vierge', m, 5.95, .28, 2.9, 0, 'sculpture', true) }
  corni(c, 15.15, .85, .45)
  // Galerie des rois : vingt-huit statues
  c.pose('pierre', box(-23.5, 15.2, -2.6, 23, 16, .1)); mur(c, -23.4, 22.9, 16, 20.3, -1.55, 1.05)
  const p = 46.3 / 28, S: Genre[] = ['roi', 'roi2', 'roi3', 'roi', 'roi3', 'roi2']; const trous: V2[][] = []
  for (let k = 0; k <= 28; k++) { const x = -23.4 + k * p; c.serie('colroi', 'pierre', () => colonnette(3.05, .115), trs(x + (k ? k === 28 ? -.14 : 0 : .14), 16, -.2)); if (k < 28) { poseStatue(c, S[(k * 5 + (k >> 2)) % 6], x + p / 2, 16.02, -.8, 3.35, Math.sin(k * 3.7) * .14); trous.push(trefle(x + p / 2, p - .22, 18.95, 19.15, 4)) } }
  c.pose('pierre', plaque(rect(-23.4, 18.95, 22.9, 20.4), trous, -.42, -.02)); corni(c, 20.3, .95, .6, true); c.pose('pierre', box(-23.5, 20.35, -4.4, 23, 21.2, .12)); garde(c, -23.4, -.25, 22.9, -.25, 21.2, 'trefle')
  // Étage de la rose
  const yr = 27.9; mur(c, -23.4, 22.9, 21, 35.6, -2.4, .7, [cercle(0, yr, 5.45, 56), ogive(-14.25, 9.5, 21.25, 26.9, .73, 12), ogive(14, 9.3, 21.25, 26.9, .73, 12)])
  c.pose('pierre', plaque(cercle(0, yr, 5.6, 56), [rose(c, 0, yr, 4.85, 12, 'ouest', -4)], -3.7, -3.05, false)); for (const [r, z] of [[5.5, -2.36], [5.75, -2.3], [5.1, -3.02]]) c.pose('pierre', moulure(cercle(0, yr, r, 56), boudin(.12), z, true), undefined, false)
  for (const cx of [-14.25, 14]) {
    const w = cx < 0 ? 9.5 : 9.3; c.dans(trs(0, 0, -3.05), () => { const t = [baie(c, { x: cx - 2.35, w: 2.7, y0: 21.9, ys: 26.1, niv: 1, archivolte: 2 }), baie(c, { x: cx + 2.35, w: 2.7, y0: 21.9, ys: 26.1, niv: 1, archivolte: 2 }), rose(c, cx, 31, 1.55, 6, 'petite', -.5)]; c.pose('pierre', plaque(ogive(cx, w + .4, 21.1, 26.9, .73, 10), t, -.6, 0, false)) })
    c.pose('pierre', moulure(arc(cx, w - .1, 26.9, .73, 12).reverse(), boudin(.13), -2.5), undefined, false); c.pose('pierre', moulure(arc(cx, w + .5, 26.9, .73, 12).reverse(), [[-.12, 0], [.12, 0], [.1, .16], [-.1, .16]], -2.4)); for (const s of [-1, 1]) c.pose('pierre', plaque(lobes(cx + s * 4.1, 34.2, .78, 3), [lobes(cx + s * 4.1, 34.2, .52, 3)], -2.4, -2.18))
  }
  for (const s of [-1, 1]) c.pose('pierre', plaque(lobes(s * 5.1, 34.2, .8, 3), [lobes(s * 5.1, 34.2, .54, 3)], -2.4, -2.18))
  poseStatue(c, 'vierge', 0, 21.9, -1.35, 3.4); c.pose('pierre', box(-.8, 21.2, -1.8, .8, 21.95, -.8)); for (const s of [-1, 1]) { poseStatue(c, 'ange', s * 1.75, 21.9, -1.4, 2.7, -s * .6); c.pose('pierre', box(s * 1.75 - .5, 21.2, -1.8, s * 1.75 + .5, 21.95, -.9)) }
  poseStatue(c, 'adam', -14.25, 22.2, -1.7, 2.7); poseStatue(c, 'eve', 14, 22.2, -1.7, 2.7); for (const x of [-14.25, 14]) c.pose('pierre', box(x - .45, 21.2, -2.4, x + .45, 22.22, -1.3))
  for (const [a, b] of CF) { const m = (a + b) / 2, w = b - a; c.pose('pierre', box(a, 21, -2.6, b, 26.6, -.85)); c.pose('pierre', box(a + .1, 26.6, -2.6, b - .1, 35.6, -1.55)); c.pose('pierre', plaque([[a - .1, 26.5], [b + .1, 26.5], [b + .1, 26.8], [m, 28.9], [a - .1, 26.8]], [lobes(m, 27.4, .34, 3)], -1.6, -.78)); poseFleuron(c, trs(m, 28.7, -1.15, 0, .8)); c.pose('pierre', box(m - w * .28, 28.9, -1.6, m + w * .28, 35.6, -1.2)) }
  corni(c, 35.1, 1.1, .4, true, -1.55, -2.4); c.pose('pierre', box(-23.4, 35.5, -4, 22.9, 36.2, -1.15))
  // Grande galerie à colonnade
  const colon = (x0: number, x1: number, n: number, z: number) => { const q = (x1 - x0) / n, t: V2[][] = [], y = 41.3; for (let k = 0; k < n; k++) { const x = x0 + (k + .5) * q; t.push(trefle(x, q - .2, y, y + .35)); if (k < n - 1) t.push(lobes(x + q / 2, 43.35, .36, k % 2 ? 4 : 3)); if (k) { c.serie('colgal', 'pierre', () => colonnette(4.75, .13), trs(x0 + k * q, 36.55, z - .1)); c.serie('colgal', 'pierre', () => colonnette(4.75, .13), trs(x0 + k * q, 36.55, z - .75)) } }
    c.pose('pierre', plaque(rect(x0, y, x1, 44.4), t, z - .3, z)); c.pose('pierre', plaque(rect(x0, y, x1, 44.4), t, z - .95, z - .65)); c.pose('pierre', box(x0, 36.1, z - 1.1, x1, 36.6, z + .15)) }
  c.pose('pierre', box(-23.4, 36.1, -4.4, 22.9, 36.3, -1.2))
  colon(-20.2, -8.3, 9, -1.55); colon(-6.1, 6.1, 9, -1.55); colon(8.3, 19.7, 9, -1.55)
  c.dans(trs(0, 0, -4), () => { for (const [x0, x1, cx] of [[-23.4, -6.1, -14.25], [6.1, 22.9, 14]]) c.pose('pierre', plaque(rect(x0, 36.2, x1, 44.4), [-2.2, 2.2].map(e => baie(c, { x: cx + e, w: 2, y0: 37, ys: 40.9, niv: 1, prof: .4 })), -.5, 0)) })
  for (const [a, b] of CF) { const m = (a + b) / 2; c.pose('pierre', box(a, 36.1, -4, b, 44.4, -1.15)); for (const x of [a + .1, m, b - .1]) c.serie('colcf', 'pierre', () => colonnette(5.4, .14), trs(x, 36.3, -1.05), false); c.pose('pierre', plaque(rect(a - .05, 41.7, b + .05, 43), [trefle((a + m) / 2 + .03, (b - a) / 2 - .3, 41.7, 41.95), trefle((b + m) / 2 - .03, (b - a) / 2 - .3, 41.7, 41.95)], -1.2, -.85)); gable(c, m, b - a + .1, 42.9, 1.5, -1.1, .25) }
}
/** Corniche continue de la façade, posée dans le repère de paroi. */
function corni(c: Chantier, y: number, h: number, s: number, f = false, z = 0, zr = 0) { void zr; c.dans(trs(-23.4, 0, z), () => corniche(c, 0, 0, 46.3, 0, y, h, s, f)) }

/** Une tour : plan mesuré, x0..x1 et z0..z1 pour le fût. ext = côté extérieur (−1 nord, +1 sud). */
function clocher(c: Chantier, x0: number, x1: number, z0: number, z1: number, ext: number) {
  const zi = ext > 0 ? z0 : z1, ze = ext > 0 ? z1 : z0, bz = ext * 24.3, zm = ext * 21.1, pl = Math.min(zm, zi), ph = Math.max(zm, zi)
  c.pose('pierre', box(5.9, 0, pl, 16.1, 45, ph))
  // Flanc extérieur : contreforts à ressauts et tourelle d'escalier
  c.dans(paroi(9.5, zm, 0, ext), () => {
    const X = (x: number) => ext * (x - 9.5), bx = (a: number, b: number, y0: number, y1: number, p: number) => c.pose('pierre', box(Math.min(X(a), X(b)), y0, -.3, Math.max(X(a), X(b)), y1, p))
    for (const [a, b] of [[1.9, 5.2], [13.3, 16.5]] as V2[]) { bx(a, b, 0, 12.8, 3.35); bx(a, b, 12.8, 24, 3.05); bx(a, b, 24, 35.6, 2.4); bx(a, b, 35.6, 44.4, 1.7); bx(a - .1, b + .1, 0, 1.2, 3.5)
      const m = X((a + b) / 2), w = b - a; for (const [y, p] of [[12.6, 3.45], [23.8, 3.15]] as V2[]) c.pose('pierre', box(m - w / 2 - .1, y, 0, m + w / 2 + .1, y + .35, p)); c.pose('pierre', plaque([[m - w / 2, 28], [m + w / 2, 28], [m, 30.4]], [], 0, 2.9)); poseFleuron(c, trs(m, 30.2, 2.6, 0, .8)); for (const q of [-1, 0, 1]) c.serie('colcf', 'pierre', () => colonnette(5.4, .14), trs(m + q * (w / 2 - .15), 36.3, 1.8), false); gable(c, m, w, 42.6, 1.7, 1.65, .25)
      poseGargouille(c, trs(m, 44.1, 1.7), 2.1, a > 9 ? 1 : 0) }
    const m = X(9.35); c.pose('pierre', tour([[2.75, 0], [2.75, 1.2], [2.55, 1.4], [2.55, 25.6], [2.75, 25.7], [2.75, 26.1], [2.35, 26.7], [2.35, 32.6], [2.6, 32.8], [2.6, 33.2], [0, 38]], 8, false, PI / 8), trs(m, 0, .75)); poseFleuron(c, trs(m, 37.8, .75, 0, 1))
    for (let k = 0; k < 9; k++) c.pose('fer', box(m - .07, 3 + k * 2.6, 3.0, m + .07, 4.1 + k * 2.6, 3.11), undefined, false)
    // Étage de la rose, côté : fenêtres hautes ; puis colonnade en retour
    const n = 5, a = X(5.2), b = X(13.3), L = Math.min(a, b), R = Math.max(a, b), q = (R - L) / n, t: V2[][] = []; for (let k = 0; k < n; k++) { t.push(trefle(L + (k + .5) * q, q - .25, 41.3, 41.65)); if (k) c.serie('colgal', 'pierre', () => colonnette(4.75, .13), trs(L + k * q, 36.55, 1.05)) } c.pose('pierre', plaque(rect(L, 41.3, R, 44.4), t, .9, 1.2)); c.pose('pierre', box(L, 35.4, -.1, R, 36.6, 1.3)); for (const s of [-1, 1]) baie(c, { x: s * 1.7, w: 1.5, y0: 37, ys: 40.6, niv: 1, prof: -.05, colonnes: false })
  })
  // Face orientale au-dessus des combles des bas-côtés
  c.dans(paroi(16.1, (pl + ph) / 2, 1, 0), () => { for (const s of [-1, 1]) baie(c, { x: s * 3, w: 2.4, y0: 25, ys: 29.4, niv: 1, prof: -.03, colonnes: true }); const n = 8, L = -6.6, q = 13.2 / n, t: V2[][] = []; for (let k = 0; k < n; k++) { t.push(trefle(L + (k + .5) * q, q - .22, 41.3, 41.65)); c.serie('colgal', 'pierre', () => colonnette(4.75, .13), trs(L + k * q, 36.55, .85)) } c.pose('pierre', plaque(rect(L, 41.3, -L, 44.4), t, .7, 1)); c.pose('pierre', box(L, 35.6, -.1, -L, 36.6, 1.1)); for (const x of [-6.9, 6.9]) c.pose('pierre', box(x - .9, 14, -.2, x + .9, 44.4, 1.75)) })
  // Plateforme de la galerie des chimères
  const g0 = ext > 0 ? 4.9 : -24.8, g1 = ext > 0 ? 24.4 : -4.6; c.pose('pierre', box(-.4, 44.35, g0, 17.9, 45.4, g1))
  // Beffroi
  const Y0 = 45.4, Y1 = 65, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2; c.pose('fer', box(x0 + 1.7, Y0, z0 + 1.7, x1 - 1.7, Y1, z1 - 1.7), undefined, false)
  for (const [nx, nz] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as V2[]) c.dans(paroi(cx + nx * hx, cz + nz * hz, nx, nz), () => {
    const w = nx ? hz : hx, ouv = 2.25, e = 2.28, ys = 58.6, T = [-e, e].map(x => ogive(x, ouv, 46.8, ys, .95, 9)); c.pose('pierre', plaque(rect(-w, Y0, w, Y1), T, -1.5, 0, false))
    for (const x of [-e, e]) {
      for (let j = 0; j < 4; j++) { c.pose('pierre', moulure(arc(x, ouv + .1 + j * .42, ys, .95, 9).reverse(), boudin(.11 + (j === 3 ? .03 : 0)), .02 + j * .07), undefined, j === 3); for (const s of [-1, 1]) c.serie('colbef', 'pierre', () => colonnette(11.8, .1, 7), trs(x + s * (ouv / 2 + .06 + j * .2), 46.8, .05 + j * .06), j === 2) }
      for (let k = 0; k < 13; k++) { const y = 47.4 + k * 1.12; c.pose('bois', box(-ouv / 2, -.05, -.65, ouv / 2, .05, .65), rot(.65, 0, 0, x, y, -.75)) }
      const A = arc(x, ouv + 1.75, ys, .95, 10); for (let k = 2; k < A.length - 1; k += 1) poseCrochet(c, 'crochet', 'sculpture', rot(0, A[k][0] < x ? PI : 0, 0, A[k][0], A[k][1], .28, .34))
    }
    for (const x of [-w, 0, w]) c.serie('colbeflong', 'pierre', () => colonnette(14, .13, 7), trs(x * .985, 45.6, .12), false)
    // Contreforts d'angle avec leurs rangs de crochets
    for (const s of [-1, 1]) { const b = s * (w - .62); c.pose('pierre', box(b - .74, Y0, -.2, b + .74, 59.2, 1.85)); c.pose('pierre', box(b - .62, 59.2, -.2, b + .62, 62, 1.45)); c.pose('pierre', plaque([[b - .8, 59], [b + .8, 59], [b, 61.1]], [], 1.2, 1.95)); c.pose('pierre', box(s * w - .1, Y0, -.1, s * w + s * .95, 57.4, .95)); posePinacle(c, 'pincoin', .85, 5, .3, trs(s * (w + .45), 57.2, .5)); for (const q of [-1, 1]) { c.serie('colcfb', 'pierre', () => colonnette(13, .1, 6), trs(b + q * .72, 45.5, 1.86), false); for (let k = 0; k < 15; k++) poseCrochet(c, 'crochet', 'sculpture', rot(0, -PI / 2, 0, b + q * .36, 46.4 + k * .84, 1.84, .34)) }
      posePinacle(c, 'pinbef', 1.1, 4.6, .3, trs(b, 61.6, .75)); poseGargouille(c, trs(b, 63.9, .15), 1.9, s > 0 ? 1 : 2) }
    c.dans(trs(-w, 0, 0), () => { corniche(c, 0, 0, 2 * w, 0, 63.6, .9, .35, true); corniche(c, -.35, .35, 2 * w + .35, .35, 64.6, 1.5, .75, true) })
  })
  c.pose('pierre', box(x0 - 1, 66, z0 - 1, x1 + 1, 66.7, z1 + 1)); for (const [a, b, d, e] of [[x0 - .8, z0 - .8, x0 - .8, z1 + .8], [x0 - .8, z1 + .8, x1 + .8, z1 + .8], [x1 + .8, z1 + .8, x1 + .8, z0 - .8], [x1 + .8, z0 - .8, x0 - .8, z0 - .8]]) garde(c, a, b, d, e, 66.7, 'quadri')
  c.pose('plomb', taper(hx * 2 - 1, hz * 2 - 1, .6, .6, 66.6, 69.4), trs(cx, 0, cz)); c.pose('fer', tube([[cx, 69, cz], [cx, 75, cz]], .035, 5), undefined, false)
  c.pose('pierre', tour([[1.15, 66.6], [1.15, 69.6], [1.35, 69.8], [1.35, 70.1], [0, 73.4]], 8, false, PI / 8), trs(x0 + .9, 0, ze - ext * .9)); poseFleuron(c, trs(x0 + .9, 73.2, ze - ext * .9, 0, .9))
}

export function facade(c: Chantier) {
  c.dans(paroi(0, 0, -1, 0), () => occidentale(c))
  c.pose('pierre', box(1.2, 0, -21.3, 6.2, 45, -20.3)); c.pose('pierre', box(1.2, 0, 19.8, 6.2, 45, 21))
  clocher(c, 3.1, 15.85, 6.9, 20.05, 1); clocher(c, 3.4, 15.7, -20.5, -6.4, -1)
  // Entre les tours : terrasse, passage oriental et pignon de la nef
  c.pose('plomb', box(3, 33.6, -6.5, 16.3, 34.2, 7)); c.pose('pierre', box(-.4, 44.35, -4.7, 3.3, 45.4, 5)); c.pose('pierre', box(12.6, 44.35, -4.7, 16, 45.4, 5))
  c.dans(paroi(12.7, .2, -1, 0), () => { const t: V2[][] = [], q = 13 / 7; for (let k = 0; k < 7; k++) { t.push(trefle(-6.5 + (k + .5) * q, q - .25, 41, 41.4)); c.serie('colgal', 'pierre', () => colonnette(4.75, .13), trs(-6.5 + k * q, 36.25, -.15)) } c.pose('pierre', plaque(rect(-6.6, 41, 6.6, 44.4), t, -.35, 0)); c.pose('pierre', box(-6.6, 34, -.5, 6.6, 36.3, .1)) })
  c.dans(paroi(16.6, 0, -1, 0), () => c.pose('pierre', plaque([[-9, 14], [9, 14], [9, 33], [8, 33.4], [0, 44.4], [-8, 33.4], [-9, 33]], [ogive(-1.6, 1.6, 35, 37.4), ogive(1.6, 1.6, 35, 37.4)], -1.3, 0)))
  // Balustrade et chimères
  const B: V2[] = [[-.3, -24.7], [-.3, 24.3], [17.8, 24.3], [17.8, 5], [15.9, 5], [15.9, -4.7], [17.8, -4.7], [17.8, -24.7]], I: V2[] = [[3.2, -4.6], [3.2, 4.9], [12.7, 4.9], [12.7, -4.6]]
  for (let k = 0; k < B.length; k++) { const a = B[k], b = B[(k + 1) % B.length]; garde(c, a[0], a[1], b[0], b[1], 45.4, 'quadri'); corniche(c, a[0], a[1], b[0], b[1], 44.3, 1.05, .45, true) }
  garde(c, I[0][0], I[0][1], I[1][0], I[1][1], 45.4, 'quadri'); garde(c, I[3][0], I[3][1], I[2][0], I[2][1], 45.4, 'quadri')
  const O = (x: number, z: number, nx: number, nz: number, v: number, h = 1.35) => poseChimere(c, v, paroi(x, z, nx, nz, 46.5), h)
  O(-.25, -24.6, -1, -.5, 0, 1.55); O(-.25, -20.6, -1, 0, 1); O(-.25, -13.8, -1, 0, 3); O(-.25, -7.2, -1, .3, 4); O(-.25, 0, -1, 0, 1); O(-.25, 7.4, -1, -.3, 2, 1.5); O(-.25, 14, -1, 0, 3); O(-.25, 20.4, -1, 0, 4); O(-.25, 24.2, -1, .6, 1, 1.5)
  O(4, 24.25, 0, 1, 3); O(9.3, 24.25, 0, 1, 2, 1.4); O(15, 24.25, 0, 1, 4); O(17.7, 24.2, 1, 1, 1); O(17.7, 14, 1, 0, 3); O(17.7, 5.1, 1, -.4, 4); O(4, -24.65, 0, -1, 4); O(9.5, -24.65, 0, -1, 1); O(15, -24.65, 0, -1, 3); O(17.7, -24.6, 1, -1, 2); O(17.7, -14, 1, 0, 1); O(17.7, -4.8, 1, .4, 3)
}
