// Géométrie des passements. Tous les points d'appui restent dans le repère du décor.
import { Vector3 } from 'three'
import type { Monde } from '../ecureuil/corps.ts'

const Y = new Vector3(0, 1, 0), bas = new Vector3(0, -1, 0)
export type Franchi = 'saut' | 'kong' | 'lateral' | 'passe' | 'assis' | 'monter' | 'retablir'
export interface Geste {
  nom: Franchi; t: number; d: number; a: Vector3; b: Vector3
  bord: Vector3; dir: Vector3; v: number; cote: number
  mains: [Vector3, Vector3]; profondeur: number; rampe?: boolean
}
export const lisser = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }
const avancer = (p: Vector3, dir: Vector3, d: number) => p.clone().addScaledVector(dir, d)

/** Les deux poignets se posent sur le dessus, doigts vers l'avant. Les rayons
 * indépendants permettent de suivre une arête oblique ou légèrement irrégulière. */
function paumes(m: Monde, bord: Vector3, dir: Vector3, face: Vector3, largeur: number) {
  const axe = new Vector3().crossVectors(Y, face).normalize()
  const main = (s: number) => {
    const p = avancer(bord, axe, s * largeur)
    const r = m.rayon(avancer(p, Y, .09), bas, .18)
    if (!r || Math.abs(r.face?.normal.y ?? 0) < .78) return null
    return avancer(r.point, Y, .028)
  }
  const g = main(1), d = main(-1)
  if (!g || !d || dir.dot(face) < .45) return null
  return [g, d] as [Vector3, Vector3]
}

/** Détection à une foulée du muret. On distingue une barre fine d'un
 * replat profond et on vérifie la place pour les jambes et la réception. */
export function anticiper(m: Monde, c: Vector3, dir: Vector3, v: number, rayon: number, cote: number): Geste | null {
  const portee = Math.min(1.37, .62 + .107 * v)
  const mur = m.rayon(avancer(c, Y, 1.04 - rayon), dir, portee) ??
    m.rayon(avancer(c, Y, 1.17 - rayon), dir, portee) ??
    m.rayon(avancer(c, Y, .53 - rayon), dir, portee)
  if (!mur?.face || mur.distance < .47 || Math.abs(mur.face.normal.y) > .3) return null
  const face = mur.face.normal.clone().setY(0).normalize()
  if (face.dot(dir) < 0) face.negate()
  const biais = face.dot(dir)
  if (biais < .48) return null
  const origine = avancer(mur.point, face, .09).setY(c.y + 1.48 - rayon)
  const r = m.rayon(origine, bas, 1.01)
  if (!r?.face || Math.abs(r.face.normal.y) < .86) return null
  const bord = r.point.clone(), h = bord.y - c.y + rayon
  if (h < .51 || h > 1.35 || m.rayon(avancer(bord, Y, .05), Y, 1.45)) return null
  // Vérifier qu'on ne va pas sauter à travers l'obstacle situé juste devant.
  const devant = m.rayon(c, dir, mur.distance - .17)
  if (devant && devant.distance < mur.distance - .17) return null
  const l = bord.clone().sub(c).dot(dir)
  const sommet = (z: number) => m.rayon(avancer(c, dir, l + z).setY(bord.y + .22), bas, .34)
  let profondeur = 0
  for (const z of [.12, .24, .36, .48, .6, .72, .84]) {
    const p = sommet(z)
    if (!p || Math.abs(p.point.y - bord.y) > .09) break
    profondeur = z
  }
  const plateforme = profondeur >= .72
  const sortie = plateforme ? .63 : Math.max(.96, profondeur + .82, .18 * v)
  const auDessus = avancer(c, Y, bord.y + .27 - c.y)
  if (m.rayon(auDessus, dir, l + sortie + .18) || m.rayon(avancer(auDessus, Y, .61), dir, l + sortie)) return null
  const sol = m.rayon(avancer(auDessus, dir, l + sortie), bas, h + 1.2)
  if (plateforme && (!sol || Math.abs(sol.point.y - bord.y) > .09)) return null
  if (!plateforme && sol && sol.point.y > bord.y - .28) return null
  const vide = !sol || sol.point.y < c.y - rayon - .75
  if (vide && v < 6) return null
  const b = avancer(c, dir, l + sortie).setY(vide ? c.y : sol!.point.y + rayon)
  if (m.proche(b, rayon * .9) || m.rayon(b, Y, 1.4)) return null

  const nom = plateforme ? 'monter' : h < .63 && v > 4.8 ? 'saut' :
    biais < .78 ? 'passe' : h < .89 ? 'lateral' : v > 5.6 && profondeur <= .36 ? 'assis' : 'kong'
  if (nom === 'passe') cote = new Vector3().crossVectors(Y, dir).dot(face) > 0 ? 1 : -1
  const mains = paumes(m, bord, dir, face, plateforme ? .245 : .205)
  if (!mains) return null
  const d = plateforme ? .58 + h * .21 : Math.max(.48 + .11 * h, Math.min(.82, (l + sortie) / (v * .91)))
  return { nom, t: 0, d, a: c.clone(), b, bord, dir, v, cote, mains, profondeur }
}

