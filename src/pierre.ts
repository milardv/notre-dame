import { rng } from './kit.ts'

// Même calepinage pour la texture du calcaire et la recherche des prises.
// Chaque assise conserve les quatre tirages de teinte par bloc.
export const CARREAU = 3.2, ASSISE = CARREAU / 8
export function calepinage() {
  const tirage = rng(5)
  return Array.from({ length: 8 }, () => {
    const debut = tirage() * 200 / 2048, n = 4 + Math.floor(tirage() * 2)
    const joints = Array.from({ length: n }, (_, k) => (debut + (k + (tirage() - .5) * .45) / n) % 1)
    const blocs = joints.map(() => [tirage(), tirage(), tirage(), tirage()])
    return { joints: joints.sort((a, b) => a - b), blocs }
  })
}
const assises = calepinage()

/** Décalage horizontal, en mètres, vers le joint montant le plus proche.
 * L'axe et le sens des lignes suivent la projection du matériau pierre. */
export function jointMontant(u: number, y: number) {
  const ligne = Math.floor(-y / ASSISE)
  const { joints } = assises[(ligne % 8 + 8) % 8]
  let proche = Infinity
  for (const joint of joints) {
    const d = joint - u / CARREAU
    const ecart = (d - Math.round(d)) * CARREAU
    if (Math.abs(ecart) < Math.abs(proche)) proche = ecart
  }
  return proche
}
