// Planche-contact : node tools/planche.mjs sortie.jpg hauteur img1 img2 …
import sharp from 'sharp'
const [out, h, ...f] = process.argv.slice(2)
const t = await Promise.all(f.map(async p => { const b = await sharp(p).flatten({ background: '#fff' }).resize({ height: +h }).jpeg().toBuffer({ resolveWithObject: true }); return { b: b.data, w: b.info.width } }))
let x = 0; const comp = t.map(q => { const r = { input: q.b, left: x, top: 0 }; x += q.w + 6; return r })
await sharp({ create: { width: x, height: +h, channels: 3, background: '#222' } }).composite(comp).jpeg({ quality: 85 }).toFile(out)
