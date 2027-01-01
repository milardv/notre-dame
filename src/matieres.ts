// Matières : une seule projection en coordonnées du monde, l'occlusion du ciel cuite, et l'ombre portée de l'écureuil.
import { ClampToEdgeWrapping, Color, Data3DTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RedFormat, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader, type MeshStandardMaterialParameters } from 'three'
import type { Matiere } from './kit.ts'
import { OMBRE } from './ombres.ts'
import { partage } from './partage.ts'
import { ressource } from './ressources.ts'

export { partage }
const L = new TextureLoader()
export const texture = (n: string, srgb = true, aniso = 8) => L.loadAsync(ressource(`tex/${n}.webp`)).then(t => { t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = aniso; t.minFilter = LinearMipmapLinearFilter; if (srgb) t.colorSpace = SRGBColorSpace; return t })

interface Opt { nom: string; tex?: Texture; nor?: Texture; pas?: number; force?: number; code?: string; apres?: string; plat?: boolean }
/** Ajoute à un matériau standard la projection monde, le relief, l'occlusion et l'éclairage de nuit. */
function habille(m: MeshStandardMaterial, o: Opt) {
  m.customProgramCacheKey = () => o.nom
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, partage, { uT: { value: o.tex ?? null }, uN: { value: o.nor ?? null } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wq = vec4(transformed, 1.); vec3 wn = objectNormal;
      #ifdef USE_INSTANCING
        wq = instanceMatrix * wq; mat3 iMt = mat3(instanceMatrix); wn = iMt * (wn / vec3(dot(iMt[0], iMt[0]), dot(iMt[1], iMt[1]), dot(iMt[2], iMt[2])));
      #endif
      vWp = (modelMatrix * wq).xyz; vWn = mat3(modelMatrix) * wn;`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; varying vec3 vWn; uniform sampler2D uT, uN, uOmbre; uniform highp sampler3D uCiel; uniform float uNuit, uTemps, uOmbreOn; uniform mat4 uOmbreM; uniform vec3 uEc;
      ${OMBRE}
      float hachoir(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float grain(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a = vec4(0., 1., 57., 58.) + dot(i, vec3(1., 57., 113.)); vec4 b = fract(sin(a) * 43758.5453), c = fract(sin(a + 113.) * 43758.5453); vec4 e = mix(b, c, f.z); vec2 h = mix(e.xz, e.yw, f.x); return mix(h.x, h.y, f.y); }
      vec3 gN, gT, gB, gTn = vec3(0., 0., 1.); vec2 gUv; float gCiel, gLoin, gR = 0.; vec2 gDx, gDy;`)
      .replace('#include <map_fragment>', `
      gN = normalize(vWn) * (gl_FrontFacing ? 1. : -1.); gLoin = length(vWp - cameraPosition); float hl = length(gN.xz);
      vec3 dX = dFdx(vWp), dY = dFdy(vWp);
      if (hl < .35) { gT = vec3(1., 0., 0.); gB = vec3(0., 0., 1.); gUv = vWp.xz; gDx = dX.xz; gDy = dY.xz; }
      else { float a = floor(atan(gN.z, gN.x) / .7853982 + .5) * .7853982; vec2 t = vec2(sin(a), -cos(a)); gT = vec3(t.x, 0., t.y); gB = vec3(0., 1., 0.); float k = 1. / max(hl, .5); gUv = vec2(dot(vWp.xz, t), vWp.y * k); gDx = vec2(dot(dX.xz, t), dX.y * k); gDy = vec2(dot(dY.xz, t), dY.y * k); }
      { vec3 q = (vWp + gN * .75 - vec3(-12., 0., -40.)) / vec3(156., 100., 104.); vec3 e = step(vec3(0.), q) * step(q, vec3(1.)); float dedans = e.x * e.y * e.z; float c = texture(uCiel, clamp(q, 0., 1.)).r; gCiel = mix(1., c, dedans); }
      ${o.tex ? `{ float p = ${(1 / (o.pas ?? 3.2)).toFixed(5)}; vec4 t = textureGrad(uT, gUv * p, gDx * p, gDy * p); vec3 n = textureGrad(uN, gUv * p, gDx * p, gDy * p).xyz;
        ${o.code ?? 'diffuseColor.rgb *= t.rgb;'}
        gTn = vec3((n.xy * 2. - 1.) * ${(o.force ?? 1).toFixed(2)}, 1.); gR = n.z; }` : ''}
      diffuseColor.rgb *= mix(vec3(.62, .57, .52), vec3(1.), smoothstep(.0, .5, gCiel));`)
      .replace('#include <roughnessmap_fragment>', o.tex && !o.plat ? 'float roughnessFactor = roughness * gR;' : 'float roughnessFactor = roughness;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      ${o.tex ? 'normal = normalize((viewMatrix * vec4(normalize(gN + gT * gTn.x + gB * gTn.y), 0.)).xyz);' : ''}`)
      .replace('#include <aomap_fragment>', `
      float occ = .2 + .8 * pow(gCiel, .85); reflectedLight.indirectDiffuse *= occ; { vec3 i = reflectedLight.indirectDiffuse; reflectedLight.indirectDiffuse = mix(i, dot(i, vec3(.25, .6, .15)) * normalize(diffuseColor.rgb + .02) * 1.72 * vec3(1.03, 1., .95), .5 * (1. - uNuit)); } reflectedLight.indirectSpecular *= occ * occ;
      { float so = ombreSoleil(vWp + gN * .06); reflectedLight.directDiffuse *= so; reflectedLight.directSpecular *= so; }
      if (uOmbreOn > 0.) { vec4 q = uOmbreM * vec4(vWp + gN * .01, 1.); vec3 u = q.xyz * .5 + .5; if (u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1. && u.z < 1.) { float s = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += step(texture2D(uOmbre, u.xy + vec2(i, j) / 300.).r + .004, u.z); s /= 9.; reflectedLight.directDiffuse *= 1. - s * uOmbreOn; reflectedLight.directSpecular *= 1. - s * uOmbreOn; } }
      { vec3 r = vWp - uEc; float d = length(r); reflectedLight.indirectDiffuse *= mix(1., .45, uOmbreOn * smoothstep(.2, .04, d) ); }
      ${o.apres ?? ''}`)
  }
  return m
}
const PIERRE = `
  float bloc = dot(t.rgb, vec3(.333)); vec3 col = mix(t.rgb, vec3(.60, .535, .43) * (bloc / .56), .42);
  float gros = texture2D(uT, gUv * .017 + .31).g + texture2D(uT, gUv.yx * .043 + .7).g; col *= .74 + .235 * gros;
  // Coulures sombres sous les saillies, pierre lavée par la pluie sur le dessus
  float coul = texture2D(uN, vec2(gUv.x * .11, gUv.y * .006)).z; float abri = smoothstep(.62, .15, gCiel);
  col *= mix(1., .70, abri * smoothstep(.72, .9, coul)); col = mix(col, col * vec3(.72, .73, .72), .55 * smoothstep(.55, .95, gN.y) * smoothstep(.35, .7, gros * .5));
  if (uFin > .5 && gLoin < 7.) { float f = smoothstep(7., 1.5, gLoin); vec4 g = texture2D(uT, gUv * 2.7 + .13); vec3 h = texture2D(uN, gUv * 2.7 + .13).xyz; col *= mix(1., .55 + dot(g.rgb, vec3(.333)) * .82, f * .7); n.xy += (h.xy - .5) * .7 * f; }
  diffuseColor.rgb *= col * 1.22;`
