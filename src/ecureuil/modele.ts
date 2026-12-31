// L'écureuil roux : corps sculpté d'un seul tenant, squelette à plat, pelage en couches.
import { Bone, BufferAttribute, Color, Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, Skeleton, SkinnedMesh, SphereGeometry, Uint16BufferAttribute, Vector3 } from 'three'
import { boule, filet, membre, union, type Champ, type V3 } from '../kit.ts'
import { maille } from '../monde/ville.ts'
import { OMBRE } from '../ombres.ts'
import { partage } from '../partage.ts'

const NQ = 9, LQ = .026
/** Os : [origine, extrémité] au repos. L'avant est +z, le sol y = 0. */
const OS: [string, V3, V3][] = [
  ['bassin', [0, .074, -.058], [0, .086, -.008]], ['dos', [0, .086, -.008], [0, .078, .046]], ['cou', [0, .078, .046], [0, .108, .084]], ['tete', [0, .108, .084], [0, .118, .125]],
  ...[-1, 1].flatMap(s => { const n = s < 0 ? 'G' : 'D'; return [['bras' + n, [s * .023, .064, .05], [s * .027, .036, .036]], ['avb' + n, [s * .027, .036, .036], [s * .026, .009, .05]], ['main' + n, [s * .026, .009, .05], [s * .027, .004, .068]], ['cuisse' + n, [s * .024, .066, -.052], [s * .038, .044, -.02]], ['jambe' + n, [s * .038, .044, -.02], [s * .034, .014, -.056]], ['pied' + n, [s * .034, .014, -.056], [s * .036, .004, -.018]]] as [string, V3, V3][] }),
  ...Array.from({ length: NQ }, (_, k) => [`q${k}`, [0, .078, -.084 - k * LQ], [0, .078, -.084 - (k + 1) * LQ]] as [string, V3, V3])
]
const I = Object.fromEntries(OS.map((o, k) => [o[0], k]))
export const V = (p: V3) => new Vector3(...p)

