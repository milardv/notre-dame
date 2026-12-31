// Ornements répétés : chaque exemplaire choisit son niveau de détail, et ce qui sort du champ n'est pas envoyé à la carte graphique.
import { type BufferGeometry, DynamicDrawUsage, InstancedMesh, type Material, type Matrix4, type PerspectiveCamera, Vector3 } from 'three'

export class Serie {
  a: InstancedMesh; b?: InstancedMesh; private m: Float32Array; private s: Float32Array; private n: number
  constructor(g: BufferGeometry, loin: BufferGeometry | null, mat: Material, M: Matrix4[]) {
    const n = this.n = M.length; this.m = new Float32Array(n * 16); this.s = new Float32Array(n * 4); g.computeBoundingSphere(); const v = new Vector3(), e = g.boundingSphere!; M.forEach((m, k) => { m.toArray(this.m, k * 16); v.copy(e.center).applyMatrix4(m); this.s.set([v.x, v.y, v.z, e.radius * m.getMaxScaleOnAxis()], k * 4) })
    const f = (q: BufferGeometry) => { const i = new InstancedMesh(q, mat, n); i.instanceMatrix.setUsage(DynamicDrawUsage); i.castShadow = true; i.frustumCulled = false; i.matrixAutoUpdate = false; return i }; this.a = f(g); if (loin) this.b = f(loin); this.tout()
  }
  tout() { (this.a.instanceMatrix.array as Float32Array).set(this.m); this.a.count = this.n; this.a.visible = true; this.maj(this.a); if (this.b) { this.b.count = 0; this.b.visible = false } }
  private maj(i: InstancedMesh) { const q = i.instanceMatrix; q.clearUpdateRanges(); q.addUpdateRange(0, i.count * 16); q.needsUpdate = true }
  /** `d` : axe de vue ; `t` : tangente de l'angle conservé ; `pres` : distance du plein détail ; `mini` : rayon apparent en dessous duquel on n'affiche rien. */
  trier(p: Vector3, d: Vector3, cos: number, sin: number, pres: number, mini: number) {
    const s = this.s, A = this.a.instanceMatrix.array as Float32Array, B = this.b?.instanceMatrix.array as Float32Array | undefined; let na = 0, nb = 0
    for (let k = 0, j = 0; k < this.n; k++, j += 4) { const x = s[j] - p.x, y = s[j + 1] - p.y, z = s[j + 2] - p.z, r = s[j + 3], l = Math.sqrt(x * x + y * y + z * z); if (l > r * 1.2) { if (r < l * mini) continue; const u = x * d.x + y * d.y + z * d.z, w = Math.sqrt(Math.max(0, l * l - u * u)); if (w * cos - u * sin > r) continue } const T = B && l - r > pres ? B : A, o = (T === A ? na++ : nb++) * 16, i = k * 16; for (let q = 0; q < 16; q++) T[o + q] = this.m[i + q] }
    this.a.count = na; this.a.visible = na > 0; if (na) this.maj(this.a); if (this.b) { this.b.count = nb; this.b.visible = nb > 0; if (nb) this.maj(this.b) }
  }
}
export class Tri {
  private p = new Vector3(1e9, 0, 0); private d = new Vector3(); private w = new Vector3(); private eau = false; series: Serie[] = []
  oublier() { this.p.x = 1e9 }
  /** Marge de 13° autour du champ : le tri n'est refait que lorsque la caméra a assez bougé. `eau` : garder aussi ce que voit le miroir de la Seine. */
  maj(cam: PerspectiveCamera, pres: number, haut: number, eau: boolean) {
    cam.getWorldDirection(this.w); if (this.p.distanceToSquared(cam.position) < .5 && this.w.dot(this.d) > .984 && eau === this.eau) return; this.p.copy(cam.position); this.d.copy(this.w); this.eau = eau
    const v = cam.fov * Math.PI / 360, h = Math.tan(v); let a = Math.atan(h * Math.hypot(1, cam.aspect)) + .23; if (eau) a = Math.min(Math.PI, a + 2 * Math.abs(Math.asin(this.w.y))); const c = Math.cos(a), s = Math.sin(a), mini = 1.5 * h / (haut * .5); for (const x of this.series) x.trier(this.p, this.d, c, s, pres, mini)
  }
}