const NUIT = `if (uNuit > 0.) { float h = vWp.y; float pro = .25 + .75 * max(0., .55 - gN.y * .6); vec3 lum = vec3(1., .66, .34) * (.34 + .55 * exp(-h * .035)) + vec3(1., .74, .46) * .30 * smoothstep(36., 46., h) * smoothstep(75., 60., h); reflectedLight.indirectDiffuse += diffuseColor.rgb * lum * pro * uNuit * (.25 + .75 * gCiel); }`

export async function matieres(ciel: ArrayBuffer) {
  const t = new Data3DTexture(new Uint8Array(ciel), 156, 100, 104); t.format = RedFormat; t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = t.wrapR = ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; partage.uCiel.value = t
  const [p, pn, l, ln, s, sn, f, fn, plan, fe] = await Promise.all([texture('pierre'), texture('pierre-n', false), texture('plomb'), texture('plomb-n', false), texture('sol'), texture('sol-n', false), texture('facade'), texture('facade-n', false), texture('plan', true, 16), texture('feuilles')])
  plan.wrapS = plan.wrapT = ClampToEdgeWrapping
  const S = (q: MeshStandardMaterialParameters, o: Opt) => habille(new MeshStandardMaterial(q), o)
  const M: Record<Matiere, MeshStandardMaterial> = {
    pierre: S({ roughness: 1 }, { nom: 'pierre', tex: p, nor: pn, pas: 3.2, force: 1.15, code: PIERRE, apres: NUIT }),
    // Grain procédural en volume : ni joints ni étirement sur les corps sculptés
    sculpture: S({ roughness: 1 }, { nom: 'sculpture', tex: p, nor: pn, pas: 3.2, force: 1, code: `float g1 = grain(vWp * 5.), g2 = grain(vWp * 23.), g3 = gLoin < 6. ? grain(vWp * 170.) : .5, pr = smoothstep(9., 1.5, gLoin); vec3 col = vec3(.57, .505, .40) * (.70 + .28 * g1 + .20 * g2 + .16 * (g3 - .5) * pr); col = mix(col, col * vec3(.66, .66, .64), smoothstep(.5, .8, g1 * .6 + g2 * .4) * smoothstep(-.1, .7, gN.y) * .7); col = mix(col, col * .62, smoothstep(.45, .1, gCiel) * .6);
      float ht = (g2 * .010 + g3 * .0016) * pr; vec3 r1 = cross(dY, gN), r2 = cross(gN, dX); float dt = dot(dX, r1); vec3 gr = (dFdx(ht) * r1 + dFdy(ht) * r2) * sign(dt) / max(abs(dt), 1e-9); gr *= min(1., .6 / max(length(gr), 1e-5)); n.xy = vec2(dot(-gr, gT), dot(-gr, gB)) * .5 + .5; n.z = .95; diffuseColor.rgb *= col * 1.2;`, apres: NUIT }),
    plomb: S({ color: 0xd3d8de, roughness: 1, metalness: .12, side: DoubleSide }, { nom: 'plomb', tex: l, nor: ln, pas: 2.6, force: 1, code: 'diffuseColor.rgb *= mix(t.rgb, vec3(dot(t.rgb, vec3(.333))) * vec3(1., 1., 1.01), .85) * 1.6;', apres: NUIT.replace('lum * pro', 'lum * pro * .5') }),
    ardoise: S({ color: 0x59616c, roughness: 1 }, { nom: 'ardoise', tex: s, nor: sn, pas: 1.3, force: 1.6, code: 'diffuseColor.rgb *= t.rgb * 1.1;' }),
    bronze: S({ color: 0x4f4134, roughness: .55, metalness: .55 }, { nom: 'bronze', tex: p, nor: pn, pas: 3.2, force: .3, code: 'diffuseColor.rgb *= .8 + .4 * texture2D(uN, gUv * 1.3).z; n.xy = texture2D(uN, gUv * 1.3).xy; n.z = .9;', apres: NUIT.replace('lum * pro', 'lum * pro * .6') }),
    fer: S({ color: 0x1b1b1d, roughness: .6, metalness: .5 }, { nom: 'fer' }),
    bois: S({ color: 0x6b4630, roughness: .8 }, { nom: 'bois', tex: l, nor: ln, pas: 1.1, force: .8, code: 'diffuseColor.rgb *= t.rgb * 1.5; n.z = .8;' }),
    or: S({ color: 0xffc54a, roughness: .22, metalness: 1 }, { nom: 'or' }),
    verre: S({ color: 0x20262e, roughness: .18, metalness: .1, side: DoubleSide }, { nom: 'verre', tex: p, nor: pn, pas: 3.2, force: .06, plat: true, code: `
      vec2 q = gUv / vec2(.17, .21); vec2 c = floor(q), w = fract(q); float pl = min(min(w.x, 1. - w.x) * .17, min(w.y, 1. - w.y) * .21); float bar = min(abs(fract(gUv.y / .84) - .5), 1.) * .84; float plomb = smoothstep(.004, .010, pl);
      float a = hachoir(c), b = hachoir(c + 7.3); vec3 vit = mix(mix(vec3(.05, .10, .30), vec3(.30, .035, .05), step(.55, a)), mix(vec3(.05, .2, .13), vec3(.42, .27, .06), step(.5, b)), step(.78, a)); diffuseColor.rgb = mix(vec3(.02), mix(vec3(.035, .045, .06), vit, .45), plomb) * (.6 + .8 * b); gVit = vit * plomb * (.4 + .9 * b);`,
      apres: 'reflectedLight.indirectDiffuse += gVit * uNuit * 1.7;' })
  }
  const v = M.verre, avant = v.onBeforeCompile; v.onBeforeCompile = (sh, r) => { avant.call(v, sh, r); sh.fragmentShader = sh.fragmentShader.replace('vec3 gN, gT', 'vec3 gVit = vec3(0.); vec3 gN, gT') }
  const sol = S({ roughness: 1 }, { nom: 'sol', tex: s, nor: sn, pas: 4, force: .8, apres: 'reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .7, .4) * uNuit * .22;', code: `
      vec2 u = (vWp.xz + vec2(160., 220.)) / 440.; vec2 k = step(vec2(0.), u) * step(u, vec2(1.)); vec3 pl = texture2D(uPlan, u).rgb; pl = mix(vec3(.27, .262, .24), pl, k.x * k.y); float vert = smoothstep(.02, .10, pl.g - max(pl.r, pl.b)); float gris = smoothstep(.30, .22, pl.r) * (1. - vert);
      float g = texture2D(uN, gUv * .9).z; vec3 dal = pl * (.45 + t.rgb * .85); vec3 her = pl * (.55 + .9 * g) * (.7 + .6 * texture2D(uT, gUv * .05).g); diffuseColor.rgb *= mix(mix(dal, pl * (.6 + .6 * g), gris), her, vert); n.xy = mix(n.xy, vec2(.5), max(gris, vert) * .8);` })
  const so = sol.onBeforeCompile; sol.onBeforeCompile = (sh, r) => { so.call(sol, sh, r); sh.uniforms.uPlan = { value: plan }; sh.fragmentShader = sh.fragmentShader.replace('vec3 gN, gT', 'uniform sampler2D uPlan; vec3 gN, gT') }
  const ville = S({ roughness: 1 }, { nom: 'ville', tex: f, nor: fn, pas: 1, force: .8, apres: 'reflectedLight.indirectDiffuse += gFen * uNuit; reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .66, .36) * uNuit * .16;', code: `
      vec2 e = vec2(1. / 5.2, 1. / 3.2); if (hl < .35) { t.rgb = vec3(.34, .36, .39) * (.8 + .4 * hachoir(floor(vWp.xz / 14.))); n = vec3(.5, .5, .7); } else { t = textureGrad(uT, gUv * e, gDx * e, gDy * e); n = textureGrad(uN, gUv * e, gDx * e, gDy * e).xyz;
      vec2 c = floor(vec2(gUv.x / 2.6, gUv.y / 3.2)); float a = hachoir(c); gFen = step(.62, a) * smoothstep(.5, .2, n.z) * vec3(1., .68, .32) * (.4 + .8 * hachoir(c + 3.)); t.rgb *= .84 + .24 * hachoir(floor(vWp.xz / 21.)); if (vWp.y < 3.6) t.rgb *= .8; } diffuseColor.rgb *= t.rgb;` })
  const vo = ville.onBeforeCompile; ville.onBeforeCompile = (sh, r) => { vo.call(ville, sh, r); sh.fragmentShader = sh.fragmentShader.replace('vec3 gN, gT', 'vec3 gFen = vec3(0.); vec3 gN, gT') }
  const zinc = S({ color: 0xc4c4c0, roughness: .8, metalness: .05 }, { nom: 'zinc', tex: l, nor: ln, pas: 2.6, force: .7, code: 'diffuseColor.rgb *= vec3(dot(t.rgb, vec3(.333))) * vec3(.98, 1., 1.03) * 1.35;' })
  const feuille = new MeshStandardMaterial({ map: fe, alphaTest: .45, side: DoubleSide, roughness: .8, color: new Color(.50, .49, .42) })
  feuille.onBeforeCompile = sh => { Object.assign(sh.uniforms, partage); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTemps; varying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWp = (modelMatrix * wq).xyz;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph = instanceMatrix[3].x + position.y * .7; transformed.x += sin(uTemps * 1.3 + ph) * .05; transformed.z += cos(uTemps * 1.7 + ph * 1.3) * .05;\n#endif').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>'); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <common>', `#include <common>
    varying vec3 vWp; uniform vec3 uSolD, uSolCol; uniform float uNuit; ${OMBRE}`)
    // Lumière qui traverse la feuille : plus jaune, plus forte à contre-jour
    .replace('#include <aomap_fragment>', `float so = ombreSoleil(vWp + uSolD * .25); vec3 vv = normalize(vWp - cameraPosition), nw = inverseTransformDirection(normal, viewMatrix); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1.15, .35) * uSolCol * .3183 * (.75 * max(0., -dot(nw, uSolD)) + 1.5 * pow(max(0., dot(vv, uSolD)), 5.)) * (1. - .8 * uNuit); reflectedLight.directDiffuse *= so; reflectedLight.directSpecular *= so; reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .72, .4) * uNuit * .5 * exp(-max(0., vWp.y - 3.) * .22);`) }
  const ecorce = S({ color: 0x8d7a66, roughness: 1 }, { nom: 'ecorce', tex: p, nor: pn, pas: 1.4, force: 2, code: 'vec3 e = texture2D(uN, vec2(gUv.x * 1.6, gUv.y * .22)).xyz; diffuseColor.rgb *= .35 + .75 * e.z * t.g; n.xy = e.xy;' })
  return { ...M, sol, ville, zinc, feuille, ecorce }
}
export type Matieres = Awaited<ReturnType<typeof matieres>>