function corps(): Champ {
  const P: Champ[] = [boule([0, .073, -.052], [.034, .036, .042]), boule([0, .082, -.008], [.029, .031, .045]), boule([0, .074, .038], [.026, .029, .032]), membre([0, .08, .05], [0, .106, .084], .021, .019), boule([0, .114, .096], [.0225, .0225, .026]), boule([0, .108, .116], [.013, .0115, .017]), boule([0, .104, .1], [.02, .014, .018])]
  for (const s of [-1, 1]) { P.push(membre([s * .02, .066, .046], [s * .027, .036, .036], .0135, .0085), membre([s * .027, .036, .036], [s * .026, .009, .05], .0082, .0058), membre([s * .026, .007, .05], [s * .027, .0055, .069], .0062, .0042), boule([s * .025, .06, -.044], [.0165, .027, .03]), membre([s * .031, .05, -.028], [s * .034, .015, -.054], .0125, .0065), membre([s * .034, .009, -.056], [s * .036, .0055, -.018], .0072, .005), membre([s * .013, .13, .088], [s * .018, .15, .083], .0062, .0032)) }
  for (let k = 0; k < NQ; k++) { const r = (t: number) => .0085 + .0125 * Math.sin(Math.min(1, t * 1.15) * Math.PI * .86); P.push(membre([0, .078, -.084 - k * LQ], [0, .078, -.084 - (k + 1) * LQ], r(k / NQ), r((k + 1) / NQ))) }
  return union(.012, ...P)
}
const mix = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export class Ecureuil {
  racine = new Group(); os: Bone[] = []; peau: SkinnedMesh; couches: SkinnedMesh[] = []; ombreMat = new MeshBasicMaterial()
  a = OS.map(o => V(o[1])); b = OS.map(o => V(o[2])); private rep = OS.map(o => V(o[2]).sub(V(o[1])).normalize()); private yeux: Mesh[] = []
  i = I
  constructor(n = 14) {
    const g = maille(filet(corps(), [-.056, -.004, -.345], [.056, .162, .145], .0044)), p = g.attributes.position, N = p.count, w = new Float32Array(N * 4), id = new Uint16Array(N * 4), len = new Float32Array(N), col = new Float32Array(N * 3), v = new Vector3(), t = new Vector3(), d0 = new Vector3(), c = new Color(), nr = g.attributes.normal
    const roux = new Color(.47, .165, .045), fonce = new Color(.27, .085, .03), creme = new Color(.88, .82, .72), clair = new Color(.66, .29, .09)
    for (let k = 0; k < N; k++) {
      v.fromBufferAttribute(p as BufferAttribute, k); const e = OS.map((o, j) => { const a = V(o[1]); d0.copy(V(o[2])).sub(a); const u = Math.max(0, Math.min(1, t.copy(v).sub(a).dot(d0) / d0.lengthSq())); let d = t.copy(a).addScaledVector(d0, u).distanceTo(v); const nom = o[0]; if (/bras|avb|main|cuisse|jambe|pied/.test(nom) && Math.sign(a.x) !== Math.sign(v.x)) d += .05; if (nom[0] === 'q' && v.z > -.09) d += .02; if (/avb|main|jambe|pied/.test(nom)) d *= .85; return [j, 1 / (d ** 4 + 1e-10)] }).sort((x, y) => y[1] - x[1]).slice(0, 4), s = e.reduce((x, y) => x + y[1], 0)
      e.forEach(([j, q], m) => { id[k * 4 + m] = j; w[k * 4 + m] = q / s })
      const q = mix(-.082, -.125, v.z), ny = nr.getY(k), ventre = (1 - q) * mix(.15, -.45, ny) * mix(.045, .02, Math.abs(v.x)) * (v.y > .018 ? 1 : 0), patte = v.y < .03 && v.z > -.08 ? 1 : 0, tete = mix(.082, .098, v.z), oreille = v.y > .133 ? 1 : 0
      len[k] = .0065 * (1 - tete * .62) * (1 - patte * .8) + q * (.026 * Math.sin(Math.PI * Math.min(1, .18 + (-.085 - v.z) / (NQ * LQ) * .74))) + oreille * mix(.138, .15, v.y) * .013; if (v.z > .118) len[k] = .0008
      c.copy(roux).lerp(clair, mix(.05, .0, Math.abs(ny - .1)) * .4).lerp(fonce, mix(.5, 1, ny) * .45 * (1 - tete * .5)).lerp(creme, ventre).lerp(fonce, patte * .35).lerp(clair, q * .25).lerp(fonce, oreille * .7); if (v.z > .1 && v.y < .106 && ny < .2) c.lerp(creme, .75); if (v.z > .128) c.setRGB(.12, .06, .05)
      if (Math.hypot(Math.abs(v.x) - .0195, v.y - .119, v.z - .1045) < .0085) c.lerp(creme, .45); col.set([c.r, c.g, c.b], k * 3)
    }
    g.setAttribute('skinIndex', new Uint16BufferAttribute(id, 4)); g.setAttribute('skinWeight', new Float32BufferAttribute(w, 4)); g.setAttribute('aLen', new Float32BufferAttribute(len, 1)); g.setAttribute('color', new Float32BufferAttribute(col, 3))
    this.os = OS.map(o => { const b = new Bone(); b.name = o[0]; b.position.set(...o[1]); this.racine.add(b); return b }); this.racine.updateMatrixWorld(true); const sk = new Skeleton(this.os)
    const mat = (t: number) => { const m = new MeshStandardMaterial({ vertexColors: true, roughness: .78 }); m.customProgramCacheKey = () => 'poil' + (t > 0); m.onBeforeCompile = s => { s.uniforms.uT = { value: t }; Object.assign(s.uniforms, partage)
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLen; uniform float uT; varying vec3 vR; varying vec3 vWp; varying vec3 vWn; varying float vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = position; vL = aLen; vec3 pn = objectNormal; pn = normalize(pn + vec3(0., 0., -.75) * uT); transformed += pn * aLen * uT;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vR, vWp, vWn; varying float vL; uniform float uT, uNuit; uniform highp sampler3D uCiel; uniform vec3 uSolD, uSolCol;' + OMBRE + ' float hz(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }')
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q = vR * mix(900., 520., smoothstep(.008, .02, vL)), c = floor(q); float h = hz(c), r = length(fract(q) - .5); ${t > 0 ? 'if (h * (1.15 - r * 1.1) < uT * .92) discard;' : ''}
        diffuseColor.rgb *= mix(.42, 1.28, uT) * (.8 + .4 * h);`)
        .replace('#include <aomap_fragment>', `vec3 u = clamp((vWp + vec3(0., .3, 0.) + vWn * .5 - vec3(-12., 0., -40.)) / vec3(156., 100., 104.), 0., 1.); float ci = texture(uCiel, u).r; reflectedLight.indirectDiffuse *= (.3 + .7 * ci) * (.35 + .65 * uT); reflectedLight.directDiffuse *= .5 + .5 * uT; float so = ombreSoleil(vWp + uSolD * .04); reflectedLight.directDiffuse *= so; reflectedLight.directSpecular *= so; vec3 vv = normalize(vWp - cameraPosition), nw = normalize(vWn); float contre = pow(max(0., dot(vv, uSolD)), 3.), bord = pow(1. - abs(dot(vv, nw)), 2.), oreille = smoothstep(.132, .142, vR.y) * step(vR.z, .1);
        // Oreilles translucides et poils traversés par la lumière
        reflectedLight.directDiffuse += so * uSolCol * (vec3(.42, .10, .045) * oreille * (.10 + .9 * max(0., -dot(nw, uSolD))) * (1. - uT * .5) + diffuseColor.rgb * vec3(1.2, .9, .6) * uT * bord * (.10 + 1.1 * contre)); reflectedLight.indirectDiffuse += diffuseColor.rgb * (.055 + vec3(1., .7, .42) * .5 * uNuit);`) }; return m }
    this.peau = new SkinnedMesh(g, mat(0)); this.peau.bind(sk, new Matrix4()); this.racine.add(this.peau); for (let k = 1; k <= n; k++) { const s = new SkinnedMesh(g, mat(k / n)); s.bind(sk, new Matrix4()); this.couches.push(s); this.racine.add(s) }
    for (const s of [this.peau, ...this.couches]) { s.frustumCulled = false }
    const oeil = new MeshPhysicalMaterial({ color: 0x080504, roughness: .06, clearcoat: 1 }), blanc = new MeshBasicMaterial({ color: 0xffffff }); for (const s of [-1, 1]) { const o = new Mesh(new SphereGeometry(.0052, 14, 10), oeil); o.position.set(s * .0186, .1185, .1045).sub(V(OS[I.tete][1])); const e = new Mesh(new SphereGeometry(.0011, 6, 5), blanc); e.position.set(s * .0043, .0028, .0016); o.add(e); this.os[I.tete].add(o); this.yeux.push(o) }
    // Moustaches
    const mo = new MeshBasicMaterial({ color: 0x1a120c }); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const m = new Mesh(new SphereGeometry(1, 4, 3), mo); m.scale.set(.016, .00022, .00022); m.position.set(s * .021, .105 + k * .0022, .119 - k * .002).sub(V(OS[I.tete][1])); m.rotation.set(0, s * .45, s * (k - 1.2) * .16); this.os[I.tete].add(m) }
  }
  private q = new Quaternion(); private d = new Vector3(); private tw = new Quaternion()
  /** Applique les positions d'articulations calculées par l'animation. `roulis` : rotation propre d'un os. */
  poser(roulis?: Map<number, Quaternion>) { this.os.forEach((o, k) => { this.d.copy(this.b[k]).sub(this.a[k]).normalize(); this.q.setFromUnitVectors(this.rep[k], this.d); const r = roulis?.get(k); if (r) this.q.premultiply(r); o.position.copy(this.a[k]); o.quaternion.copy(this.q) }); void this.tw }
  cligner(f: number) { for (const y of this.yeux) y.scale.y = f }
}
export { OS, NQ, LQ }
