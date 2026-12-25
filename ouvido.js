/* O ouvido da cena. Separa três sons: palma, voz alta e fala.
   Trabalha só com o volume e o brilho do som, na memória do aparelho. Nada é gravado nem enviado. */
class Detector {
  constructor(taxa, aoPalma = () => {}) {
    this.taxa = taxa; this.passo = Math.round(taxa * .005); this.aoPalma = aoPalma; this.resto = [];
    this.n = 0; this.hist = new Float32Array(64); this.ruido = .004; this.golpe = null; this.livre = 0; this.ant = 0;
    // a voz é medida só entre 120 e 3500 Hz, onde ela mora: ventilador, trânsito e chiado contam menos
    this.g1 = 1 - Math.exp(-2 * Math.PI * 120 / taxa); this.g2 = 1 - Math.exp(-2 * Math.PI * 3500 / taxa); this.b1 = this.b2 = this.a1 = this.a2 = 0;
    this.nivel = 0; this.rapido = 0; this.chao = 0; this.blocos = []; this.bloco = 9; this.voz = 0; this.ouvidos = 0;
    this.falando = 0; this.gritando = 0; this.segura = 0; this.seguida = 0; this.fala = 0; this.alta = 0; this.firme = 0; this.volume = 0;
    // voz de gente: além do volume, as cordas vocais repetem a mesma onda de 75 a 400 vezes por segundo. Ventilador, atrito e batida não repetem
    this.onda = new Float32Array(512); this.k = 0; this.salto = Math.max(1, Math.round(taxa / 8000)); this.soma = this.conta = 0; this.tons = 0; this.desde = 999; this.humana = 0; this.som = 0; this.mudo = 0;
  }
  ouvir(pcm) {                                            // amostras de -1 a 1, na ordem em que chegaram
    let b = this.resto.length ? Float32Array.from([...this.resto, ...pcm]) : pcm, i = 0;
    for (; i + this.passo <= b.length; i += this.passo) this.quadro(b, i);
    this.resto = Array.from(b.subarray(i));
  }
  quadro(b, i) {                                          // 5 ms por vez
    let e = 0, d = 0, ev = 0;
    for (let k = i; k < i + this.passo; k++) {
      const x = b[k]; e += x * x; d += (x - this.ant) ** 2; this.ant = x;
      this.b1 += (x - this.b1) * this.g1; const y = x - this.b1; this.b2 += (y - this.b2) * this.g1; const z = y - this.b2; this.a1 += (z - this.a1) * this.g2; this.a2 += (this.a1 - this.a2) * this.g2; ev += this.a2 * this.a2;
      this.soma += this.a2; if (++this.conta >= this.salto) { this.onda[this.k++ & 511] = this.soma / this.conta; this.soma = this.conta = 0; }
    }
    const r = Math.sqrt(e / this.passo), v = Math.sqrt(ev / this.passo), brilho = e ? d / e * (this.taxa / 48000) ** 2 : 0, h = this.hist, n = this.n++;
    const antes = (de, ate) => { let s = 0; for (let k = de; k < ate; k++) s += h[(n - 1 - k + 640) & 63]; return s / (ate - de); };
    // palma: sobe de repente, tem agudo e some rápido
    const quieto = antes(1, 13);
    if (!this.golpe && n > 20 && n > this.livre && r > .035 && r > quieto * 5 && r > this.ruido * 6 && brilho > .035) this.golpe = { n, pico: r, brilho, base: quieto };
    h[n & 63] = r;
    if (this.golpe) {
      const g = this.golpe, idade = n - g.n; if (idade < 5 && r > g.pico) { g.pico = r; g.brilho = Math.max(g.brilho, brilho); }
      if (idade >= 22) {                                  // 110 ms depois
        const cauda = antes(-1, 7); if (cauda < g.pico * .24 && g.brilho > .06) { this.livre = n + 120; this.falando = this.gritando = this.segura = 0; this.aoPalma(); }
        this.golpe = null;
      }
    }
    this.ruido = r < this.ruido ? this.ruido + (r - this.ruido) * .02 : Math.min(.03, this.ruido * 1.00025);
    // o silêncio da sala é o ponto mais baixo dos últimos oito segundos: vale pra qualquer microfone
    this.rapido += (v - this.rapido) * .12; if (n < 12) return;
    this.bloco = Math.min(this.bloco, this.rapido); if (n % 200 === 199) { this.blocos.push(this.bloco); if (this.blocos.length > 8) this.blocos.shift(); this.bloco = 9; }
    this.chao = Math.max(.00004, Math.min(this.bloco, ...this.blocos));
    this.nivel += (v - this.nivel) * (v > this.nivel ? .12 : .025);
    const pos = n < this.livre; if (pos) this.nivel = Math.min(this.nivel, this.chao * 1.2);      // o eco da palma não conta como voz
    const fala = !pos && n > 60 && this.nivel > Math.max(.0006, this.chao * 2.3 + .0003);
    this.falando = fala ? Math.min(60, this.falando + 1) : Math.max(0, this.falando - 2);
    // o volume confortável é o da própria pessoa: o primeiro segundo e meio de fala ensina, e ele segue se ajustando
    const aprende = fala && this.ouvidos < 300; if (aprende) { this.voz = this.ouvidos++ ? this.voz + (this.nivel - this.voz) * .015 : this.nivel; }
    const forte = fala && !aprende && this.nivel > this.voz * 2.3;
    this.gritando = forte ? Math.min(60, this.gritando + 1) : Math.max(0, this.gritando - 3);
    if (this.falando > 40 && !aprende) this.voz += (this.nivel - this.voz) * (forte ? .0002 : .0015);
    this.seguida = fala && !forte && v > this.nivel * .3 ? this.seguida + 1 : Math.max(0, this.seguida - 12); this.firme = this.seguida > 180 ? 1 : 0;      // um som sustentado: quase um segundo sem pausa
    if (this.falando > 24) this.segura = 110; else if (this.segura) this.segura--;      // a pausa entre duas palavras não interrompe
    this.mudo = r < 1e-6 ? this.mudo + 1 : 0;
    if (n % 4 === 3) { this.tons = fala && this.repete() ? Math.min(12, this.tons + 1) : Math.max(0, this.tons - 1); }
    this.desde = this.tons > 4 ? 0 : this.desde + 1; this.humana = this.desde < 80 ? 1 : 0;      // um décimo de segundo de voz abre, e a pausa entre palavras não fecha
    this.som = fala ? Math.min(200, this.som + 1) : 0;
    this.fala = this.segura > 0 ? 1 : 0; this.alta = this.gritando > 34 ? 1 : 0;
    this.volume = Math.min(1, Math.max(0, Math.log10(this.nivel / (this.chao + .0002)) / 1.5));   // só pro anel do botão
  }
  repete() {                                              // compara os últimos 40 ms com eles mesmos, um pouco antes
    const o = this.onda, k = this.k, N = 320, f = this.taxa / this.salto, de = Math.floor(f / 400), ate = Math.min(190, Math.ceil(f / 75)); if (k < N + ate) return false;
    let e0 = 1e-12; let fim = 0; for (let i = 1; i <= N; i++) { e0 += o[(k - i) & 511] ** 2; if (i === N / 4) fim = e0; } if (fim < e0 * .045) return false;      // uma batida ressoa e some; a voz se mantém
    let ant = 0, sobe = false, m = 0; for (let L = de - 1; L <= ate; L++) { let s = 0, e = 1e-12; for (let i = 1; i <= N; i++) { const y = o[(k - i - L) & 511]; s += o[(k - i) & 511] * y; e += y * y; } const c = s / Math.sqrt(e0 * e); if (c < ant && sobe) m = Math.max(m, ant); sobe = c > ant; ant = c; }
    return m > .5;
  }
}

