// Exécuter avec Node 24. La simulation, les gestes et le squelette sont ceux du jeu.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Quaternion, Vector3 } from 'three'
import { box } from '../src/kit.ts'
import { Monde } from '../src/ecureuil/corps.ts'
import { Ado, RA } from '../src/ado/corps.ts'
import { Gestes, Mouvement } from '../src/ado/anim.ts'
import { I } from '../src/ado/squelette.ts'

const gestes = new Gestes(readFileSync(new URL('../public/gestes.bin', import.meta.url)).buffer)
const haut = new Vector3(0, 1, 0)
const cas = [
  // nom, hauteur, profondeur, vitesse, angle, présence d'une balustrade
  ['saut', .57, .35, 7.3], ['lateral', .75, .40, 7.3],
  ['passe', .95, .36, 4.3, .86], ['passe', .95, .36, 7.3, -.86],
  ['kong', 1.14, .36, 4.3], ['assis', 1.14, .40, 7.3],
  ['monter', 1.20, 5, 4.3], ['retablir', 4.8, 5, 4.3],
  ['retablir', 5.94, .34, 4.3, 0, true], ['retablir', 5.94, .34, 7.3, 0, true]
]

function essai(hz, nom, h, profondeur, vite, angle = 0, rampe = false) {
  const geo = box(-20, -1, -50, 20, 0, 50)
  if (rampe) {
    // Profil du flanc de la nef, avec tablette, ajours et main courante.
    geo.add(box(-20, 0, .27, 20, 4.8, 6)).add(box(-20, 4.66, -.13, 20, 4.8, 1))
    geo.add(box(-20, 5.79, 0, 20, h, profondeur))
    for (const x of [-.5, 0, .5]) geo.add(box(x - .06, 4.8, .11, x + .06, 5.8, .23))
  } else geo.add(box(-20, 0, 0, 20, h, profondeur))
  const m = new Monde(geo), a = new Ado(m)
  const anim = new Mouvement({ regarder() {}, appliquer() {} }, gestes, m)
  anim.ecoute(a)
  const direction = new Vector3(Math.sin(angle), 0, Math.cos(angle))
  const tangent = n => direction.clone().applyQuaternion(new Quaternion().setFromUnitVectors(haut, n))
  const point = (n, bout = false) => (bout ? anim.g.bout(I[n]) : anim.g.P[I[n]].clone()).applyQuaternion(a.qr).add(a.pr)
  const dt = 1 / hz, pas = dt > .02 ? 2 : 1, contexte = [hz, nom, h, vite, angle].join(' ')
  let depart, images = 0, contacts = 0, sons = 0, ecart = 0, plusBas = 0
  let pied = false, main = false
  anim.prise = () => { if (a.geste) sons++ }
  a.poser(new Vector3(0, 0, -5), direction)
  for (let i = 0; i < hz * 12; i++) {
    const cmd = { dir: a.vol ? direction.clone() : tangent(a.n), voulu: tangent(a.moyenne), vite, saut: false, tenu: false }
    for (let j = 0; j < pas; j++) a.maj(dt / pas, cmd)
    anim.maj(dt, a, direction)
    assert(Number.isFinite(a.c.length() + anim.pose.p.length()), contexte)
    assert(anim.pose.q.every(q => Math.abs(q.length() - 1) < 1e-4), contexte)
    if (a.impulsion) {
      for (const p of anim.pr) if (p.t >= 1 && p.position.distanceTo(p.cible) < .035) {
        if (p.pied) pied = true
        else if (pied) main = true
      }
    }
    const g = a.geste
    if (!g) {
      if (depart) break
      continue
    }
    depart ??= g
    assert.equal(g.nom, nom, contexte)
    assert.equal(!!g.rampe, rampe, contexte)
    images++
    const prises = g.mains.map((p, k) => point(k ? 'mainD' : 'mainG').distanceTo(p))
    const une = nom === 'lateral' || nom === 'passe'
    const erreur = une ? prises[g.cote > 0 ? 0 : 1] : Math.max(...prises)
    if (erreur < .02) contacts++
    // Extrémités, genoux, coudes et bassin du squelette final, en mètres.
    const mesure = (p, r) => {
      if (p.z > -.008 && p.z < profondeur + .01 && (!rampe || p.y > h - .15)) {
        const d = h + r - p.y
        if (d > ecart) { ecart = d; plusBas = g.t }
      }
    }
    for (const cote of ['G', 'D']) {
      mesure(point('tibia' + cote), .08); mesure(point('pied' + cote), .08)
      mesure(point('orteil' + cote), .026); mesure(point('orteil' + cote, true), .026)
      mesure(point('main' + cote), .02); mesure(point('avb' + cote), .06)
    }
    mesure(point('bassin'), .08)
  }
  assert(depart && images > .4 * hz && !a.geste && a.mode === 'sol', contexte)
  assert.equal(sons, nom === 'saut' ? 0 : 1, contexte)
  if (nom !== 'saut') assert(contacts / hz >= .045, contexte + ' appui des mains trop bref')
  if (nom === 'retablir') assert(main && pied, contexte + ' appel manqué sur le mur')
  else assert(depart.a.z < -.45, contexte + ' appel trop tardif')
  assert(ecart < .015, contexte + ' pénétration de ' + ecart.toFixed(3) + ' m à ' + plusBas.toFixed(2))
  const sol = rampe ? 4.8 : profondeur > 1 ? h : 0
  assert(Math.abs(a.c.y - RA - sol) < .015 && a.c.z > .4 && !a.retours, contexte)
  return { hz, nom, rampe, vite, images, appui_ms: Math.round(1000 * contacts / hz), penetration_mm: Math.round(ecart * 1000) }
}