/** Au-dessus du bandeau de pierre, une balustrade ajourée peut laisser passer
 * un rayon à hauteur d'épaule. Sonder sa traverse par le haut et vérifier
 * la surface sur laquelle on redescendra de l'autre côté. */
function balustrade(m: Monde, c: Vector3, dir: Vector3, rayon: number, cote: number): Geste | null {
  const origine = avancer(c, dir, rayon - .10).setY(c.y + 2.16)
  const dessus = m.rayon(origine, bas, 1.15)
  if (!dessus || Math.abs(dessus.face?.normal.y ?? 0) < .94) return null
  const h = dessus.point.y
  const front = m.rayon(avancer(dessus.point, dir, -.65).setY(h - .07), dir, .82)
  if (!front || Math.abs(front.face?.normal.dot(dir) ?? 0) < .92) return null
  const bord = avancer(front.point, dir, .074).setY(h)
  const sol = m.rayon(avancer(bord, dir, .87).setY(h + .2), bas, 1.6)
  if (!sol || Math.abs(sol.face?.normal.y ?? 0) < .9 || h - sol.point.y < .57) return null
  const b = avancer(sol.point, Y, rayon)
  if (m.proche(b, rayon * .92) || m.rayon(b, Y, 1.55) || m.rayon(avancer(bord, Y, .04), Y, 1.35) ||
    m.rayon(avancer(bord, Y, .45), dir, 1.04)) return null
  const a = avancer(bord, dir, -.42).setY(h - .83)
  if (m.proche(a, rayon * .85) || m.rayon(a, Y, 1.42)) return null
  const mains = paumes(m, bord, dir, dir, .26)
  if (!mains) return null
  return { nom: 'retablir', rampe: true, t: 0, d: 1.58, a, b, bord, dir, v: 2.5, cote, mains, profondeur: .34 }
}

/** Une vraie sortie de paroi exige une tablette stable à deux mains et
 * assez de surface et de hauteur libre pour poser le pied puis se relever. */
export function sortie(m: Monde, c: Vector3, n: Vector3, rayon: number, cote: number): Geste | null {
  const dir = n.clone().negate().setY(0).normalize()
  const rampe = balustrade(m, c, dir, rayon, cote)
  if (rampe) return rampe
  if (m.rayon(avancer(c, Y, .89), dir, rayon + .64)) return null
  const point = avancer(c, dir, rayon + .08)
  const r = m.rayon(avancer(point, Y, .89), bas, .55)
  if (!r?.face || Math.abs(r.face.normal.y) < .92) return null
  const bord = r.point.clone()
  const b = avancer(bord, dir, .56)
  const sol = m.rayon(avancer(b, Y, .12), bas, .22)
  if (!sol || Math.abs(sol.point.y - bord.y) > .055) return null
  b.copy(sol.point).addScaledVector(Y, rayon)
  if (m.proche(b, rayon * .94) || m.rayon(b, Y, 1.56) ||
      m.rayon(avancer(bord, Y, .05), Y, 1.35) || m.rayon(avancer(bord, dir, -.17).setY(bord.y + .15), Y, 1.2) || m.rayon(avancer(bord, Y, .5), dir, .85)) return null
  const mains = paumes(m, bord, dir, dir, .255)
  if (!mains) return null
  return { nom: 'retablir', t: 0, d: 1.24, a: c.clone(), b, bord, dir, v: 1.65, cote, mains, profondeur: .75 }
}

/** Phase 0,5 lorsque le bassin passe exactement au-dessus des poignets. */
export function phase(g: Geste) {
  if (g.nom === 'monter' || g.nom === 'retablir') return g.t
  const passage = g.bord.clone().sub(g.a).dot(g.dir) / g.b.clone().sub(g.a).dot(g.dir)
  return g.t <= passage ? .5 * g.t / passage : .5 + .5 * (g.t - passage) / (1 - passage)
}
