/* Desenha a viagem no canvas. Não depende de nada.
   Cinco cenas, uma dentro da outra. z = profundidade (0 cabeça, 4 alarme).
   calma = 0 na descida, 1 na volta: a mesma cena, só que em paz.

   Este é o plano B, pra aparelho sem WebGL. O 3D fica em cena3d.js. */
const Cena = (() => {
  const NOMES = ['cabeca', 'pensamentos', 'corpo', 'ciclo', 'alarme'];
  const ZOOM = 6;
  // ponto de cada cena por onde a câmera entra na próxima
  const FOCO = [[45, -135], [0, 0], [15, -212], [0, 0], [0, 0]];
  const COR = { tinta: [236, 244, 239], alerta: [255, 122, 102], paz: [150, 220, 203], sol: [255, 211, 170] };
  const FUNDO_IDA = [[20, 56, 66], [16, 46, 56], [30, 38, 52], [38, 32, 46], [48, 26, 38]];
  const FUNDO_VOLTA = [[43, 98, 96], [36, 86, 86], [28, 74, 78], [22, 64, 70], [18, 54, 62]];

  const TAU = Math.PI * 2;
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const mixCor = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const rgba = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${lim(a).toFixed(3)})`;
  const sorteio = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  function halo(g, x, y, r, cor, a) {
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, rgba(cor, a)); f.addColorStop(.5, rgba(cor, a * .35)); f.addColorStop(1, rgba(cor, 0));
    g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }

  /* ---------- cena 0: a cabeça de perfil ---------- */
  function perfil(g) {
    g.beginPath();
    g.moveTo(-215, 640);
    g.bezierCurveTo(-190, 545, -62, 520, -58, 430);
    g.bezierCurveTo(-56, 385, -62, 350, -88, 322);
    g.bezierCurveTo(-130, 312, -176, 322, -212, 312);
    g.bezierCurveTo(-250, 300, -258, 262, -250, 226);
    g.bezierCurveTo(-246, 208, -250, 200, -256, 190);
    g.bezierCurveTo(-274, 180, -278, 160, -262, 146);
    g.bezierCurveTo(-256, 141, -256, 137, -264, 133);
    g.bezierCurveTo(-284, 122, -284, 104, -268, 88);
    g.bezierCurveTo(-262, 78, -266, 70, -278, 66);
    g.bezierCurveTo(-306, 62, -328, 48, -320, 26);
    g.bezierCurveTo(-306, -8, -272, -46, -258, -88);
    g.bezierCurveTo(-250, -112, -264, -128, -266, -156);
    g.bezierCurveTo(-268, -300, -150, -440, 50, -444);
    g.bezierCurveTo(250, -444, 368, -300, 362, -128);
    g.bezierCurveTo(358, 0, 292, 78, 262, 160);
    g.bezierCurveTo(236, 236, 236, 330, 268, 410);
    g.bezierCurveTo(300, 480, 420, 520, 470, 640);
    g.closePath();
  }
  const rabisco = (() => {           // o novelo de pensamentos
    const s = sorteio(77), pts = [];
    let a = 0;
    for (let i = 0; i < 150; i++) {
      a += .9 + s() * 1.5; const r = 35 + s() * 185;
      pts.push([Math.cos(a) * r * 1.12, Math.sin(a) * r * .92, s() * TAU]);
    }
    return pts;
  })();
  function novelo(g, t, amp) {
    g.beginPath();
    rabisco.forEach(([x, y, f], i) => {
      const px = x + Math.sin(t * .7 + f) * amp, py = y + Math.cos(t * .6 + f) * amp;
      if (!i) return g.moveTo(px, py);
      const [ax, ay] = rabisco[i - 1];
      g.quadraticCurveTo(ax, ay, (px + ax) / 2, (py + ay) / 2);
    });
  }
  function cabeca(g, t, c, a) {
    const [fx, fy] = FOCO[0];
    if (c > 0) halo(g, 60, -120, 900, COR.sol, .34 * c * a);
    halo(g, fx, fy, 620, COR.paz, .16 * a);
    perfil(g);
    const f = g.createLinearGradient(-320, -200, 380, 420);
    f.addColorStop(0, rgba(mixCor([52, 112, 122], [250, 196, 168], c * .8), a));
    f.addColorStop(.55, rgba(mixCor([28, 74, 86], [120, 158, 148], c * .9), a));
    f.addColorStop(1, rgba(mixCor([15, 44, 54], [38, 88, 90], c), a));
    g.fillStyle = f; g.fill();
    g.save(); perfil(g); g.clip();
    // sombra do maxilar, da nuca e do pescoço
    g.fillStyle = rgba([8, 28, 36], .3 * a);
    g.beginPath(); g.moveTo(-88, 322); g.bezierCurveTo(20, 300, 96, 230, 122, 120);
    g.bezierCurveTo(190, 250, 190, 420, 330, 660); g.lineTo(-60, 660); g.bezierCurveTo(-40, 520, -40, 400, -88, 322); g.fill();
    // orelha
    g.strokeStyle = rgba(COR.tinta, .34 * a); g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.moveTo(112, 108); g.bezierCurveTo(84, 60, 92, 0, 136, 2); g.bezierCurveTo(182, 6, 178, 66, 150, 88); g.bezierCurveTo(136, 100, 140, 128, 118, 128); g.stroke();
    g.beginPath(); g.moveTo(122, 62); g.bezierCurveTo(116, 34, 144, 24, 152, 46); g.stroke();
    // olho fechado
    g.lineWidth = 8; g.strokeStyle = rgba(COR.tinta, .75 * a);
    g.beginPath(); g.moveTo(-222, -44); g.quadraticCurveTo(-196, -24, -164, -40); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(-210, -36); g.lineTo(-217, -24); g.moveTo(-192, -32); g.lineTo(-195, -18); g.moveTo(-176, -35); g.lineTo(-174, -22); g.stroke();
    g.lineWidth = 9; g.strokeStyle = rgba(COR.tinta, .4 * a);
    g.beginPath(); g.moveTo(-238, mix(-96, -88, c)); g.quadraticCurveTo(-196, mix(-104, -118, c), -154, mix(-84, -92, c)); g.stroke();
    // a janela dentro do crânio
    g.restore(); g.save(); g.translate(fx, fy);
    g.beginPath(); g.ellipse(0, 0, 262, 232, 0, 0, TAU);
    const j = g.createRadialGradient(0, 20, 20, 0, 0, 262);
    j.addColorStop(0, rgba(mixCor([30, 74, 84], COR.sol, c), a)); j.addColorStop(1, rgba(mixCor([9, 32, 40], [232, 150, 128], c), a));
    g.fillStyle = j; g.fill(); g.clip();
    if (c < 1) {
      novelo(g, t, 7); g.lineWidth = 3.2; g.strokeStyle = rgba(COR.tinta, .55 * a * (1 - c)); g.stroke();
      halo(g, 0, 0, 120, COR.alerta, .75 * a * (1 - c));
    }
    if (c > 0) {                    // o mesmo lugar, agora amanhecendo
      g.fillStyle = rgba([255, 243, 220], c * a); g.beginPath(); g.arc(0, 34 - 18 * c, 66, 0, TAU); g.fill();
      [[70, [120, 176, 164]], [112, [66, 134, 130]], [156, [32, 92, 96]]].forEach(([y, cor], i) => {
        g.fillStyle = rgba(cor, c * a); g.beginPath(); g.moveTo(-300, 300);
        for (let x = -300; x <= 300; x += 20) g.lineTo(x, y + Math.sin(x / (62 + i * 16) + i * 2 + t * .18) * (15 - i * 2));
        g.lineTo(300, 300); g.fill();
      });
    }
    g.restore();
    // fio de luz no contorno
    perfil(g); g.lineWidth = 4; g.strokeStyle = rgba(mixCor(COR.paz, COR.sol, c), .65 * a); g.stroke();
  }

  /* ---------- cena 1: pensamentos ---------- */
  let txt = { frases: [], calmas: [], ciclo: [], degraus: [] };   // vem de textos.js
  function pensamentos(g, t, c, a) {
    const v = 1 - c;
    if (v > 0) {
      g.save(); g.scale(1.75, 1.75); novelo(g, t * 1.4, 13);
      g.lineWidth = 1.5; g.strokeStyle = rgba(COR.tinta, .26 * a * v); g.stroke(); g.restore();
      for (let k = 0; k < 5; k++) {   // redemoinho
        g.beginPath();
        for (let i = 0; i <= 70; i++) {
          const q = i / 70, ang = k * TAU / 5 + q * 5.2 + t * .12, r = 60 + q * 430;
          g[i ? 'lineTo' : 'moveTo'](Math.cos(ang) * r, Math.sin(ang) * r * .84);
        }
        g.lineWidth = 7; g.strokeStyle = rgba(COR.paz, .2 * a * v); g.stroke();
      }
      halo(g, 0, 0, 170, COR.alerta, .85 * a * v);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      txt.frases.forEach((f, i) => {
        const y = -385 + i * 110, x = (i % 2 ? 118 : -118) + Math.sin(t * .35 + i * 1.9) * 26;
        const tam = [40, 32, 36, 46, 38, 42, 50, 32][i];
        g.font = `600 ${tam}px Figtree, "Helvetica Neue", Arial, sans-serif`;
        const w = g.measureText(f).width + 46;
        g.save(); g.translate(x, y + Math.cos(t * .3 + i) * 8); g.rotate(Math.sin(i * 2.4) * .09);
        g.fillStyle = rgba(i % 3 ? [24, 66, 77] : [128, 54, 56], .94 * a * v);
        g.beginPath(); g.roundRect(-w / 2, -tam * .85, w, tam * 1.7, tam * .85); g.fill();
        g.fillStyle = rgba(COR.tinta, a * v); g.fillText(f, 0, 2); g.restore();
      });
    }
    if (c > 0) {                     // os fios se desembaraçam
      halo(g, 0, 0, 520, COR.sol, .22 * a * c);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 42px Figtree, "Helvetica Neue", Arial, sans-serif';
      txt.calmas.forEach((f, i) => {
        const y = -340 + i * 170;
        g.beginPath();
        for (let x = -520; x <= 520; x += 20) g[x > -520 ? 'lineTo' : 'moveTo'](x, y + 62 + Math.sin(x / 170 + i * .7 + t * .25) * 14);
        g.lineWidth = 5; g.strokeStyle = rgba(mixCor(COR.paz, COR.sol, i / 5), .6 * a * c); g.stroke();
        g.fillStyle = rgba(COR.tinta, a * c); g.fillText(f, 0, y);
      });
    }
  }

  /* ---------- cena 2: o corpo ---------- */
  function tronco(g) {
    g.beginPath(); g.moveTo(-62, -300);
    g.bezierCurveTo(-60, -240, -84, -222, -170, -196); g.bezierCurveTo(-270, -168, -296, -96, -304, 20);
    g.lineTo(-330, 330); g.quadraticCurveTo(-326, 372, -282, 368); g.quadraticCurveTo(-252, 364, -248, 330); g.lineTo(-208, 40);
    g.bezierCurveTo(-186, 160, -182, 300, -190, 500); g.quadraticCurveTo(0, 540, 190, 500); g.bezierCurveTo(182, 300, 186, 160, 208, 40);
    g.lineTo(248, 330); g.quadraticCurveTo(252, 364, 282, 368); g.quadraticCurveTo(326, 372, 330, 330); g.lineTo(304, 20);
    g.bezierCurveTo(296, -96, 270, -168, 170, -196); g.bezierCurveTo(84, -222, 60, -240, 62, -300);
    g.bezierCurveTo(118, -334, 122, -396, 112, -440); g.bezierCurveTo(96, -512, -96, -512, -112, -440); g.bezierCurveTo(-122, -396, -118, -334, -62, -300);
    g.closePath();
  }
  function coracao(g) {
    g.beginPath(); g.moveTo(0, 74); g.bezierCurveTo(-92, 14, -90, -62, -40, -66); g.bezierCurveTo(-16, -68, -4, -50, 0, -36);
    g.bezierCurveTo(4, -50, 16, -68, 40, -66); g.bezierCurveTo(90, -62, 92, 14, 0, 74); g.closePath();
  }
  const nervos = (() => {
    const s = sorteio(9), l = [];
    for (let i = 0; i < 13; i++) for (const d of [-1, 1]) {
      const y = -270 + i * 60; l.push([y, d * (i < 2 ? 40 : i < 5 ? 235 : 165), y + 26 + s() * 50, s() * TAU]);
    }
    return l;
  })();
  // sentado, de frente: do quadril ao pé, com a perna direita que não para
  function pernas(g, t, c, a) {
    const f = (d) => rgba(mixCor(d > 0 ? [50, 68, 88] : [42, 58, 78], d > 0 ? [66, 132, 130] : [54, 116, 116], c), a);
    g.fillStyle = rgba(mixCor([20, 26, 38], [20, 58, 64], c), a);     // banco
    g.beginPath(); g.roundRect(-262, 470, 524, 62, 18); g.fill();
    g.fillRect(-226, 520, 26, 420); g.fillRect(200, 520, 26, 420);
    for (const d of [-1, 1]) {
      const sobe = d > 0 ? Math.abs(Math.sin(t * 7.5)) * 30 * (1 - c) : 0, x = d * 116, jy = 590 - sobe;
      g.lineCap = 'round'; g.lineWidth = 128; g.strokeStyle = f(d);
      g.beginPath(); g.moveTo(d * 96, 480); g.lineTo(x, jy); g.stroke();
      g.lineWidth = 96; g.beginPath(); g.moveTo(x, jy + 14); g.lineTo(x + d * 6, 868 - sobe * .8); g.stroke();
      g.lineWidth = 6; g.strokeStyle = rgba(COR.tinta, .28 * a);
      g.beginPath(); g.arc(x, jy + 4, 50, .25 * Math.PI, .75 * Math.PI); g.stroke();
      g.save(); g.translate(x + d * 12, 946); g.rotate(-d * sobe * .006);
      g.fillStyle = rgba(mixCor([226, 226, 220], [255, 222, 190], c), a);
      g.beginPath(); g.roundRect(-62, -52 - sobe * .5, 124, 52 + sobe * .5, [40, 40, 14, 14]); g.fill(); g.restore();
      if (d > 0 && c < 1) for (let i = 0; i < 2; i++) {               // riscos de movimento
        g.lineWidth = 8; g.strokeStyle = rgba(COR.alerta, (.85 - i * .3) * a * (1 - c));
        g.beginPath(); g.arc(x, 600, 104 + i * 32, -.42, .42); g.stroke();
      }
    }
  }
  function corpo(g, t, c, a) {
    g.save(); g.translate(0, -172); g.scale(.65, .65);
    pernas(g, t, c, a); figura(g, t, c, a); g.restore();
  }
  function figura(g, t, c, a) {
    const cor = mixCor(COR.alerta, COR.sol, c), hx = 22, hy = -62;
    halo(g, hx, hy, 620, cor, .28 * a);
    tronco(g);
    const f = g.createLinearGradient(-300, -400, 300, 500);
    f.addColorStop(0, rgba(mixCor([64, 88, 106], [92, 160, 152], c), a)); f.addColorStop(1, rgba(mixCor([27, 38, 54], [30, 84, 88], c), a));
    g.fillStyle = f; g.fill();
    g.lineWidth = 4; g.strokeStyle = rgba(COR.tinta, .4 * a); g.stroke();
    g.save(); tronco(g); g.clip();
    // pulmões
    const ar = 1 + Math.sin(t * mix(1.5, .628, cr)) * mix(.025, .05, c);
    for (const d of [-1, 1]) {
      g.save(); g.translate(d * 92, -10); g.scale(ar * d, ar);
      g.beginPath(); g.moveTo(-34, -120); g.bezierCurveTo(30, -150, 88, -40, 84, 110); g.bezierCurveTo(40, 150, -20, 120, -40, 90); g.bezierCurveTo(-30, 20, -52, -60, -34, -120);
      g.fillStyle = rgba(mixCor([92, 116, 134], COR.paz, c), .42 * a); g.fill(); g.restore();
    }
    // nervos saindo da coluna
    g.lineCap = 'round';
    g.lineWidth = 6; g.strokeStyle = rgba(cor, .75 * a); g.beginPath(); g.moveTo(0, -440); g.lineTo(0, 470); g.stroke();
    nervos.forEach(([y, x, y2, fase]) => {
      const treme = (1 - c) * Math.sin(t * 2.2 + fase) * 4;
      g.lineWidth = 3; g.strokeStyle = rgba(cor, .55 * a);
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(x * .35, y + 6 + treme, x * .55, y2 - 20 - treme, x, y2); g.stroke();
      const q = (t * mix(.32, .1, cr) + fase) % 1, u = 1 - q;
      const px = 3 * u * u * q * x * .35 + 3 * u * q * q * x * .55 + q * q * q * x;
      const py = u * u * u * y + 3 * u * u * q * (y + 6) + 3 * u * q * q * (y2 - 20) + q * q * q * y2;
      g.fillStyle = rgba(COR.tinta, .8 * a * Math.sin(q * Math.PI)); g.beginPath(); g.arc(px, py, 5, 0, TAU); g.fill();
    });
    g.restore();
    // coração: batida curta, sem piscar
    const b = (t * mix(1.5, .95, cr)) % 1, bate = Math.exp(-b * 6) * mix(.13, .06, c);
    for (let i = 0; i < 3; i++) {
      const q = ((t * mix(.5, .2, cr)) + i / 3) % 1;
      g.lineWidth = 4; g.strokeStyle = rgba(cor, .34 * a * (1 - q)); g.beginPath(); g.arc(hx, hy, 90 + q * 330, 0, TAU); g.stroke();
    }
    g.save(); g.translate(hx, hy); g.scale(1.25 + bate, 1.25 + bate); coracao(g); g.fillStyle = rgba(cor, a); g.fill();
    g.save(); g.clip(); g.fillStyle = rgba(mixCor([150, 44, 52], [226, 140, 118], c), .55 * a); g.beginPath(); g.ellipse(50, 30, 62, 86, .5, 0, TAU); g.fill(); g.restore();
    g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = rgba([255, 240, 230], .7 * a); g.beginPath(); g.arc(-42, -30, 22, 3.3, 4.6); g.stroke(); g.restore();
  }

  /* ---------- cena 3: o ciclo ---------- */
  function boneco(g, x, y, k, cor, a) {
    g.fillStyle = rgba(cor, a); g.beginPath(); g.arc(x, y - 74 * k, 19 * k, 0, TAU); g.fill();
    g.beginPath(); g.roundRect(x - 19 * k, y - 51 * k, 38 * k, 51 * k, [19 * k, 19 * k, 6 * k, 6 * k]); g.fill();
  }
  function ciclo(g, t, c, a) {
    const v = 1 - c, R = 300;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (v > 0) {
      halo(g, 0, 0, 520, COR.alerta, .2 * a * v);
      for (let i = 0; i < 96; i++) {        // a volta engrossa: cada giro volta mais forte
        const q = i / 96, a0 = -Math.PI / 2 + q * TAU, a1 = a0 + TAU / 96 + .012;
        g.lineWidth = 12 + q * 58; g.lineCap = 'butt';
        g.strokeStyle = rgba(mixCor([72, 104, 118], COR.alerta, q), a * v);
        g.beginPath(); g.arc(0, 0, R, a0, a1); g.stroke();
      }
      g.fillStyle = rgba(COR.alerta, a * v); g.beginPath(); g.moveTo(-8, -R - 74); g.lineTo(74, -R); g.lineTo(-8, -R + 74); g.fill();
      const p = -Math.PI / 2 + ((t * .055) % 1) * TAU;
      g.save(); g.translate(Math.cos(p) * R, Math.sin(p) * R); g.rotate(p + Math.PI / 2); boneco(g, 0, 30, 1, COR.tinta, a * v); g.restore();
      txt.ciclo.forEach((linhas, i) => {
        const an = -Math.PI / 4 + i * Math.PI / 2, x = Math.cos(an) * R * .98, y = Math.sin(an) * R * .98;
        g.font = '700 38px Figtree, "Helvetica Neue", Arial, sans-serif';
        const w = Math.max(...linhas.map(l => g.measureText(l).width)) + 44, h = linhas.length * 44 + 26;
        g.fillStyle = rgba([30, 24, 38], .95 * a * v); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 24); g.fill();
        g.fillStyle = rgba(COR.tinta, a * v); linhas.forEach((l, k) => g.fillText(l, x, y + (k - (linhas.length - 1) / 2) * 44 + 2));
      });
    }
    if (c > 0) {                     // o ciclo se abre em degraus
      halo(g, 250, -330, 480, COR.sol, .55 * a * c);
      g.font = '700 32px Figtree, "Helvetica Neue", Arial, sans-serif';
      txt.degraus.forEach((l, i) => {
        const x = -450 + i * 225, y = 270 - i * 150;
        g.fillStyle = rgba(mixCor([44, 104, 108], [255, 205, 168], i / 3.4), a * c);
        g.beginPath(); g.roundRect(x, y, 228, 460 - y, [16, 0, 0, 0]); g.fill();
        g.fillStyle = rgba(COR.tinta, .55 * a * c); g.fillRect(x + 12, y, 216, 6);
        g.fillStyle = rgba(i > 1 ? [18, 46, 54] : COR.tinta, a * c);
        l.forEach((p, k) => g.fillText(p, x + 114, y + 48 + k * 38));
      });
      const q = (t * .07) % 1 * 4, n = Math.min(3, Math.floor(q)), m = suave(.55, 1, q - n), n2 = Math.min(3, n + 1);
      boneco(g, mix(-336 + n * 225, -336 + n2 * 225, m), mix(270 - n * 150, 270 - n2 * 150, m) - Math.sin(m * Math.PI) * 34, 1.25, COR.tinta, a * c);
    }
  }

  /* ---------- cena 4: o alarme ---------- */
  const ramos = (() => {
    const s = sorteio(41), l = [];
    const cresce = (x, y, an, len, w, n) => {
      const x2 = x + Math.cos(an) * len, y2 = y + Math.sin(an) * len, d = (s() - .5) * len * .5;
      l.push([x, y, (x + x2) / 2 + d, (y + y2) / 2 - d, x2, y2, w, s() * TAU]);
      if (n) for (let i = 0; i < 2; i++) cresce(x2, y2, an + (i ? 1 : -1) * (.25 + s() * .45), len * .72, w * .62, n - 1);
    };
    for (let i = 0; i < 9; i++) cresce(Math.cos(i * TAU / 9) * 120, Math.sin(i * TAU / 9) * 90, i * TAU / 9 + (s() - .5) * .3, 150, 13, 3);
    return l;
  })();
  function amendoa(g, k) {
    g.beginPath(); g.moveTo(-150 * k, 26 * k); g.bezierCurveTo(-130 * k, -84 * k, 10 * k, -128 * k, 112 * k, -66 * k);
    g.bezierCurveTo(186 * k, -16 * k, 150 * k, 78 * k, 48 * k, 98 * k); g.bezierCurveTo(-46 * k, 116 * k, -142 * k, 98 * k, -150 * k, 26 * k); g.closePath();
  }
  function alarme(g, t, c, a, ar) {
    const cor = mixCor(COR.alerta, COR.sol, c), fio = mixCor([188, 104, 104], COR.paz, c);
    halo(g, 0, 0, 640, cor, .3 * a);
    g.lineCap = 'round';
    ramos.forEach(([x, y, cx, cy, x2, y2, w, f]) => {
      g.lineWidth = w; g.strokeStyle = rgba(fio, .5 * a); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
      const q = (t * mix(.45, .12, cr) + f) % 1, u = 1 - q;
      g.fillStyle = rgba(COR.tinta, .85 * a * Math.sin(q * Math.PI));
      g.beginPath(); g.arc(u * u * x + 2 * u * q * cx + q * q * x2, u * u * y + 2 * u * q * cy + q * q * y2, 3 + w * .35, 0, TAU); g.fill();
    });
    const k = mix(1 + Math.sin(t * 2.6) * .035, .8 + ar * .75, c);
    for (let i = 3; i > 0; i--) {
      amendoa(g, k * (1 + i * mix(.24 + Math.sin(t * 2.6 - i) * .03, .2 * ar + .06, c)));
      g.fillStyle = rgba(cor, .15 * a); g.fill();
    }
    amendoa(g, k);
    const f = g.createRadialGradient(-40 * k, -40 * k, 10, 0, 0, 170 * k);
    f.addColorStop(0, rgba([255, 236, 220], a)); f.addColorStop(.5, rgba(cor, a)); f.addColorStop(1, rgba(mixCor([176, 52, 62], [232, 158, 130], c), a));
    g.fillStyle = f; g.fill();
  }

  const ehLargo = (w, h) => w >= 820 || (w > h && h <= 560);          // texto de um lado e cena do outro: computador, ou celular deitado
  const ehMovel = (w, h) => !ehLargo(w, h) || h <= 560;             // celular, em pé ou deitado: a cena é a tela toda e o texto mora nos pontos de luz
  const DESENHO = [cabeca, pensamentos, corpo, ciclo, alarme];
  let cr = 0;                        // calma da rolagem: os ritmos seguem ela, pra voz não dar tranco
  // onde a cena fica na tela, igual no 3D e aqui
  function lugar(w, h) {
    const largo = ehLargo(w, h);
    return { largo, cx: largo ? .61 : .5, cy: largo ? .5 : .42, u: (largo ? Math.min(w * .64, h * .98) : Math.min(w * 1.02, h * .62)) / 1000 };
  }

  /* estado: { z, calma, t (segundos), ar (0 a 1, respiração), semZoom } */
  function desenhar(g, w, h, { z, calma: c, t, ar = 0, semZoom = false, textos, rolada = c, desdePalma = 99, alta = 0, topo = h * .6 }) {
    if (textos) txt = textos; cr = rolada;
    if (semZoom) z = Math.round(z);
    const { largo, cx: fx0, cy: fy0, u } = lugar(w, h), k0 = Math.min(3, Math.floor(z)), q = z - k0;
    const cf = mixCor(mixCor(FUNDO_IDA[k0], FUNDO_IDA[k0 + 1], q), mixCor(FUNDO_VOLTA[k0], FUNDO_VOLTA[k0 + 1], q), c);
    g.fillStyle = rgba(cf); g.fillRect(0, 0, w, h);
    const cx = w * fx0, cy = h * fy0;
    for (let k = 0; k < 5; k++) {
      const r = z - k; if (r < -1 || r > 1) continue;
      const a = r < 0 ? suave(-.92, -.3, r) : 1 - suave(.4, .9, r);
      if (a <= .004) continue;
      let e = ZOOM ** r, ox = 0, oy = 0;
      if (r > 0) { const m = (1 - ZOOM ** -r) / (1 - 1 / ZOOM); ox = -FOCO[k][0] * m; oy = -FOCO[k][1] * m; }
      else if (r < 0) {              // esta cena ainda está dentro da anterior
        const m = (1 - ZOOM ** -(1 + r)) / (1 - 1 / ZOOM), [fx, fy] = FOCO[k - 1], ep = ZOOM ** (1 + r);
        ox = fx * (1 - m) * ep / e; oy = fy * (1 - m) * ep / e;
      }
      g.save(); g.translate(cx, cy); g.scale(u * e, u * e); g.translate(ox, oy);
      DESENHO[k](g, t, c, a, ar); g.restore();
    }
    if (alta > .02) halo(g, cx, cy, u * 700, mixCor(COR.paz, COR.sol, .6), .3 * alta);
    const f = Math.exp(-desdePalma * 1.1) * suave(0, .2, desdePalma);
    if (f > .02) { g.lineWidth = 10 * u + 3; g.strokeStyle = rgba(COR.sol, f * .7); g.beginPath(); g.arc(cx, cy, desdePalma * 620 * u, 0, TAU); g.stroke(); }
    // véu atrás do texto
    const v = largo ? g.createLinearGradient(w * .12, 0, w * .5, 0) : g.createLinearGradient(0, topo - 90, 0, topo + 6);
    v.addColorStop(largo ? 0 : 1, rgba(cf, .94)); v.addColorStop(largo ? 1 : 0, rgba(cf, 0));
    g.fillStyle = v; g.fillRect(0, 0, w, h);
    return rgba(cf);
  }
  return { ehLargo, ehMovel, desenhar, lugar, FUNDO_IDA, FUNDO_VOLTA, suave, mix, lim };
})();
if (typeof module !== 'undefined') module.exports = Cena;
