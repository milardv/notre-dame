import { box, Chantier, extrude, plaque, trs, type Geo, type V2 } from '../kit.ts'
import { facade } from './facade.ts'
import { vaisseau } from './vaisseau.ts'

/** Noyaux pleins, invisibles, en retrait des murs : une fente du décor ne mène jamais dans l'édifice. */
export function noyaux(s: Geo) {
  s.add(box(7.5, -1, -20.5, 17, 33, 20.5)); for (const [x0, x1, z, y] of [[17, 61.4, 22.3, 11.7], [17, 61.4, 12.7, 20.8], [17, 107.2, 7.9, 32.2], [78.4, 107.2, 21.7, 10.3], [78.4, 107.2, 12.7, 20.3]]) s.add(box(x0, -1, -z, x1, y, z))
  s.add(box(63.9, -1, -21.2, 75.7, 30.8, 21.2)); const T: V2[] = [[-7.2, 32.3], [7.2, 32.3], [0, 41.8]], t: V2[] = [[-6.1, 30.8], [6.1, 30.8], [6.1, 32.4], [0, 41.4], [-6.1, 32.4]]
  s.add(plaque(T, [], 0, 87), trs(20, 0, 0, Math.PI / 2)); s.add(plaque(t, [], -21, 21), trs(69.77, 0, 0))
  for (const [r, y] of [[20.4, 10.3], [11.8, 20.3], [7.3, 32.2]]) s.add(extrude(Array.from({ length: 13 }, (_, k) => [107.2 + r * Math.sin(k * Math.PI / 12), -r * Math.cos(k * Math.PI / 12)] as V2), -1, y))
}
export function cathedrale() { const c = new Chantier(); facade(c); vaisseau(c); noyaux(c.solide); return c }
