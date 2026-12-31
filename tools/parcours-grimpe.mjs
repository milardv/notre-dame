// Avec Vite lancé : node tools/shot.mjs tools/parcours-grimpe.mjs 640 480 'http://127.0.0.1:5201/?dev&pas&ado'
import assert from 'node:assert/strict'

export default async ({ ev }) => {
  const resultats = await ev(() => {
    const { ado, mouv, jeu, T, Vector3, pas } = window.G
    const parcours = [
      [-3, -7.2, -Math.PI / 2], [-3, 14, -Math.PI / 2], [-3, 21, -Math.PI / 2],
      [30, 26, 0], [71, -34, Math.PI], [69, 34, 0], [100, -34, Math.PI]
    ]
    return parcours.map(([x, z, yaw]) => {
      T.clear()
      ado.poser(new Vector3(x, .1, z), new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)))
      jeu.yaw = yaw
      for (let i = 0; i < 3; i++) pas(1 / 60)
      const retours = ado.retours
      let images = 0, invalides = 0, appuis = 0, ecarts = 0, balustrades = 0
      T.add('KeyW')
      while (images < 4200 && ado.c.y < 18) {
        pas(1 / 60)
        images++
        if (ado.geste?.rampe && ado.geste.t === 0) balustrades++
        if (!Number.isFinite(ado.c.length() + mouv.pose.p.length()) ||
          mouv.pose.q.some(q => !(Math.abs(q.length() - 1) < .01))) invalides++
        if (!ado.mur || ado.courtMur || ado.vit >= .6 || ado.bond || mouv.poids <= .995) continue
        for (const p of mouv.pr) if (p.t >= 1 && p.ok && (p.pied || mouv.quelle !== p.s)) {
          appuis++
          if (p.position.distanceTo(p.cible) > .035) ecarts++
        }
      }
      T.clear()
      return { x, z, images, hauteur: ado.c.y, invalides, retours: ado.retours - retours,
        balustrades, appuis, ecarts, pourcentage: +(100 * ecarts / appuis).toFixed(1) }
    })
  })
  console.table(resultats)
  const total = cle => resultats.reduce((s, r) => s + r[cle], 0)
  console.log(total('appuis'), 'appuis mesurés, dont', total('ecarts'), 'écarts au-delà de 3,5 cm')
  assert(total('balustrades') > 0, 'Aucune sortie sur balustrade')
  for (const r of resultats) {
    assert(r.hauteur >= 18 && !r.invalides && !r.retours && r.appuis > 0, JSON.stringify(r))
  }
}
