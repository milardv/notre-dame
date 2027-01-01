// Les prises et les extrémités du squelette restent en coordonnées monde.
// La rotation du buste n'entraîne donc ni la pointe des chaussures ni les poignets.
import { Matrix4, Quaternion, Vector3 } from 'three'

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const repere = new Matrix4()
export class Prise {
  genre: 'bord' | 'arete' | 'joint' = 'joint'
  p = V(); n = V(0, 0, 1); f = V(0, 1)
  cible = V(); rotation = new Quaternion()
  position = V(); orientation = new Quaternion(); erreur = 0; attente = 0
  de = V(); depart = new Quaternion()
  t = 1; d = .2; ok = false
  carre = 1
  ancienneCarre = 1
  s: number; pied: boolean
  constructor(s: number, pied: boolean) { this.s = s; this.pied = pied }
  memoriserPose() { this.de.copy(this.position); this.depart.copy(this.orientation) }
  memoriser() { this.de.copy(this.cible); this.depart.copy(this.rotation) }

  /** Convertit le contact avec la pierre en une pose du poignet ou de la cheville. */
  caler(U: Vector3, S: Vector3, N: Vector3) {
    const bord = this.genre === 'bord'
    if (this.pied) {
      // Sur la carre externe, le talon se lève et la cheville s'incline
      // autour de la pointe. La semelle reste à plat sur une corniche.
      const externe = this.carre < 0 && !bord
      const z = N.clone().negate().addScaledVector(S, this.s * (bord ? .28 : externe ? -.19 : .54))
        .addScaledVector(U, bord ? 0 : externe ? -.37 : -.19).normalize()
      const x = V().crossVectors(U, z).normalize()
      if (!bord) x.applyAxisAngle(z, this.s * (externe ? -.28 : .13))
      const y = V().crossVectors(z, x)
      this.rotation.setFromRotationMatrix(repere.makeBasis(x, y, z))
      this.cible.copy(this.p).addScaledVector(z, bord ? -.145 : -.21)
        .addScaledVector(y, bord ? .095 : .055).addScaledVector(x, -this.s * (externe ? .028 : .005))
    } else {
      const x = this.f.clone().multiplyScalar(this.s)
      const z = V().crossVectors(x, this.n).normalize(), y = V().crossVectors(z, x)
      this.rotation.setFromRotationMatrix(repere.makeBasis(x, y, z)).normalize()
      this.cible.copy(this.p).addScaledVector(this.f, bord ? -.094 : -.157)
        .addScaledVector(y, bord ? .036 : .055)
    }
  }
}

/** Oriente le plan de flexion sans raccourcir les os. Le coude ou le genou
 * décrit un cercle autour de l'axe du membre. Limiter sa composante vers la
 * paroi laisse le genou s'ouvrir latéralement quand le pied monte. */
export function degager(axe: Vector3, pole: Vector3, normale: Vector3, marge: number, rayon: number) {
  const n = normale.clone().addScaledVector(axe, -normale.dot(axe))
  const r = rayon * n.length()
  if (r < 1e-5 || marge >= r) return
  n.normalize()
  const limite = Math.min(1, -marge / r), vers = pole.dot(n)
  if (vers >= limite) return
  const lateral = pole.clone().addScaledVector(n, -vers)
  if (lateral.lengthSq() < 1e-8) lateral.crossVectors(axe, n)
  pole.copy(n).multiplyScalar(limite).addScaledVector(lateral.normalize(), Math.sqrt(1 - limite * limite))
}
