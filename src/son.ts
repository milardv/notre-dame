// Sons entièrement synthétisés : vent, ville, griffes, bourdon, pigeons.
export class Son {
  private c?: AudioContext; private m!: GainNode; private vent!: GainNode; private fv!: BiquadFilterNode; private ville!: GainNode; private br!: AudioBuffer; volume = .7
  demarrer() {
    if (this.c) { void this.c.resume(); return } const c = this.c = new AudioContext(); this.m = c.createGain(); this.m.gain.value = this.volume; const k = c.createDynamicsCompressor(); this.m.connect(k).connect(c.destination)
    this.br = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); const d = this.br.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .97 + (Math.random() * 2 - 1) * .03; d[i] = b * 5 } const f = c.sampleRate / 4 | 0; for (let i = 0; i < f; i++) d[i] = d[i] * i / f + d[d.length - f + i] * (1 - i / f)
    const boucle = (type: BiquadFilterType, freq: number, q: number) => { const s = c.createBufferSource(); s.buffer = this.br; s.loop = true; s.loopEnd = 3; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(fl).connect(g).connect(this.m); s.start(0, Math.random() * 2); return [g, fl] as const }
    ;[this.vent, this.fv] = boucle('bandpass', 420, .8); [this.ville] = boucle('lowpass', 240, .3)
  }
  regler(v: number) { this.volume = v; if (this.c) this.m.gain.setTargetAtTime(v, this.c.currentTime, .1) }
  ambiance(h: number, vit: number, vol: boolean) { if (!this.c) return; const t = this.c.currentTime, r = .5 + .5 * Math.sin(t * .37) * Math.sin(t * .13 + 1); this.vent.gain.setTargetAtTime(.02 + Math.min(1, h / 80) * .2 * r + (vol ? Math.min(.35, vit * .03) : 0), t, .25); this.fv.frequency.setTargetAtTime(300 + 420 * r + (vol ? vit * 45 : 0), t, .3); this.ville.gain.setTargetAtTime(.26 * Math.exp(-h / 45) + .05, t, .6) }
  private bruit(dur: number, freq: number, q: number, g: number, quand = 0) { if (!this.c) return; const c = this.c, t = c.currentTime + quand, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.br; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(a).connect(this.m); s.start(t, Math.random() * 3, dur + .05) }
  griffes(v: number, metal: boolean) { for (let k = 0; k < 3; k++) this.bruit(.03, (metal ? 1900 : 3300) * (.8 + Math.random() * .5), metal ? 7 : 2.2, .4 + Math.min(.6, v * .06), k * .014 * (1 + Math.random())) }
  basket(v: number, mur = false) { this.bruit(.055, 190 + Math.random() * 60, 1.1, .35 + Math.min(.9, v * .12)); this.bruit(.035, (mur ? 2300 : 1500) * (.85 + Math.random() * .3), 1.6, .16 + Math.min(.4, v * .04), .008) }
  main() { this.bruit(.05, 1250 + Math.random() * 500, 1.4, .3); this.bruit(.1, 3600, .9, .07, .02) }
  effort(f = 1) { this.bruit(.17, 620, 2.6, .28 * f); this.bruit(.13, 1150, 3, .14 * f, .02) }
  tissu(f = 1) { this.bruit(.22, 1700, .6, .16 * f) }
  frotte() { this.bruit(.12, 2100 + Math.random() * 900, .8, .3) }
  impact(f: number) { this.bruit(.16, 110, .9, Math.min(2.4, .5 + f * .11)); this.bruit(.09, 420, 1, Math.min(1.2, .2 + f * .06)); this.bruit(.2, 1500, .6, Math.min(.5, f * .03), .02) }
  saut() { this.bruit(.16, 900, .8, .6) }
  chute(f: number) { this.bruit(.12, 300, .8, Math.min(1.6, .3 + f * .1)); this.bruit(.05, 2600, 2, .5) }
  private ton(f: number, dur: number, g: number, quand = 0, type: OscillatorType = 'sine') { if (!this.c) return; const c = this.c, t = c.currentTime + quand, o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(a).connect(this.m); o.start(t); o.stop(t + dur) }
  noisette() { [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => this.ton(f, 1.1, .11, k * .085, 'triangle')) }
  plouf() { this.bruit(.7, 520, .5, 2) }
  /** Bourdon Emmanuel, fa dièse grave : partiels d'une cloche, longs battements. */
  bourdon(loin: number, coups = 3) { const g = .32 / (1 + loin / 40), f = 92.5; for (let k = 0; k < coups; k++) for (const [r, a, d] of [[1, 1, 11], [2, .7, 8], [2.4, .62, 6.5], [3, .34, 4.5], [4, .4, 3.4], [5.35, .18, 2], [6.7, .12, 1.3]]) { this.ton(f * r, d, g * a, k * 2.6); this.ton(f * r * 1.0028, d * .9, g * a * .6, k * 2.6) } }
  ailes() { for (let k = 0; k < 9; k++) this.bruit(.05, 700 + Math.random() * 500, 1.2, .5, k * .062) }
}
