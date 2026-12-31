// Squelette de l'adolescent : pose de repos bras en croix, avant +z, haut +y, gauche +x, semelles à y = 0. Mètres.
import { Quaternion, Vector3 } from 'three'
import type { V3 } from '../kit.ts'
/** [nom, parent, origine, extrémité, articulation correspondante dans les captures CMU] */
const cote = (s: number, n: string, L: string): [string, string, V3, V3, string][] => [
  ['clav' + n, 'poitrine', [s * .03, 1.415, .01], [s * .165, 1.425, -.012], L + 'Shoulder'], ['bras' + n, 'clav' + n, [s * .165, 1.425, -.012], [s * .435, 1.425, -.012], L + 'Arm'], ['avb' + n, 'bras' + n, [s * .435, 1.425, -.012], [s * .685, 1.425, -.012], L + 'ForeArm'], ['main' + n, 'avb' + n, [s * .685, 1.425, -.012], [s * .775, 1.42, -.01], L + 'Hand'],
  ['cuisse' + n, 'bassin', [s * .088, .93, 0], [s * .092, .51, .004], L + 'UpLeg'], ['tibia' + n, 'cuisse' + n, [s * .092, .51, .004], [s * .095, .095, -.022], L + 'Leg'], ['pied' + n, 'tibia' + n, [s * .095, .095, -.022], [s * .1, .032, .1], L + 'Foot'], ['orteil' + n, 'pied' + n, [s * .1, .032, .1], [s * .102, .026, .175], L + 'ToeBase'],
  ['doigtA' + n, 'main' + n, [s * .775, 1.42, -.01], [s * .818, 1.418, -.01], ''], ['doigtB' + n, 'doigtA' + n, [s * .818, 1.418, -.01], [s * .868, 1.414, -.01], ''], ['pouce' + n, 'main' + n, [s * .71, 1.412, .02], [s * .765, 1.402, .06], '']
]
const L: [string, string, V3, V3, string][] = [
  ['bassin', '', [0, .965, 0], [0, 1.03, 0], 'Hips'], ['ventre', 'bassin', [0, 1.03, 0], [0, 1.14, -.004], 'LowerBack'], ['torse', 'ventre', [0, 1.14, -.004], [0, 1.27, -.008], 'Spine'], ['poitrine', 'torse', [0, 1.27, -.008], [0, 1.46, -.014], 'Spine1'], ['cou', 'poitrine', [0, 1.46, -.014], [0, 1.545, .004], 'Neck1'], ['tete', 'cou', [0, 1.545, .004], [0, 1.74, .012], 'Head'],
  ...cote(1, 'G', 'Left'), ...cote(-1, 'D', 'Right')
]
export const NOMS = L.map(l => l[0]), NB = L.length, I = Object.fromEntries(NOMS.map((n, k) => [n, k])) as Record<string, number>
export const PAR = L.map(l => l[1] ? I[l[1]] : -1), ORI = L.map(l => new Vector3(...l[2])), BOUT = L.map(l => new Vector3(...l[3])), CMU = L.map(l => l[4]), DEC = L.map((l, k) => l[1] ? ORI[k].clone().sub(ORI[I[l[1]]]) : ORI[k].clone())
/** Os animés par les captures ; les doigts sont ajoutés par le jeu. */
export const CAP = L.map((l, k) => l[4] ? k : -1).filter(k => k >= 0)
export const HB = .965
export class Pose {
  q = Array.from({ length: NB }, () => new Quaternion()); p = new Vector3(0, HB, 0)
  copier(o: Pose) { for (let k = 0; k < NB; k++) this.q[k].copy(o.q[k]); this.p.copy(o.p); return this }
  vers(o: Pose, t: number) { for (let k = 0; k < NB; k++) this.q[k].slerp(o.q[k], t); this.p.lerp(o.p, t); return this }
  /** Remplace seulement le haut du corps (ou les os donnés). */
  masque(o: Pose, os: number[], t: number) { for (const k of os) this.q[k].slerp(o.q[k], t); return this }
}
/** Positions et rotations dans le repère du personnage. */
export class Globale {
  P = Array.from({ length: NB }, () => new Vector3()); Q = Array.from({ length: NB }, () => new Quaternion())
  de(o: Pose) { for (let k = 0; k < NB; k++) { const j = PAR[k]; if (j < 0) { this.P[k].copy(o.p); this.Q[k].copy(o.q[k]) } else { this.P[k].copy(DEC[k]).applyQuaternion(this.Q[j]).add(this.P[j]); this.Q[k].multiplyQuaternions(this.Q[j], o.q[k]) } } return this }
  bout(k: number, v = new Vector3()) { return v.copy(BOUT[k]).sub(ORI[k]).applyQuaternion(this.Q[k]).add(this.P[k]) }
}
