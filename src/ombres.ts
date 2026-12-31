// Ombre du soleil à pénombre variable : nette au contact, floue loin de l'obstacle, comme en vrai.
import { DepthTexture, DoubleSide, LessEqualCompare, LinearFilter, type Material, type Mesh, MeshBasicMaterial, NearestFilter, OrthographicCamera, type Scene, UnsignedIntType, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three'
import type { Serie } from './instances.ts'
import { partage } from './partage.ts'

const COTE = 184, PROF = 410
export const OMBRE = `
uniform highp sampler2DShadow uSolC; uniform highp sampler2D uSolP; uniform mat4 uSolM; uniform float uFin;
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float ombreSoleil(vec3 p) {
  vec3 u = (uSolM * vec4(p, 1.)).xyz * .5 + .5; if (any(greaterThan(abs(u - .5), vec3(.5)))) return 1.; u.z -= .00016;
  float a = ign(gl_FragCoord.xy) * 6.2831853, zb = 0., n = 0.; int N = uFin > .5 ? 8 : 5;
  for (int i = 0; i < N; i++) { float r = sqrt((float(i) + .5) / float(N)), t = a + float(i) * 2.399963; float z = texture(uSolP, u.xy + vec2(cos(t), sin(t)) * r * .0026).r; if (z < u.z) { zb += z; n += 1.; } }
  if (n < .5) return 1.; float w = clamp((u.z - zb / n) * ${(PROF * .0105 / COTE).toFixed(6)}, .00024, .0030), s = 0.; int K = uFin > .5 ? 12 : 6;
  for (int i = 0; i < K; i++) { float r = sqrt((float(i) + .5) / float(K)), t = a + float(i) * 2.399963; s += texture(uSolC, vec3(u.xy + vec2(cos(t), sin(t)) * r * w, u.z)); } return s / float(K);
}`
export const uniformesOmbre = () => ({ uSolC: partage.uSolC, uSolP: partage.uSolP, uSolM: partage.uSolM, uFin: partage.uFin })

export class Ombres {
  private cam = new OrthographicCamera(-COTE / 2, COTE / 2, COTE / 2, -COTE / 2, 10, 10 + PROF); private net: WebGLRenderTarget; private large: WebGLRenderTarget; private mat = new MeshBasicMaterial({ side: DoubleSide }); private troue?: MeshBasicMaterial; private centre = new Vector3(58, 22, 0)
  private r: WebGLRenderer; private scene: Scene
  constructor(r: WebGLRenderer, scene: Scene, n: number) {
    this.r = r; this.scene = scene; const f = (c: number, cmp: boolean) => { const d = new DepthTexture(c, c, UnsignedIntType); if (cmp) { d.compareFunction = LessEqualCompare; d.minFilter = d.magFilter = LinearFilter } else d.minFilter = d.magFilter = NearestFilter; return new WebGLRenderTarget(c, c, { depthTexture: d }) }
    this.net = f(n, true); this.large = f(1024, false); partage.uSolC.value = this.net.depthTexture; partage.uSolP.value = this.large.depthTexture
  }
  /** Le décor est fixe : la carte n'est refaite que si le soleil change. */
  cuire(dir: Vector3, series: Serie[], cacher: { visible: boolean }[]) {
    const c = this.cam; c.position.copy(this.centre).addScaledVector(dir, 215); c.lookAt(this.centre); c.updateMatrixWorld(); partage.uSolM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    const mats: [Mesh, Material | Material[]][] = [], vis: [{ visible: boolean }, boolean][] = []; for (const s of series) s.tout(); for (const o of cacher) { vis.push([o, o.visible]); o.visible = false }
    this.scene.traverse(o => { const m = o as Mesh; if (!m.isMesh) return; if (!m.castShadow) { vis.push([m, m.visible]); m.visible = false } else { const x = m.material as MeshBasicMaterial; mats.push([m, x]); m.material = x.alphaTest ? this.troue ??= new MeshBasicMaterial({ map: x.map, alphaTest: x.alphaTest, side: DoubleSide }) : this.mat } })
    for (const t of [this.net, this.large]) { this.r.setRenderTarget(t); this.r.clear(); this.r.render(this.scene, c) } this.r.setRenderTarget(null)
    for (const [m, x] of mats) m.material = x; for (const [o, v] of vis.reverse()) o.visible = v
  }
}
