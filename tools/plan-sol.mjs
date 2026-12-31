// Carte du sol autour de la cathédrale (440 m de côté), peinte depuis OSM.
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
const Q = JSON.parse(readFileSync('public/quartier.json')), L = JSON.parse(readFileSync('raw/osm/local.json')), S = 2048, k = S / 440, X = x => ((x + 160) * k).toFixed(1), Y = z => ((z + 220) * k).toFixed(1)
const pts = (a, o = 0) => { let s = ''; for (let i = o; i < a.length; i += 2) s += X(a[i] / 10) + ',' + Y(a[i + 1] / 10) + ' '; return s }, ln = p => p.map(q => X(q[0]) + ',' + Y(q[1])).join(' ')
let s = `<rect width="${S}" height="${S}" fill="#8d8a84"/>`
for (const b of Q.b) s += `<polygon points="${pts(b[2])}" fill="#b9b4aa" stroke="#b9b4aa" stroke-width="${5 * k}" stroke-linejoin="round"/>`
for (const e of L.filter(e => e.t.highway && e.p.length > 1)) { const h = e.t.highway, w = /footway|path|steps/.test(h) ? 2.4 : /pedestrian/.test(h) ? 5 : /service/.test(h) ? 4 : 9; s += `<polyline points="${ln(e.p)}" fill="none" stroke="${/footway|path|steps|pedestrian/.test(h) ? '#c2bbad' : '#6f6e6c'}" stroke-width="${w * k}" stroke-linejoin="round" stroke-linecap="round"/>` }
s += `<polygon points="${ln([[-104, -38], [-1, -34], [-1, 30], [-20, 40], [-104, 40]])}" fill="#cdc6b8"/>`
for (const g of Q.g) s += `<polygon points="${pts(g)}" fill="#66803f"/><polygon points="${pts(g)}" fill="none" stroke="#cbbd9c" stroke-width="${2.6 * k}"/>`
for (const e of L.filter(e => /footway|path|pedestrian/.test(e.t.highway || '') && e.p.length > 1)) s += `<polyline points="${ln(e.p)}" fill="none" stroke="#cbbd9c" stroke-width="${2.6 * k}" stroke-linejoin="round" stroke-linecap="round"/>`
// Parvis : tracé de l'ancienne rue Neuve-Notre-Dame et de la cathédrale Saint-Étienne, marqués dans le dallage
s += `<g fill="none" stroke="#a89f8d" stroke-width="${.35 * k}"><path d="M${X(-104)} ${Y(-4)}H${X(-34)}M${X(-104)} ${Y(4)}H${X(-34)}"/><path d="M${X(-34)} ${Y(-17)}H${X(-2)}M${X(-34)} ${Y(17)}H${X(-2)}M${X(-34)} ${Y(-17)}V${Y(17)}M${X(-34)} ${Y(-9)}H${X(-2)}M${X(-34)} ${Y(9)}H${X(-2)}"/></g><circle cx="${X(-29)}" cy="${Y(0)}" r="${.9 * k}" fill="#b08d4a"/>`
const cath = L.find(e => e.id === 201611261); s += `<polygon points="${ln(cath.p)}" fill="#c6bfb0" stroke="#c6bfb0" stroke-width="${3 * k}"/>`
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">${s}</svg>`)).webp({ quality: 80 }).toFile('public/tex/plan.webp'); console.log('plan')
