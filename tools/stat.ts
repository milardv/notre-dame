import { cathedrale } from '../src/cathedrale/index.ts'
const t = performance.now(), c = cathedrale(), dt = performance.now() - t; let a = 0, b = 0, n = 0; const top: [string, number][] = [], par = new Map<string, number>()
for (const l of c.lots.values()) a += l.geo.tris; for (const [k, s] of c.series) { const q = s.geo.tris * s.m.length; b += q; n += s.m.length; const m = k.split('|')[0]; par.set(m, (par.get(m) || 0) + q) }
top.push(...par); top.sort((x, y) => y[1] - x[1]); let nan = 0; for (const v of c.solide.p) if (!Number.isFinite(v)) nan++
console.log({ ms: Math.round(dt), lots: c.lots.size, triLots: a, series: c.series.size, instances: n, triInstances: b, solide: c.solide.tris, nan }); console.log(top.slice(0, 22).map(x => x.join(' ')).join(' | '))
