// Finition de l'image : occlusion de contact, rayons de lumière, halo, flou de mouvement, étalonnage, reflet de la Seine.
import { DepthTexture, HalfFloatType, LinearFilter, Matrix4, Mesh, NearestFilter, OrthographicCamera, PerspectiveCamera, Plane, PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, Vector4, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { partage } from './partage.ts'
import type { Ciel } from './monde/ciel.ts'

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'
const PROF = `uniform highp sampler2D tProf; uniform mat4 uInv; uniform vec3 uCam; varying vec2 vUv;
vec3 monde(vec2 u, float z) { vec4 p = uInv * vec4(vec3(u, z) * 2. - 1., 1.); return p.xyz / p.w; }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`
const CONTACT = `${PROF} uniform highp sampler2D uSolP; uniform mat4 uSolM, uVP; uniform vec3 uSolD; uniform vec2 uPx; uniform float uAO, uPas, uBrume;
float libre(vec3 p) { vec3 u = (uSolM * vec4(p, 1.)).xyz * .5 + .5; return any(greaterThan(abs(u - .5), vec3(.5))) ? 1. : step(u.z - .0006, texture2D(uSolP, u.xy).r); }
void main() {
  float z = texture2D(tProf, vUv).r; vec3 P = monde(vUv, z), v = P - uCam; float d = length(v), g = ign(gl_FragCoord.xy); v /= d; float ao = 1.;
  if (uAO > .5 && z < 1. && d < 70.) {
    vec3 a = monde(vUv + vec2(uPx.x, 0.), texture2D(tProf, vUv + vec2(uPx.x, 0.)).r) - P, a2 = P - monde(vUv - vec2(uPx.x, 0.), texture2D(tProf, vUv - vec2(uPx.x, 0.)).r), b = monde(vUv + vec2(0., uPx.y), texture2D(tProf, vUv + vec2(0., uPx.y)).r) - P, b2 = P - monde(vUv - vec2(0., uPx.y), texture2D(tProf, vUv - vec2(0., uPx.y)).r);
    if (dot(a2, a2) < dot(a, a)) a = a2; if (dot(b2, b2) < dot(b, b)) b = b2; vec3 n = normalize(cross(a, b)); float R = clamp(d * .09, .035, 1.1), o = 0.;
    for (int i = 0; i < 9; i++) { float f = (float(i) + .5) / 9., t = g * 6.2831853 + float(i) * 2.399963, h = sqrt(1. - f * .92); vec3 s = vec3(cos(t) * h, sin(t) * h, sqrt(f * .92)); vec3 tx = normalize(abs(n.y) < .9 ? cross(n, vec3(0., 1., 0.)) : cross(n, vec3(1., 0., 0.))), ty = cross(n, tx); vec3 q = P + n * R * .04 + (tx * s.x + ty * s.y + n * s.z) * R * (.15 + .85 * fract(f * 5.3 + g)); vec4 c = uVP * vec4(q, 1.); vec2 u = c.xy / c.w * .5 + .5; float e = length(monde(u, texture2D(tProf, u).r) - uCam), w = length(q - uCam); o += step(e, w - R * .02) * smoothstep(R * 2.2, R * .6, w - e); }
    ao = mix(1. - o / 9., 1., smoothstep(40., 70., d)); }
  float L = min(d, 170.), s = 0.; int N = int(uPas); for (int i = 0; i < N; i++) { float t = (float(i) + g) / uPas; t *= t; vec3 p = uCam + v * L * t; s += libre(p) * exp(-max(0., p.y) * .012) * 2. * sqrt(t); } s /= uPas;
  float c = dot(v, uSolD), k = .62, ph = (1. - k * k) / pow(1. + k * k - 2. * k * c, 1.5); gl_FragColor = vec4(ao, s * ph * (1. - exp(-L * uBrume)), min(d, 1000.), 1.);
}`
const LISSE = `uniform sampler2D t; uniform vec2 uPx; varying vec2 vUv; void main() { vec4 c = texture2D(t, vUv); vec2 s = c.xy; float w = 1.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { if (x == 0 && y == 0) continue; vec4 e = texture2D(t, vUv + vec2(x, y) * uPx * 1.35); float k = exp(-abs(e.z - c.z) / (c.z * .03 + .01)); s += e.xy * k; w += k; } gl_FragColor = vec4(s / w, c.z, 1.); }`
const EXTRAIT = `uniform sampler2D t; uniform vec2 uPx; uniform float uExpo; varying vec2 vUv; void main() { vec3 s = vec3(0.); float w = 0.; for (int k = 0; k < 4; k++) { vec3 c = min(texture2D(t, vUv + (vec2(k & 1, k >> 1) * 2. - 1.) * uPx).rgb, vec3(30.)) * uExpo; float l = max(c.r, max(c.g, c.b)), p = 1. / (1. + l); s += c * max(0., l - .95) / max(l, .001) * p; w += p; } gl_FragColor = vec4(s / w, 1.); }`
const BAS = `uniform sampler2D t; uniform vec2 uPx; varying vec2 vUv; void main() { vec3 s = texture2D(t, vUv).rgb * 4.; for (int k = 0; k < 4; k++) s += texture2D(t, vUv + (vec2(k & 1, k >> 1) * 2. - 1.) * uPx).rgb; gl_FragColor = vec4(s / 8., 1.); }`
const HAUT = `uniform sampler2D t, t2; uniform vec2 uPx; varying vec2 vUv; void main() { vec3 s = vec3(0.); for (int k = 0; k < 4; k++) s += texture2D(t, vUv + (vec2(k & 1, k >> 1) * 2. - 1.) * uPx).rgb; gl_FragColor = vec4(s * .25 * .85 + texture2D(t2, vUv).rgb, 1.); }`
const FINAL = `${PROF} uniform sampler2D t, tC, tH; uniform mat4 uAvant; uniform vec3 uSolCol, uEc, uTeinteO, uTeinteH; uniform vec4 uEtal; uniform vec2 uTaille; uniform float uExpo, uFlou, uSujet, uAO, uTemps, uSec, uRay;
vec3 aces(vec3 c) { c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * (c / .6); vec3 a = c * (c + .0245786) - .000090537, b = c * (.983729 * c + .4329510) + .238081; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * (a / b), 0., 1.); }
void main() {
  vec3 col = texture2D(t, vUv).rgb; float z = texture2D(tProf, vUv).r; vec3 P = monde(vUv, z);
  if (uFlou > 0. && (uSujet < .5 || distance(P, uEc) > uRay)) { vec4 q = uAvant * vec4(P, 1.); vec2 v = (vUv - (q.xy / q.w * .5 + .5)) * uFlou; float l = length(v); v *= min(1., .016 / max(l, 1e-5)); if (length(v * uTaille) > 1.) { float w = 1., g = ign(gl_FragCoord.xy) - .5; for (int i = 0; i < 8; i++) { vec2 u = vUv + v * ((float(i) + .5 + g) / 8. - .5); if (uSujet > .5 && distance(monde(u, texture2D(tProf, u).r), uEc) < uRay) continue; col += min(texture2D(t, u).rgb, vec3(12.)); w += 1.; } col /= w; } }
  vec4 c = texture2D(tC, vUv); if (uAO > .5 && z < 1.) col *= mix(vec3(.30, .27, .25), vec3(1.), c.x); col += uSolCol * c.y; col *= uExpo; col += texture2D(tH, vUv).rgb * .20;
  // Étalonnage : contraste autour du gris moyen, teintes séparées ombres et lumières, saturation
  col = aces(col); float y = dot(col, vec3(.2126, .7152, .0722)); col = mix(vec3(y), col, uEtal.x); col = pow(max(col, 0.), vec3(uEtal.y)); float s = smoothstep(0., .55, y); col *= mix(uTeinteO, uTeinteH, s); col += (uTeinteO - 1.) * .02 * (1. - s);
  vec2 e = vUv - .5; col *= 1. - dot(e, e) * uEtal.z; col = mix(col, vec3(dot(col, vec3(.333))) * vec3(.9, .95, 1.1), 0.);
  col = mix(col * 12.92, 1.055 * pow(max(col, 0.), vec3(1. / 2.4)) - .055, step(.0031308, col)); col += (ign(gl_FragCoord.xy + fract(uTemps) * 61.) - .5) * uEtal.w; gl_FragColor = vec4(col, 1.);
}`
type U = Record<string, { value: unknown }>
export interface Regle { ao: boolean; pas: number; flou: boolean; reflet: boolean }
export class Effets {
  regle: Regle = { ao: true, pas: 14, flou: true, reflet: true }; prets = 0
  private im: WebGLRenderTarget; private c1: WebGLRenderTarget; private c2: WebGLRenderTarget; private h: WebGLRenderTarget[] = []; private m: WebGLRenderTarget[] = []; private ref = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 0 })
  private sc = new Scene(); private cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: Mesh; private M: Record<string, ShaderMaterial>; private inv = new Matrix4(); private vp = new Matrix4(); private avant = new Matrix4(); private taille = new Vector2(); private premier = true
  private vue = new PerspectiveCamera(); private q: WebGLQuery | null = null; private enCours = false; eau = false
  private r: WebGLRenderer; private scene: Scene; private ciel: Ciel; private seine: Mesh
  constructor(r: WebGLRenderer, scene: Scene, ciel: Ciel, seine: Mesh) {
    this.r = r; this.scene = scene; this.ciel = ciel; this.seine = seine; const O = { type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false } as const, d = new DepthTexture(4, 4, UnsignedIntType); d.minFilter = d.magFilter = NearestFilter
    this.im = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4, depthTexture: d }); this.c1 = new WebGLRenderTarget(4, 4, O); this.c2 = new WebGLRenderTarget(4, 4, O); for (let k = 0; k < 4; k++) { this.h.push(new WebGLRenderTarget(4, 4, O)); if (k < 3) this.m.push(new WebGLRenderTarget(4, 4, O)) }
    const p = () => ({ tProf: { value: d }, uInv: { value: this.inv }, uCam: { value: new Vector3() } }), S = (fragmentShader: string, uniforms: U) => new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false })
    this.M = {
      contact: S(CONTACT, { ...p(), uSolP: partage.uSolP, uSolM: partage.uSolM, uSolD: partage.uSolD, uVP: { value: this.vp }, uPx: { value: new Vector2() }, uAO: { value: 1 }, uPas: { value: 14 }, uBrume: { value: .004 } }), lisse: S(LISSE, { t: { value: null }, uPx: { value: new Vector2() } }),
      extrait: S(EXTRAIT, { t: { value: null }, uPx: { value: new Vector2() }, uExpo: { value: 1 } }), bas: S(BAS, { t: { value: null }, uPx: { value: new Vector2() } }), haut: S(HAUT, { t: { value: null }, t2: { value: null }, uPx: { value: new Vector2() } }),
      final: S(FINAL, { ...p(), t: { value: this.im.texture }, tC: { value: this.c2.texture }, tH: { value: this.m[0].texture }, uAvant: { value: this.avant }, uSolCol: partage.uSolCol, uEc: partage.uEc, uRay: partage.uRay, uTeinteO: { value: new Vector3(1, 1, 1) }, uTeinteH: { value: new Vector3(1, 1, 1) }, uEtal: { value: new Vector4(1, 1, .3, .01) }, uTaille: { value: this.taille }, uExpo: { value: 1 }, uFlou: { value: 0 }, uSujet: { value: 1 }, uAO: { value: 1 }, uTemps: partage.uTemps, uSec: { value: 0 } })
    }
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.M.final); this.quad.frustumCulled = false; this.sc.add(this.quad)
    // La Seine n'est reflétée que lorsqu'elle est réellement visible : la carte graphique compte ses pixels.
    const gl = r.getContext() as WebGL2RenderingContext; this.q = gl.createQuery(); seine.renderOrder = 5; let lance = false
    seine.onBeforeRender = () => { if (this.enCours && gl.getQueryParameter(this.q!, gl.QUERY_RESULT_AVAILABLE)) { this.eau = !!gl.getQueryParameter(this.q!, gl.QUERY_RESULT); this.enCours = false; this.prets = 0 } if (!this.enCours) { gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, this.q!); lance = true } }
    seine.onAfterRender = () => { if (lance) { gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE); lance = false; this.enCours = true } }
  }
  get cible() { return this.im }
  dimension() { const s = this.r.getDrawingBufferSize(this.taille), w = s.x, h = s.y; this.im.setSize(w, h); const d = (k: number): [number, number] => [Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k))]; this.c1.setSize(...d(2)); this.c2.setSize(...d(2)); this.h.forEach((t, k) => t.setSize(...d(4 << k))); this.m.forEach((t, k) => t.setSize(...d(4 << k))); this.ref.setSize(...d(2.4)); this.premier = true }
  private passe(m: ShaderMaterial, vers: WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(vers); this.r.render(this.sc, this.cam) }
  /** Rendu miroir du décor sous la surface de l'eau, avec un plan de coupe oblique. */
  private miroir(cam: PerspectiveCamera, y: number, cacher: { visible: boolean }[]) {
    partage.uRefOn.value = 0; if (!this.regle.reflet || !this.eau || cam.position.y < y + .2) return; const v = this.vue, d = cam.getWorldDirection(new Vector3()), up = new Vector3(0, 1, 0).applyQuaternion(cam.quaternion)
    v.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z); v.up.set(-up.x, up.y, -up.z).negate(); v.up.set(up.x, -up.y, up.z).negate(); v.lookAt(v.position.clone().add(new Vector3(d.x, -d.y, d.z))); v.near = cam.near; v.far = cam.far; v.projectionMatrix.copy(cam.projectionMatrix); v.updateMatrixWorld(); v.matrixWorldInverse.copy(v.matrixWorld).invert()
    partage.uRefM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse)
    const pl = new Plane().setFromNormalAndCoplanarPoint(new Vector3(0, 1, 0), new Vector3(0, y, 0)).applyMatrix4(v.matrixWorldInverse), c = new Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = v.projectionMatrix.elements, q = new Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert()
    const vis: [{ visible: boolean }, boolean][] = []; for (const o of [this.seine, ...cacher]) { vis.push([o, o.visible]); o.visible = false }
    const fin = partage.uFin.value; partage.uFin.value = 0; this.r.setRenderTarget(this.ref); this.r.clear(); this.r.render(this.scene, v); partage.uFin.value = fin; for (const [o, b] of vis.reverse()) o.visible = b; partage.uRef.value = this.ref.texture; partage.uRefOn.value = 1
  }
  rendre(cam: PerspectiveCamera, dt: number, sujet: boolean, y: number, cacher: { visible: boolean }[]) {
    const r = this.r, m = this.ciel.moment, M = this.M, tm = r.toneMapping, ex = r.toneMappingExposure; this.miroir(cam, y, cacher); cam.updateMatrixWorld(); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.inv.copy(this.vp).invert()
    r.setRenderTarget(this.im); r.clear(); r.render(this.scene, cam); const w = this.im.width, h = this.im.height
    const c = M.contact.uniforms; c.uCam.value.copy(cam.position); c.uPx.value.set(1 / w, 1 / h); c.uAO.value = this.regle.ao ? 1 : 0; c.uPas.value = this.regle.pas; c.uBrume.value = m.rayons; this.passe(M.contact, this.c1); M.lisse.uniforms.t.value = this.c1.texture; M.lisse.uniforms.uPx.value.set(2 / w, 2 / h); this.passe(M.lisse, this.c2)
    const px = (t: ShaderMaterial, s: WebGLRenderTarget, k = 1) => { t.uniforms.t.value = s.texture; t.uniforms.uPx.value.set(k / s.width, k / s.height) }; px(M.extrait, this.im); M.extrait.uniforms.uExpo.value = m.expo; this.passe(M.extrait, this.h[0]); for (let k = 1; k < 4; k++) { px(M.bas, this.h[k - 1]); this.passe(M.bas, this.h[k]) } for (let k = 2; k >= 0; k--) { px(M.haut, k === 2 ? this.h[3] : this.m[k + 1], .75); M.haut.uniforms.t2.value = this.h[k].texture; this.passe(M.haut, this.m[k]) }
    const f = M.final.uniforms; f.uCam.value.copy(cam.position); f.uExpo.value = m.expo; f.uAO.value = c.uAO.value; f.uSujet.value = sujet ? 1 : 0; f.uFlou.value = this.regle.flou && !this.premier ? Math.min(1, .32 / 60 / Math.max(.004, dt)) : 0; if (this.premier) this.avant.copy(this.vp); const e = m.etal; f.uTeinteO.value.set(...e.ombres); f.uTeinteH.value.set(...e.lumieres); f.uEtal.value.set(e.sat, e.contraste, e.vignette, .012)
    this.passe(M.final, null); this.avant.copy(this.vp); this.premier = false; void tm; void ex
  }
  coupe() { this.premier = true }
}