async function abrirOuvido(aoPalma) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('sem microfone');
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume?.();      // aberto ainda dentro do toque: o iPhone exige
  // sem os filtros do navegador, que apagam palmas e nivelam o volume
  let fluxo; try { fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { ctx.close(); throw e; }
  const an = ctx.createAnalyser();
  an.fftSize = 16384; ctx.createMediaStreamSource(fluxo).connect(an); await Promise.race([ctx.resume(), new Promise((r) => setTimeout(r, 1200))]);      // alguns celulares demoram a responder a este pedido, e o botão não pode ficar preso
  const det = new Detector(ctx.sampleRate, aoPalma), buf = new Float32Array(an.fftSize); let ultimo = ctx.currentTime, acordando = false;
  return {
    det,
    ler() {
      if (ctx.state !== 'running' && ctx.state !== 'closed' && !acordando) { acordando = true; Promise.resolve(ctx.resume()).catch(() => {}); setTimeout(() => { acordando = false; }, 1000); }      // uma ligação ou um aviso do celular pausa a escuta: aqui ela volta
      // lê só o que chegou desde o quadro anterior
      const agora = ctx.currentTime, novas = Math.min(buf.length, Math.round((agora - ultimo) * ctx.sampleRate)); ultimo = agora;
      if (novas > 0) { an.getFloatTimeDomainData(buf); det.ouvir(buf.subarray(buf.length - novas)); }
      return det;
    },
    fechar() { fluxo.getTracks().forEach((f) => f.stop()); ctx.close(); },
    aoCair(f) { fluxo.getTracks()[0].addEventListener('ended', f); },
  };
}
if (typeof module !== 'undefined') module.exports = { Detector };