console.table([30, 60, 120].flatMap(hz => cas.map(c => essai(hz, ...c))))

// Les deux sens de course latérale. Mesurer les chevilles du squelette
// après résolution, et non les cibles calculées par le placement des pieds.
function mur(hz, sens) {
  const geo = box(-40, -1, -50, 40, 0, 50).add(box(-40, 0, 0, 40, 12, 10))
  const m = new Monde(geo), a = new Ado(m)
  const anim = new Mouvement({ regarder() {}, appliquer() {} }, gestes, m)
  anim.ecoute(a)
  const dir = new Vector3(sens * Math.sin(1), 0, Math.cos(1))
  a.poser(new Vector3(0, 0, -4), dir)
  const dt = 1 / hz, nb = dt > .02 ? 2 : 1
  let images = 0, appuis = 0, min = 5, max = 0
  const touches = new Set()
  for (let i = 0; i < hz * 3; i++) {
    const cmd = { dir: dir.clone().applyQuaternion(new Quaternion().setFromUnitVectors(haut, a.n)), vite: 7.3, tenu: false, saut: false }
    for (let j = 0; j < nb; j++) a.maj(dt / nb, cmd)
    anim.maj(dt, a, dir)
    if (!a.courtMur) continue
    images++
    for (const [j, cote] of ['G', 'D'].entries()) {
      const monde = nom => anim.g.P[I[nom + cote]].clone().applyQuaternion(a.qr).add(a.pr)
      for (const nom of ['tibia', 'pied', 'orteil', 'avb', 'main']) min = Math.min(min, -monde(nom).z)
      const t = (anim.phase + 1.12 - j * .5) % 1 - .12
      if (t >= 0 && t <= .205) {
        const ancre = anim.foulees[j]
        assert(ancre)
        touches.add(ancre)
        max = Math.max(max, monde('pied').distanceTo(ancre))
        appuis++
      }
    }
  }
  assert(a.mur && !a.courtMur && !a.retours, 'Reprise de grimpe après la course murale')
  assert(images > hz * .65 && appuis > hz * .27 && touches.size >= 3, 'Foulées murales manquantes')
  assert(max < .001, 'Cheville qui glisse sur le mur')
  assert(min > .024, 'Bras ou jambe dans la paroi')
  return { hz, sens, images, foulees: touches.size, glisse_mm: Math.round(max * 1000) }
}
console.table([30, 60, 120].flatMap(hz => [-1, 1].map(sens => mur(hz, sens))))
