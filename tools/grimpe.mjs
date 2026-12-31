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

const mur = new Monde(box(-40, -40, -1, 40, 60, 0))
const gestes = new Gestes(readFileSync(new URL('../public/gestes.bin', import.meta.url)).buffer)
const extremites = [I.mainG, I.mainD, I.piedG, I.piedD]
const articulations = [I.avbG, I.avbD, I.tibiaG, I.tibiaD]
const regard = new Vector3(0, 0, -1)
function essai(hz, x, y, vite) {
  const c = new Ado(mur), anim = new Mouvement({ regarder() {}, appliquer() {} }, gestes, mur)
  anim.ecoute(c)
  c.mode = 'mur'; c.c.set(0, 20, RA); c.n.set(0, 0, 1); c.nl.copy(c.n)
  const dir = new Vector3(x, y, 0).normalize(), dt = 1 / hz
  const monde = i => anim.g.P[i].clone().applyQuaternion(c.qr).add(c.pr)
  const avant = [], gestesParMembre = [0, 0, 0, 0]
  let min = 4, glisse = 0, marge = 1
  for (let j = 0; j < hz * 10; j++) {
    c.maj(dt, { dir, vite, saut: false, tenu: false })
    anim.maj(dt, c, regard)
    assert(anim.pose.q.every(q => Math.abs(q.length() - 1) < 1e-4))
    if (j < hz) continue
    let contacts = 0
    for (const [k, p] of anim.pr.entries()) {
      marge = Math.min(marge, monde(articulations[k]).z)
      const position = monde(extremites[k])
      if (p.t >= 1 && p.ok && (p.pied || anim.quelle !== p.s)) {
        if (avant[k]) glisse = Math.max(glisse, position.distanceTo(avant[k]))
        else gestesParMembre[k]++
        if (position.distanceTo(p.cible) < .025) contacts++
        avant[k] = position
      } else avant[k] = null
    }
    min = Math.min(min, contacts)
  }
  assert.equal(c.contours, 0, 'Faux obstacle sur paroi plane')
  assert(min >= (vite > 6 ? 2 : 3), 'Appui perdu')
  assert(marge > .065, 'Coude ou genou dans le mur')
  assert(glisse < .001, 'Appui glissant')
  if (vite) assert(gestesParMembre.every(n => n >= 4), 'Membre inactif')
  return { hz, x, y, vite, min, glisse_mm: +(glisse * 1000).toFixed(2), marge_cm: +(marge * 100).toFixed(1) }
}
const resultats = []
for (const hz of [30, 60, 120]) {
  for (const params of [[0, 1, 4.3], [0, -1, 4.3], [1, 0, 4.3], [-1, 1, 4.3], [0, 1, 1.4], [0, 1, 7.3], [0, 0, 0]]) {
    resultats.push(essai(hz, ...params))
  }
}
console.table(resultats)
