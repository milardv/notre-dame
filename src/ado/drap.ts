// Vêtements amples : chaque pan pend au bout d'un ressort accroché au corps, freiné par l'air ; le shader en déduit plis et gonflement.
import { Quaternion, Vector3 } from 'three'
import { type Globale, I, ORI } from './squelette.ts'

/** [os porteur, point d'attache au repos, amplitude en mètres, raideur, prise au vent] */
const PANS: [string, [number, number, number], number, number, number][] = [
  ['bassin', [0, .92, 0], .09, 85, 1], ['poitrine', [0, 1.47, -.11], .062, 80, 1.1], ...[1, -1].map(s => [s > 0 ? 'brasG' : 'brasD', [s * .31, 1.42, 0], .042, 95, .9]) as never[], ...[1, -1].map(s => [s > 0 ? 'avbG' : 'avbD', [s * .56, 1.42, 0], .045, 85, .8]) as never[],
  ...[1, -1].map(s => [s > 0 ? 'cuisseG' : 'cuisseD', [s * .09, .68, 0], .042, 95, .9]) as never[], ...[1, -1].map(s => [s > 0 ? 'tibiaG' : 'tibiaD', [s * .095, .3, 0], .056, 80, .9]) as never[], ...[1, -1].map(s => [s > 0 ? 'poitrine' : 'poitrine', [s * .03, 1.3, .13], .13, 55, .8]) as never[]
]
export const drap = { uDrap: { value: PANS.map(() => new Vector3()) }, uBat: { value: 0 } }
export class Drap {
  private x = PANS.map(() => new Vector3()); private v = PANS.map(() => new Vector3()); private a = PANS.map(() => new Vector3()); private neuf = true; private t = 0
  maj(dt: number, g: Globale, pr: Vector3, qr: Quaternion) {
    if (dt <= 0) return; this.t += dt; const qi = qr.clone().invert(), A = new Vector3(), o = new Vector3(), n = dt > .012 ? 2 : 1, h = dt / n, raf = Math.sin(this.t * 1.1) * .5 + Math.sin(this.t * 2.7 + 1) * .3; let air = 0
    PANS.forEach(([os, p, L, k, prise], i) => {
      const b = I[os]; A.set(p[0], p[1], p[2]).sub(ORI[b]).applyQuaternion(g.Q[b]).add(g.P[b]).applyQuaternion(qr).add(pr); const x = this.x[i], v = this.v[i], a = this.a[i]; if (this.neuf || a.distanceToSquared(A) > 1) { x.copy(A); v.set(0, 0, 0); a.copy(A) }
      const vx = (A.x - a.x) / dt, vy = (A.y - a.y) / dt, vz = (A.z - a.z) / dt; if (!i) air = Math.hypot(vx, vy, vz)
      for (let j = 1; j <= n; j++) { const u = j / n, px = a.x + (A.x - a.x) * u, py = a.y + (A.y - a.y) * u, pz = a.z + (A.z - a.z) * u, w = 3.6 * prise, am = 5.5; v.x += ((px - x.x) * k + (vx - v.x) * am + (raf * 1.3 - v.x) * w) * h; v.y += ((py - x.y) * k - 12 + (vy - v.y) * am - v.y * w) * h; v.z += ((pz - x.z) * k + (vz - v.z) * am + (raf * .8 - v.z) * w) * h; x.addScaledVector(v, h) }
      a.copy(A); o.copy(x).sub(A); const l = o.length(); if (l > .8) { x.copy(A).addScaledVector(o, .8 / l) } drap.uDrap.value[i].copy(o).multiplyScalar(l > 1e-5 ? L * Math.tanh(l / .3) / l : 0).applyQuaternion(qi)
    }); this.neuf = false; const b = Math.max(0, Math.min(1, (air - 4) / 13)); drap.uBat.value += (b - drap.uBat.value) * (1 - Math.exp(-5 * dt))
  }
}
/** Placé après l'habillage des normales : calcule le déplacement `dDrap` du sommet. */
export const DRAP_TETE = `uniform vec3 uDrap[12]; uniform float uBat, uTemps; vec3 dDrap = vec3(0.);
void draper(vec3 p, float m, inout vec3 n) {
  float ax = abs(p.x), w = 0., ph = 0.; int g = p.x > 0. ? 0 : 1; vec3 o = vec3(0.);
  if (m > .5 && m < 1.5) {
    if (ax > .2) { o = mix(uDrap[2 + g], uDrap[4 + g], smoothstep(.40, .47, ax)); w = smoothstep(.2, .3, ax) * (1. - .5 * exp(-pow((ax - .435) / .035, 2.))) * smoothstep(.665, .61, ax); ph = ax * 44.; }
    else { float c = smoothstep(1.43, 1.465, p.y) * smoothstep(-.03, -.075, p.z); o = c > 0. ? uDrap[1] : uDrap[0]; w = c > 0. ? c : smoothstep(1.34, .98, p.y); ph = p.y * 40. + p.x * 9.; }
  } else if (m > 1.5 && m < 2.5) { o = mix(uDrap[6 + g], uDrap[8 + g], smoothstep(.58, .42, p.y)); w = smoothstep(.85, .70, p.y) * (1. - .45 * exp(-pow((p.y - .51) / .05, 2.))) * smoothstep(.15, .21, p.y); ph = p.y * 42.; }
  else if (m > 6.5) { float u = clamp((1.43 - p.y) / .17, 0., 1.); dDrap = uDrap[10 + g] * u * (.5 + .5 * u) ; dDrap.z = max(dDrap.z, -.004); return; }
  float l = length(o); if (w <= 0. || l < 1e-5) return; vec3 d = o / l; float f = dot(n, d);
  // Le pan se décolle du côté où il est poussé, reste plaqué de l'autre, et gonfle sur les flancs
  dDrap = w * (o * (.22 + .78 * max(0., f)) + n * l * .38 * (1. - abs(f)));
  float s = ph + 1.7 * sin(p.z * 22. + p.x * 13.) - uTemps * 21., q = uBat * w * (.35 + .65 * max(0., f + .3)); dDrap += n * q * (.013 * sin(s) + .006 * sin(s * 1.9 + 2.)); n = normalize(n + d * q * .55 * cos(s) + d * w * l * 1.5 * sin(ph * 1.1 + p.z * 30. + 2. * sin(p.x * 31. + p.y * 17.)));
}`
