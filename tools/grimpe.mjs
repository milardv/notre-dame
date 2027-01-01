// Exécuter avec Node 24 depuis le projet. Même physique, BVH et squelette que le jeu.
// Seuls le rendu et le son sont écartés. Le mur de référence est le plan z = 0.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { box } from '../src/kit.ts'
import { Monde } from '../src/ecureuil/corps.ts'
import { Ado, RA } from '../src/ado/corps.ts'
import { Gestes, Mouvement } from '../src/ado/anim.ts'
import { I } from '../src/ado/squelette.ts'
import { ASSISE, jointMontant } from '../src/pierre.ts'

const mur = new Monde(box(-40, -40, -1, 40, 60, 0))
const gestes = new Gestes(readFileSync(new URL('../public/gestes.bin', import.meta.url)).buffer)
const extremites = [I.mainG, I.mainD, I.piedG, I.piedD]
const articulations = [I.avbG, I.avbD, I.tibiaG, I.tibiaD]
const regard = new Vector3(0, 0, -1)
const racines = [I.brasG, I.brasD, I.cuisseG, I.cuisseD]
function essai(hz, x, y, vite, transitions = false) {
  const c = new Ado(mur), anim = new Mouvement({ regarder() {}, appliquer() {} }, gestes, mur)
  anim.ecoute(c)
  c.mode = 'mur'; c.c.set(0, 20, RA); c.n.set(0, 0, 1); c.nl.copy(c.n)
  const dir = new Vector3(), dt = 1 / hz
  const monde = i => anim.g.P[i].clone().applyQuaternion(c.qr).add(c.pr)
  const avant = [], gestesParMembre = [0, 0, 0, 0]
  let min = 4, glisse = 0, marge = 1
  const vertical = !transitions && x === 0 && y === 1 && vite === 4.3
  const pas = [], vitesseBassin = [], appuis = [], angles = [0, 0, 0, 0], avantPli = []
  let bassin, amplitude = 0, pointe = 0, mainLibre = false
  // Reprendre pendant le relâchement du bras, traverser puis inverser la montée.
  const suite = transitions ? [[1.9, 0, 1], [3.8, 0, 0], [1.5, 0, 1], [2, -1, 0], [2, 0, -1], [2, 0, 1]] : [[10, x, y]]
  for (const [temps, dx, dy] of suite) {
    dir.set(dx, dy, 0).normalize()
    for (let j = 0; j < Math.round(hz * temps); j++) {
      c.maj(dt, { dir, vite: dx || dy ? vite : 0, saut: false, tenu: false })
      anim.maj(dt, c, regard)
      assert(anim.pose.q.every(q => Math.abs(q.length() - 1) < 1e-4))
      if (anim.t < 1) continue
      mainLibre ||= anim.sec > .9
      if (vertical) {
        const centre = monde(I.bassin)
        if (bassin) vitesseBassin.push((centre.y - bassin.y) * hz)
        amplitude = Math.max(amplitude, Math.abs(centre.x))
        bassin = centre
      }
      let contacts = 0
      for (const [k, p] of anim.pr.entries()) {
        const pli = monde(articulations[k])
        marge = Math.min(marge, pli.z)
        const position = monde(extremites[k])
        if (vertical || transitions) {
          if (avantPli[k]) pointe = Math.max(pointe, pli.distanceTo(avantPli[k]) * hz)
          avantPli[k] = pli
        }
        if (p.t >= 1 && p.ok && (p.pied || anim.quelle !== p.s)) {
          if (avant[k]) glisse = Math.max(glisse, position.distanceTo(avant[k]))
          else {
            gestesParMembre[k]++
            if (vertical && anim.t > 1.5) {
              pas.push(k)
              if (!p.pied) {
                const lit = Math.abs(p.p.y - Math.round(p.p.y / ASSISE) * ASSISE)
                appuis.push(Math.min(lit, Math.abs(jointMontant(p.p.x, p.p.y))))
              }
            }
          }
          if (vertical) {
            const angle = monde(racines[k]).sub(pli).angleTo(position.clone().sub(pli))
            angles[k] = Math.max(angles[k], angle * 180 / Math.PI)
          }
          if (position.distanceTo(p.cible) < .025) contacts++
          avant[k] = position
        } else avant[k] = null
      }
      min = Math.min(min, contacts)
    }
  }
  if (vertical) {
    // Mesurer le squelette affiché et les contacts, indépendamment de la phase interne.
    assert(pas.length > 20)
    const apres = [2, 3, 1, 0] // main G → pied G → main D → pied D
    for (let j = 1; j < pas.length; j++) {
      assert.equal(pas[j], apres[pas[j - 1]], 'Ordre des transferts')
    }
    assert(appuis.filter(d => d < .01).length >= .9 * appuis.length, 'Doigts entre deux joints')
    assert(angles.every(a => a > 140), 'Extension insuffisante ' + angles)
    assert(amplitude > .1 && Math.min(...vitesseBassin) < .1 && Math.max(...vitesseBassin) > .6, 'Poussée des jambes')
  }
  if (transitions) assert(mainLibre, 'La main ne se relâche jamais au repos')
  if (vertical || transitions) assert(pointe < 9, 'Retournement brutal du coude ou du genou ' + pointe)
  assert.equal(c.contours, 0, 'Faux obstacle sur paroi plane')
  assert(min >= (vite > 6 ? 2 : 3), 'Appui perdu')
  assert(marge > .065, 'Coude ou genou dans le mur')
  assert(glisse < .001, 'Appui glissant')
  if (vite) assert(gestesParMembre.every(n => n >= 4), 'Membre inactif')
  return { hz, x, y, vite: transitions ? 'reprise' : vite, min, glisse_mm: +(glisse * 1000).toFixed(2), marge_cm: +(marge * 100).toFixed(1) }
}
const resultats = []
for (const hz of [30, 60, 120]) {
  for (const params of [[0, 1, 4.3], [0, -1, 4.3], [1, 0, 4.3], [-1, 1, 4.3], [0, 1, 1.4], [0, 1, 7.3], [0, 0, 0]]) {
    resultats.push(essai(hz, ...params))
  }
  resultats.push(essai(hz, 0, 1, 4.3, true))
}
console.table(resultats)
