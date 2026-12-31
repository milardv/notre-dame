// Uniformes communs à toutes les matières.
import { Color, type Data3DTexture, Matrix4, type Texture, Vector3 } from 'three'
export const partage = {
  uCiel: { value: null as Data3DTexture | null }, uNuit: { value: 0 }, uTemps: { value: 0 }, uFin: { value: 1 },
  uOmbre: { value: null as Texture | null }, uOmbreM: { value: new Matrix4() }, uOmbreOn: { value: 0 }, uEc: { value: new Vector3() }, uRay: { value: .3 },
  uSolC: { value: null as Texture | null }, uSolP: { value: null as Texture | null }, uSolM: { value: new Matrix4() }, uSolD: { value: new Vector3(0, 1, 0) }, uSolCol: { value: new Color() },
  uRef: { value: null as Texture | null }, uRefM: { value: new Matrix4() }, uRefOn: { value: 0 }
}
