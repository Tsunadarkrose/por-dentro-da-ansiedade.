/* O ouvido da cena. Separa três sons: palma, voz alta e fala.
   Trabalha só com o volume e o brilho do som, na memória do aparelho. Nada é gravado nem enviado. */
class Detector {
  constructor(taxa, aoPalma = () => {}) {
    this.taxa = taxa; this.passo = Math.round(taxa * .005); this.aoPalma = aoPalma; this.resto = [];
    this.n = 0; this.chao = .004; this.hist = new Float32Array(64); this.nivel = 0; this.media = 0; this.voz = .035;
    this.golpe = null; this.livre = 0; this.falando = 0; this.gritando = 0; this.fala = 0; this.alta = 0; this.ant = 0; this.ouvidos = 0;
  }
  ouvir(pcm) {                                            // amostras de -1 a 1, na ordem em que chegaram
    let b = this.resto.length ? Float32Array.from([...this.resto, ...pcm]) : pcm, i = 0;
    for (; i + this.passo <= b.length; i += this.passo) this.quadro(b, i);
    this.resto = Array.from(b.subarray(i));
  }
  quadro(b, i) {                                          // 5 ms por vez
    let e = 0, d = 0; for (let k = i; k < i + this.passo; k++) { e += b[k] * b[k]; d += (b[k] - this.ant) ** 2; this.ant = b[k]; }
    const r = Math.sqrt(e / this.passo), brilho = e ? d / e * (this.taxa / 48000) ** 2 : 0, h = this.hist, n = this.n++;
    const antes = (de, ate) => { let s = 0; for (let k = de; k < ate; k++) s += h[(n - 1 - k + 640) & 63]; return s / (ate - de); };
    // palma: sobe de repente, tem agudo e some rápido
    const quieto = antes(1, 13);
    if (!this.golpe && n > 20 && n > this.livre && r > .035 && r > quieto * 5 && r > this.chao * 6 && brilho > .035) this.golpe = { n, pico: r, brilho, base: quieto };
    h[n & 63] = r;
    if (this.golpe) {
      const g = this.golpe, idade = n - g.n; if (idade < 5 && r > g.pico) { g.pico = r; g.brilho = Math.max(g.brilho, brilho); }
      if (idade >= 22) {                                  // 110 ms depois
        const cauda = antes(-1, 7); if (cauda < g.pico * .24 && g.brilho > .06) { this.livre = n + 120; this.falando = this.gritando = 0; this.aoPalma(); }
        this.golpe = null;
      }
    }
    // chão de ruído da sala
    this.media += (r - this.media) * .03; this.chao = r < this.chao ? this.chao + (r - this.chao) * .02 : Math.min(.03, this.chao * 1.00025);
    this.nivel += (r - this.nivel) * (r > this.nivel ? .12 : .025);
    const pos = n < this.livre, fala = !pos && this.nivel > Math.max(.006, this.chao * 3.2);
    this.falando = fala ? this.falando + 1 : Math.max(0, this.falando - 2);
    // o volume confortável é o da própria pessoa: o primeiro segundo e meio de fala ensina, e ele segue se ajustando
    const aprende = fala && this.ouvidos < 300; if (aprende) { this.ouvidos++; this.voz += (Math.min(.2, this.nivel) - this.voz) * .015; }
    const forte = fala && !aprende && this.nivel > Math.max(.02, this.voz * 2.1);
    this.gritando = forte ? this.gritando + 1 : Math.max(0, this.gritando - 3);
    if (this.falando > 40 && !aprende) this.voz += (Math.min(.2, this.nivel) - this.voz) * (forte ? .0002 : .0015);
    this.falando = Math.min(this.falando, 90); this.gritando = Math.min(this.gritando, 60);
    this.seguida = fala && !forte && r > this.nivel * .3 ? (this.seguida || 0) + 1 : Math.max(0, (this.seguida || 0) - 12); this.firme = this.seguida > 180 ? 1 : 0;      // um som sustentado: quase um segundo sem pausa
    this.fala = this.falando > 34 ? 1 : 0;                // uns 170 ms de voz seguida
    this.alta = this.gritando > 34 ? 1 : 0;
    this.volume = Math.min(1, Math.max(0, Math.log10(this.nivel / Math.max(.001, this.chao)) / 1.7));   // só pro anel do botão
  }
}

async function abrirOuvido(aoPalma) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('sem microfone');
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.();      // aberto ainda dentro do toque: o iPhone exige
  // sem os filtros do navegador, que apagam palmas e nivelam o volume
  let fluxo; try { fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { ctx.close(); throw e; }
  const an = ctx.createAnalyser();
  an.fftSize = 16384; ctx.createMediaStreamSource(fluxo).connect(an); await ctx.resume();
  const det = new Detector(ctx.sampleRate, aoPalma), buf = new Float32Array(an.fftSize); let ultimo = ctx.currentTime;
  return {
    det,
    ler() {                                               // lê só o que chegou desde o quadro anterior
      const agora = ctx.currentTime, novas = Math.min(buf.length, Math.round((agora - ultimo) * ctx.sampleRate)); ultimo = agora;
      if (novas > 0) { an.getFloatTimeDomainData(buf); det.ouvir(buf.subarray(buf.length - novas)); }
      return det;
    },
    fechar() { fluxo.getTracks().forEach((f) => f.stop()); ctx.close(); },
    aoCair(f) { fluxo.getTracks()[0].addEventListener('ended', f); },
  };
}
if (typeof module !== 'undefined') module.exports = { Detector };
