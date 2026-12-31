// Ciel, soleil et lumière ambiante pour quatre moments de la journée.
import { Color, DirectionalLight, EquirectangularReflectionMapping, FogExp2, HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PMREMGenerator, PlaneGeometry, RGBAFormat, RepeatWrapping, Scene, ShaderMaterial, Vector3, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { partage } from '../partage.ts'

export interface Etalonnage { sat: number; contraste: number; vignette: number; ombres: [number, number, number]; lumieres: [number, number, number] }

export interface Moment { nom: string; az: number; el: number; soleil: number; force: number; haut: number; bas: number; lueur: number; nuages: number; expo: number; env: number; brume: number; nuit: number; rayons: number; etal: Etalonnage }
export const MOMENTS: Moment[] = [
  { nom: 'Fin d’après-midi', az: 258, el: 27, soleil: 0xffdcae, force: 4.3, haut: 0x2f6fbd, bas: 0xbfd3e2, lueur: 0xffe2b8, nuages: .5, expo: .82, env: .95, brume: .00062, nuit: 0, rayons: .00032, etal: { sat: 1.06, contraste: 1.07, vignette: .32, ombres: [.95, .99, 1.07], lumieres: [1.03, 1, .955] } },
  { nom: 'Coucher de soleil', az: 274, el: 8, soleil: 0xff9a52, force: 3.6, haut: 0x35558f, bas: 0xf2b48a, lueur: 0xff9a4a, nuages: .58, expo: .92, env: .9, brume: .0009, nuit: .12, rayons: .0009, etal: { sat: 1.1, contraste: 1.06, vignette: .42, ombres: [.96, .95, 1.1], lumieres: [1.05, .99, .92] } },
  { nom: 'Nuit illuminée', az: 150, el: 38, soleil: 0x9db8ff, force: .35, haut: 0x060c1e, bas: 0x1f2a40, lueur: 0x4c5f86, nuages: .45, expo: 1.05, env: .5, brume: .0008, nuit: 1, rayons: .0006, etal: { sat: 1.04, contraste: 1.04, vignette: .55, ombres: [.86, .95, 1.2], lumieres: [1.03, 1, .95] } },
  { nom: 'Matin', az: 128, el: 33, soleil: 0xfff0d8, force: 4.2, haut: 0x3b7cc8, bas: 0xcbdbe8, lueur: 0xfff0d2, nuages: .42, expo: .82, env: .95, brume: .00085, nuit: 0, rayons: .0005, etal: { sat: 1.04, contraste: 1.05, vignette: .28, ombres: [.96, 1, 1.06], lumieres: [1.02, 1, .97] } }
]
/** Direction du soleil dans le repère de la cathédrale (axe à 25,46° au sud de l'est). */
export function versSoleil(az: number, el: number) { const a = az * Math.PI / 180, e = el * Math.PI / 180, E = Math.sin(a) * Math.cos(e), N = Math.cos(a) * Math.cos(e), ax = .9029, ay = -.4299; return new Vector3(E * ax + N * ay, Math.sin(e), E * ay - N * ax) }

const FRAG = `varying vec2 vUv; uniform vec3 uSol, uHaut, uBas, uLueur, uDisque; uniform float uNuages, uNuit;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float fb(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 7; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
void main() { float t = (vUv.x - .5) * 6.2831853, p = (vUv.y - .5) * 3.14159265; vec3 d = vec3(cos(p) * cos(t), sin(p), cos(p) * sin(t));
  float y = max(d.y, 0.), s = max(dot(d, uSol), 0.); vec3 c = mix(uBas, uHaut, pow(y, .58)); c += uLueur * (pow(s, 6.) * .28 + pow(s, 64.) * .5) * (1. - uNuit * .8);
  if (d.y > .01) { vec2 q = d.xz / (d.y + .16) * 1.5; vec2 w = vec2(fb(q * 1.1 + 3.), fb(q * 1.1 + 9.)); float v = fb(q + w * .9), k = smoothstep(1. - uNuages, 1.08 - uNuages * .55, v); float o = fb(q + w * .9 + uSol.xz * .16); float l = clamp(.62 + (v - o) * 2.6, .2, 1.25);
    vec3 cl = mix(uBas * .72, mix(vec3(1.), uLueur, .4) * (1. - uNuit * .92), l); c = mix(c, cl, k * smoothstep(.01, .2, d.y) * .92); if (uNuit > .5) c += vec3(1., .95, .85) * step(.9985, h(floor(vUv * vec2(1700., 850.)))) * (1. - k) * y * .9; }
  c += uDisque * smoothstep(.99965, .99985, dot(d, uSol)) * 14.; if (d.y < 0.) c = mix(uBas, uBas * .5, smoothstep(-.08, -.5, d.y)); gl_FragColor = vec4(c, 1.); }`

export class Ciel {
  soleil = new DirectionalLight(0xffffff, 3); dir = new Vector3(); moment = MOMENTS[0]; index = -1
  private rt = new WebGLRenderTarget(2048, 1024, { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }); private quad: Mesh<PlaneGeometry, ShaderMaterial>; private sc = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private env: WebGLRenderTarget | null = null
  private r: WebGLRenderer; private scene: Scene
  constructor(r: WebGLRenderer, scene: Scene) {
    this.r = r; this.scene = scene; const u = Object.fromEntries(['uHaut', 'uBas', 'uLueur', 'uDisque'].map(k => [k, { value: new Color() }]))
    this.quad = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthTest: false, uniforms: { ...u, uSol: { value: this.dir }, uNuages: { value: .5 }, uNuit: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG })); this.quad.frustumCulled = false; this.sc.add(this.quad)
    this.rt.texture.mapping = EquirectangularReflectionMapping; this.rt.texture.wrapS = RepeatWrapping
    const s = this.soleil; s.target.position.set(58, 22, 0); scene.add(s, s.target)
    // Fond : le même ciel HDR, dessiné derrière tout le reste
    const f = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthWrite: false, uniforms: { t: { value: this.rt.texture } }, vertexShader: 'varying vec3 vD; void main() { vD = transpose(mat3(viewMatrix)) * vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.); gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec3 vD; void main() { vec3 d = normalize(vD); gl_FragColor = vec4(texture2D(t, vec2(atan(d.z, d.x) * .1591549 + .5, asin(d.y) * .3183099 + .5)).rgb, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); f.frustumCulled = false; f.renderOrder = 4; f.name = 'fond'; scene.add(f)
  }
  choisir(i: number) {
    this.index = (i + MOMENTS.length) % MOMENTS.length; const m = this.moment = MOMENTS[this.index], u = this.quad.material.uniforms; this.dir.copy(versSoleil(m.az, m.el)); u.uHaut.value.set(m.haut); u.uBas.value.set(m.bas); u.uLueur.value.set(m.lueur); u.uDisque.value.set(m.soleil); u.uNuages.value = m.nuages; u.uNuit.value = m.nuit > .5 ? 1 : 0
    const rt = this.r.getRenderTarget(); this.r.setRenderTarget(this.rt); this.r.render(this.sc, this.cam); this.r.setRenderTarget(rt); this.env?.dispose(); const g = new PMREMGenerator(this.r); this.env = g.fromEquirectangular(this.rt.texture); g.dispose()
    this.scene.environment = this.env.texture; this.scene.environmentIntensity = m.env; this.scene.fog = new FogExp2(new Color(m.bas), m.brume * 1.25)
    this.soleil.color.set(m.soleil); this.soleil.intensity = m.force; this.soleil.position.copy(this.soleil.target.position).addScaledVector(this.dir, 200); partage.uSolD.value.copy(this.dir); partage.uSolCol.value.copy(this.soleil.color).multiplyScalar(m.force); this.r.toneMappingExposure = m.expo; partage.uNuit.value = m.nuit; return m
  }
}
