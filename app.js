/* Uma tela só. A rolagem leva a câmera por dentro das dez imagens, em mundo.js. Sem WebGL, entra o desenho plano; em aparelho lento, o mesmo 3D com menos pixels e menos efeitos. A tecla I mostra os quadros por segundo. Fala, voz alta e palma mudam a cena, mas nunca movem ninguém de lugar. */
{
  const $ = (s) => document.querySelector(s);
  const el = (tag, props = {}, ...filhos) => { const n = Object.assign(document.createElement(tag), props); n.append(...filhos); return n; };
  const guarda = { ler: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, por: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  const { suave, mix, lim } = Cena;
  const PARADAS = [0, 1, 2, 3, 4, 4, 3, 2, 1, 0];       // profundidade de cada nível
  const ESTRADA = [2.6, 2.8, 2.8, 3, 1.8, 2.8, 2.6, 2.6, 2.7];   // quanto se rola em cada travessia, em alturas de tela
  const canvas = $('#cena'), g = canvas.getContext('2d'), canvas3 = $('#cena3d'), canvasM = $('#mundo'), painel = $('#painel'), folha = $('#folha');
  const nav = (navigator.language || 'pt-BR').split('-');

  let mu = null, c3 = null, nitidez = 1, leve = false, conta = 0, soma0 = 0, taxa = 0, carregou = false, ajuste = null, teto30 = .024, aquece = [], info = null;
  const veu = el('div', { id: 'veu' }); canvas.before(veu);
  if (!/[?&]imagens/.test(location.search)) try { mu = Mundo.criar(canvasM); } catch (e) { console.warn('Mundo 3D indisponível', e); }
  canvasM.hidden = !mu; canvas3.hidden = true;
  let lingua = TEXTOS[guarda.ler('lingua')] ? guarda.ler('lingua') : TEXTOS[nav[0]] ? nav[0] : 'pt';
  let pais = PAISES[guarda.ler('pais')] ? guarda.ler('pais') : PAISES[(nav[1] || '').toUpperCase()] ? nav[1].toUpperCase() : 'XX';      // sem região no navegador, a pessoa escolhe: língua não é país
  let dicaDada = new Set();
  const FORCAS = [0, .45, 1];                            // movimento: parado, suave, completo
  let mov = guarda.ler('ritmo') in FORCAS ? +guarda.ler('ritmo') : matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2, quieto = !mov, movAntes = mov || 2;
  let w = 0, h = 0, passo = 0, alvo = 0, tempo = 3, ultimo = 0, atual = -1, rodando = false, respIni = 0;
  let passos = [], alturas = [], topo = 0;                         // cada passo é um texto na tela: {nivel, no}
  const olhar = [0, 0], mira = [0, 0], dedoXY = [.5, .5], dedoAlvo = [.5, .5];
  let marcha = 0, guia = null, entrou = false; let dedoF = 0, dedoVisto = -99, impulso = 0;
  const T = () => TEXTOS[lingua], agoraS = () => performance.now() / 1000;
  const pars = (l) => l.map((t) => el('p', { textContent: t }));

  /* ---------- texto na tela ---------- */
  function montar() {
    const t = T(); document.documentElement.lang = t.lang; document.title = t.titulo; passos = [];
    t.niveis.forEach((n, i) => {
      const a = el('article', {}, el(i ? 'h2' : 'h1', { textContent: n.h }), ...pars(n.p)); if (i) a.append(el('p', { className: 'par' }, el('b', { textContent: t.par[i][0] + ': ' }), t.par[i][1]));
      if (!i) a.append(el('p', { className: 'rola', textContent: t.role }), el('p', { className: 'aviso', textContent: t.aviso }));
      if (n.respirar) a.append(el('output', { className: 'conta' }));
      if (i === t.niveis.length - 1) a.append(el('button', { type: 'button', textContent: t.abrirAjuda, onclick: abrirPainel }));
      passos.push({ nivel: i, no: a });
      if (n.d) { const b = el('article', { className: 'longo' }, ...pars(n.d)); if (n.q) b.append(el('p', { className: 'pergunta' }, el('small', { textContent: t.conversa }), n.q)); passos.push({ nivel: i, no: b }); }
    });
    $('#viagem').replaceChildren(...passos.map((p) => p.no));
    $('#idioma').replaceChildren(...Object.entries(TEXTOS).map(([k, v]) => el('option', { value: k, textContent: v.nome, selected: k === lingua })));
    $('#idioma').setAttribute('aria-label', t.idioma); $('#abrir').textContent = t.painel; $('#mexer').textContent = t.movimento[5]; $('#opcoes span').textContent = t.opcoes; $('#mexer').hidden = !quieto; $('#explorar').textContent = t.explorar;
    if (folha.open) folha.close(); botaoMic(); montarPainel(); dicaDada.clear(); atual = -1; medir();
  }
  function montarPainel() {
    const t = T(), p = PAISES[pais], fone = (n) => el('a', { href: 'tel:' + n.replace(/\s/g, '').replace('*', '%2A'), textContent: n });
    const sel = el('select', { id: 'pais', onchange: (e) => { pais = e.target.value; guarda.por('pais', pais); montarPainel(); $('#pais').focus(); } },
      ...Object.entries(PAISES).map(([k, v]) => el('option', { value: k, textContent: v.nome[lingua], selected: k === pais })));
    const itens = p.itens.map((i) => {
      const num = i.n && fone(i.n); if (num) num.className = 'num';
      return el('li', {}, el('h3', {}, el('a', { href: i.url, target: '_blank', rel: 'noopener', textContent: i.t })), ...(num ? [num] : []), el('p', { textContent: i.d[lingua] }));
    });
    const [mt, md] = MEDICO[lingua]; itens.push(el('li', {}, el('h3', { textContent: mt }), el('p', { textContent: md })));
    const ajuda = el('section', { id: 'ajuda' }, el('h2', { textContent: t.hAjuda }), el('label', {}, t.pais, sel));
    if (p.emerg) ajuda.append(el('p', { className: 'emerg' }, t.emerg, ...p.emerg.filter((n) => /\d/.test(n)).map(fone), ...p.emerg.filter((n) => n && !/\d/.test(n))));
    ajuda.append(el('ul', {}, ...itens), el('p', { className: 'aviso', textContent: t.aviso }));
    painel.setAttribute('aria-label', t.painel);
    painel.replaceChildren(el('button', { type: 'button', className: 'fechar', textContent: t.fechar, onclick: () => painel.close() }), ajuda,
      el('section', { id: 'som' }, el('h2', { textContent: t.hSom }), el('dl', {}, ...t.som.map(([a, b, c]) => el('div', {}, el('dt', {}, a, el('small', { textContent: t.ou + ' ' + b })), el('dd', { textContent: c })))), ...pars([t.somNota]),
        el('fieldset', { id: 'mover' }, el('legend', { textContent: t.movimento[0] }), ...t.movimento[1].map((nome, i) => el('label', {}, el('input', { type: 'radio', name: 'mov', value: i, checked: i === mov, onchange: () => mudarMov(i) }), nome))), el('p', { textContent: t.movimento[2] })),
      el('section', { id: 'psi' }, el('h2', { textContent: t.hPsi }), ...pars(t.psi)),
      el('section', { id: 'fontes' }, el('h2', { textContent: t.hFontes }), ...pars([t.padrao, t.fontes, t.livros]),
        el('ol', {}, ...FONTES.map(([quem, que, url]) => el('li', {}, quem + '. ', el('a', { href: url, target: '_blank', rel: 'noopener', textContent: que }))))));
  }
  function mudarMov(i, guardar = true) { mov = i; raiz.classList.toggle('parado', !i); if (i) movAntes = i; quieto = !i; if (guardar) guarda.por('ritmo', i); $('#mexer').hidden = !quieto; const r = painel.querySelector(`input[name=mov][value="${i}"]`); if (r) r.checked = true; ler(); pintar(); rodar(); }
  function abrirPainel() { if (folha.open) folha.close(); painel.showModal(); painel.scrollTop = 0; }

  /* ---------- pontos de luz: no celular, os textos moram neles ---------- */
  const raiz = document.documentElement, vistos = new Set(); let movel = false, pontos = [], chegou = 0, preso = 0, contas = [];
  raiz.classList.toggle('parado', quieto);
  function montarPontos(n) {
    pontos = PONTOS[n].map(([lugar], i) => { const b = el('button', { type: 'button', className: 'ponto', onclick: () => abrirPonto(n, i) }, el('span', { textContent: T().pontos[n][i] })); b.classList.toggle('visto', vistos.has(n + '.' + i)); b.hidden = true; return { b, lugar }; });
    $('#pontos').replaceChildren(...pontos.map((p) => p.b)); chegou = agoraS(); $('#pontos').classList.remove('calado');
  }
  /* cada ponto fica preso a um lugar da ilustração: anda junto quando a câmera gira */
  function porPontos(q) {
    if (!movel) return; const n = atual, k = PARADAS[n] + 1, perto = 1 - suave(.1, .3, Math.abs(passo - n)), a = q ? (q.k === k ? suave(.75, .97, q.rep) : 0) * perto : perto, postos = [];
    if (!quieto && agoraS() - chegou > 7) $('#pontos').classList.add('calado');
    for (const { b, lugar: [x, y, d] } of pontos) {
      const p = a > .02 && (q ? q.naFoto(k, x, y, d || Mundo.distPista(y)) : [w * (.5 + (x - .5) * (w > h ? .7 : 1.5)), h * (.44 + (y - .47) * .7)]); b.hidden = !p || a < .3; if (b.hidden) continue;
      let X = lim(p[0], !atual && w > h ? w * .5 : 30, w - 30), Y = lim(p[1], 92, h - (atual ? 104 : w > h ? 84 : h < 740 ? 290 : 330)); for (const o of postos) if (Math.abs(o[0] - X) < 50 && Math.abs(o[1] - Y) < 50) Y = o[1] + (Y < o[1] ? -50 : 50); postos.push([X, Y, b]);
      b.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; b.style.opacity = a.toFixed(2);
    }
    // o nome vai pro lado em que cabe, sem cobrir outro ponto nem outro nome
    const feitos = []; for (const [X, Y, b] of postos) { const lw = b.textContent.length * 7.7 + 24, cabe = [X > w * .52, X <= w * .52].map((esq) => { const de = esq ? X - 18 - lw : X + 18, r = [de, Y - 15, de + lw, Y + 15]; return de > 4 && de + lw < w - 4 && !postos.some((o) => o[2] !== b && o[0] > r[0] - 14 && o[0] < r[2] + 14 && Math.abs(o[1] - Y) < 26) && !feitos.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1]) ? [esq, r] : null; }).find(Boolean); b.classList.toggle('esq', !!cabe?.[0]); b.classList.toggle('mudo', !cabe); if (cabe) feitos.push(cabe[1]); }
  }
  function pecas(n, nomes) {                              // de 'p0' ou 'par' pro texto de verdade
    const t = T(), v = t.niveis[n], par = (txt) => el('p', { textContent: txt });
    return nomes.map((k) => k === 'q' ? el('p', { className: 'pergunta' }, el('small', { textContent: t.conversa }), v.q) : k === 'par' ? el('p', { className: 'par' }, el('b', { textContent: t.par[n][0] + ': ' }), t.par[n][1]) : k === 'dica' ? par(t.dicas[n]) : k === 'aviso' ? el('p', { className: 'aviso', textContent: t.aviso })
      : k === 'ciclo' || k === 'degraus' ? el('ol', { className: 'passos' }, ...t[k].map((l) => el('li', { textContent: l.join(' ') }))) : k === 'conta' ? el('output', { className: 'conta' }) : k === 'socorro' ? el('button', { type: 'button', className: 'forte', textContent: t.abrirAjuda, onclick: abrirPainel }) : par((k.startsWith('n9') ? t.niveis[9].p : v[k[0]])[+k.at(-1)]));
  }
  function abrirFolha(titulo, ...dentro) {
    const h2 = el('h2', { id: 'folha-t', textContent: titulo, tabIndex: -1 }), corpo = el('div', { className: 'corpo', tabIndex: 0 }, ...dentro); corpo.setAttribute('role', 'group'); corpo.setAttribute('aria-labelledby', 'folha-t'); folha.setAttribute('aria-labelledby', 'folha-t');
    folha.replaceChildren(el('div', { className: 'topo' }, h2, el('button', { type: 'button', className: 'fechar', textContent: T().fechar, onclick: () => folha.close() })), corpo); contas = [...document.querySelectorAll('.conta')];
    if (!folha.open) { preso = scrollY; guia = null; soltar(); mira[0] = mira[1] = 0; alvo = passo; marcha = 0; raiz.classList.add('preso'); folha.showModal(); } h2.focus?.({ preventScroll: true }); rodar();      // a câmera para aqui até a folha fechar
  }
  function abrirPonto(n, i, daLista) {
    const [, texto, mais] = PONTOS[n][i], t = T(), fim = mais ? [el('details', {}, el('summary', { textContent: t.saberMais }), ...pecas(n, mais))] : []; if (daLista) fim.push(el('button', { type: 'button', textContent: t.voltarLista, onclick: abrirLista }));
    vistos.add(n + '.' + i); if (n === atual) pontos[i]?.b.classList.add('visto'); abrirFolha(t.pontos[n][i], ...pecas(n, texto), ...fim);
  }
  function abrirLista() { const n = atual; abrirFolha(T().explorar, el('ul', { className: 'lista' }, ...T().pontos[n].map((nome, i) => el('li', {}, el('button', { type: 'button', textContent: nome, onclick: () => abrirPonto(n, i, true) }))))); }
  $('#explorar').onclick = abrirLista;
  folha.addEventListener('close', () => { raiz.classList.remove('preso'); if (Math.abs(scrollY - preso) > 1) scrollTo(0, preso); folha.replaceChildren(); contas = [...document.querySelectorAll('.conta')]; ler(); rodar(); });
  folha.addEventListener('click', (e) => { if (e.target === folha) folha.close(); });
  folha.addEventListener('touchmove', (e) => { const c = e.target.closest?.('.corpo'); if (!c || c.scrollHeight <= c.clientHeight) e.preventDefault(); }, { passive: false });      // ler não rola a viagem

  /* ---------- rolagem ---------- */
  function medir() {
    const y = alturas.length ? posicao() : 0;
    w = innerWidth; h = Math.max(innerHeight, $('#lvh').offsetHeight); movel = Cena.ehMovel(w, h); raiz.classList.toggle('movel', movel); raiz.classList.toggle('deitado', movel && w > h);
    const d = Math.min(devicePixelRatio || 1, 1.5);
    for (const c of [canvas, canvas3, canvasM]) { c.style.width = w + 'px'; c.style.height = h + 'px'; }
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); tamanho3();
    let s = 0; alturas = passos.map((p, i) => (i ? (s += h * (p.nivel === passos[i - 1].nivel ? .75 : ESTRADA[p.nivel - 1])) : 0));
    $('#trilho').style.height = s + h + 'px';
    for (const p of passos) p.topo = p.no.offsetTop;       // no celular a cena escurece só atrás do texto
    if (y) scrollTo(0, naAltura(y)); if (folha.open) preso = scrollY;
    ler(); passo = alvo; pintar();
  }
  const pequeno = Math.min(screen.width || 9999, screen.height || 9999) < 600;      // celular
  function tamanho3() {
    const d = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt((pequeno ? .85e6 : 1.5e6) / (w * h || 1))) * nitidez;      // as imagens têm 1,6 milhão de pixels: mais que isso só pesa
    if (mu) { canvasM.width = Math.round(w * d); canvasM.height = Math.round(h * d); } if (!c3) return;
    canvas3.width = Math.round(w * d); canvas3.height = Math.round(h * d); c3.gl.viewport(0, 0, canvas3.width, canvas3.height);
  }
  function posicao() {                                   // em passos, com fração
    const y = Math.max(0, scrollY); let i = 0; while (i < alturas.length - 2 && y > alturas[i + 1]) i++;
    return i + lim((y - alturas[i]) / (alturas[i + 1] - alturas[i] || 1));
  }
  const naAltura = (p) => { const i = Math.min(alturas.length - 2, Math.floor(p)); return mix(alturas[i], alturas[i + 1], p - i); };
  function ler() {
    if (folha.open) return;                              // com um texto aberto, a câmera não anda
    const p = posicao(), i = Math.min(passos.length - 2, Math.floor(p)), f = p - i;
    // dentro de um nível a câmera anda um pouquinho; entre dois níveis ela viaja
    const pe = (k) => passos[k].nivel + (passos[k + 1]?.nivel === passos[k].nivel ? -.012 : passos[k - 1]?.nivel === passos[k].nivel ? .012 : 0), a = pe(i), b = pe(i + 1);
    alvo = lim(b - a < .5 ? mix(a, b, f) : mix(a, b, mix(f, suave(.08, .92, f), .75)), 0, PARADAS.length - 1);
    let soma = 0, peso = 0;
    passos.forEach(({ no, topo: y }, k) => {
      if (movel && k) return; const d = p - k, o = 1 - suave(.14, .32, Math.abs(d)); no.style.opacity = o.toFixed(3); no.classList.toggle('fora', o < .5); soma += y * o; peso += o;
      const meio = movel ? '0px' : '-50%'; no.style.transform = `translateY(calc(${meio} + ${quieto ? 0 : Math.round(-d * 70)}px))`;
    });
    topo = movel ? h * 1.3 : mix(h * .72, soma / (peso || 1), Math.min(1, peso));
    const n = passos[Math.round(p)].nivel;
    if (n !== atual) { atual = n; falaDita = false; raiz.classList.toggle('inicio', !n); montarPontos(n); montarAcoes(); botaoMic(); $('#hud').textContent = n ? T().niveis[n].hud : ''; respIni = T().niveis[n].respirar ? agoraS() : 0; contas = [...document.querySelectorAll('.conta')]; if (!respIni) for (const c of contas) c.textContent = ''; }
  }
  const irPara = (i) => scrollTo({ top: alturas[lim(i, 0, passos.length - 1)], behavior: quieto ? 'auto' : 'smooth' });

  /* ---------- reações: fala acalma, voz alta abre, palma interrompe ---------- */
  let caminho = 0, ouvido = null, abrindo = false, calmaVoz = 0, alta = 0, tPalma = -99, pausa = 0, falaDita = false, altaDita = -99, notaFim = 0;
  /* cada cena guarda o quanto já se acalmou, e cada nó o quanto já se soltou. O silêncio não desfaz de repente: volta bem devagar */
  const calmas = PARADAS.map(() => 0), nos = [0, 0, 0, 0], RITMO = [.2, .1, .13, .12, .13, .13, .2, .2, .2, .2]; let quietoDesde = 0, noPego = -1, nosDitos = 0, vista = null;
  const media = () => nos.reduce((a, b) => a + b) / nos.length, vozes = () => [calmas[0], Math.max(calmas[1], media() * .9), calmas[2], calmas[3], Math.max(calmas[4], calmas[5])];
  const toque = { fala: false, altaAte: 0 };
  const fases = { pulso: 0, fluxo: 3, giro: 1, coracao: 0, roda: 0, trilha: 0 };
  function dizer(txt, seg = 3.2) { $('#nota').textContent = txt; $('#nota').classList.add('ver'); notaFim = agoraS() + seg; rodar(); }
  const reacao = (tipo) => (atual > 4 ? T().reacoesVolta : T().reacoes[PARADAS[atual]])[tipo];
  /* o que dá pra fazer aqui, e o que acontece */
  function montarAcoes() { const nomes = T().acoes[ouvido ? 'voz' : matchMedia('(pointer: coarse)').matches ? 'toque' : 'mouse']; $('#acoes').replaceChildren(...['fala', 'alta', 'palma'].map((q, i) => el('li', {}, el('b', { textContent: nomes[i] }), reacao(q)))); }
  function abrirOpcoes(sim) { $('#acoes').hidden = !sim; $('#opcoes').setAttribute('aria-expanded', sim); }
  function palma() {
    const a = agoraS(); if (a - tPalma < .7 || painel.open || folha.open) return;   // no máximo uma onda a cada 0,7 s, sem piscar
    tPalma = a; dizer(reacao('palma')); rodar();
  }
  function reagir(dt) {
    const a = agoraS(), d = ouvido?.ler(), fala = (d && d.fala) || toque.fala, grita = (d && d.alta) || a < toque.altaAte;
    if (d) $('#mic').style.setProperty('--volume', (d.volume || 0).toFixed(2));
    alta = lim(alta + (grita ? dt / .35 : -dt / 1.6));
    const falou = fala && !grita, volta = a - quietoDesde > 20 ? dt / 90 : 0; if (falou) quietoDesde = a;
    if (falou && noPego < 0) calmas[atual] = lim(calmas[atual] + dt * RITMO[atual] * (d?.firme ? 1.35 : 1)); else for (const i in calmas) calmas[i] = Math.max(0, calmas[i] - volta);      // um som contínuo e confortável ajuda um pouco mais, mas não é preciso
    nos.forEach((v, i) => { const vai = suave(i * .17, .49 + i * .17, calmas[1]); nos[i] = lim(i === noPego && falou ? v + dt * .24 : v < vai ? Math.min(vai, v + dt * .3) : v - volta); });
    const meta = atual === 1 ? vozes()[1] : calmas[atual]; calmaVoz += (meta - calmaVoz) * (1 - Math.exp(-dt * 2.2)); if (Math.abs(meta - calmaVoz) < .002) calmaVoz = meta;
    const p = a - tPalma; pausa = suave(0, .22, p) * (1 - suave(2, 3.3, p)); caminho = suave(0, .7, p) * (1 - suave(3.6, 5.6, p));
    if (grita && a - altaDita > 6) { altaDita = a; dizer(reacao('alta')); }
    else if (fala && !grita && !falaDita && (calmaVoz > .06 || noPego >= 0)) { falaDita = true; dizer(reacao('fala')); }
    if (fala && !entrou && !quieto && !folha.open && atual === 0 && calmas[0] > .3) { entrou = true; guia = { de: scrollY, ate: alturas[1], t: 0 }; }      // no começo, a primeira fala já leva pra dentro
    if (guia) { guia.t += dt / 7; scrollTo(0, mix(guia.de, guia.ate, suave(0, 1, guia.t))); if (guia.t >= 1) guia = null; }
    if (atual === 1 && !nosDitos && !notaFim && media() > .97) { nosDitos = 1; dizer(T().nos.soltos, 6); }
    if (atual === 1 && !quieto && !dicaDada.has('no') && !notaFim && Math.abs(passo - 1) < .08) { dicaDada.add('no'); if (media() < .3) dizer(T().nos.dica, 6); }
    if (calmaVoz > .9 && !notaFim && atual > 0 && atual < 5 && !dicaDada.has(atual)) { dicaDada.add(atual); dizer(T().dicas[atual], 9); }
    if (notaFim && a > notaFim) { notaFim = 0; $('#nota').classList.remove('ver'); }
    return guia || fala || grita || Math.abs(meta - calmaVoz) > .001 || alta > 0 || p < 5.8 || notaFim;
  }

  /* ---------- desenho ---------- */
  function estado() {
    const i = Math.min(PARADAS.length - 2, Math.floor(passo)), rolada = suave(.05, .95, passo - 4), s = respIni ? (agoraS() - respIni) % 10 : tempo % 10;
    const ar = quieto && !respIni ? .5 : .5 - .5 * Math.cos(s / 10 * Math.PI * 2), desdePalma = agoraS() - tPalma;
    return { u: quieto ? Math.round(passo) : passo, voz: vozes().map((v) => suave(0, 1, v)), z: mix(PARADAS[i], PARADAS[i + 1], suave(.05, .95, passo - i)), calma: Math.max(rolada, calmaVoz * .4), rolada, t: tempo, ar, semZoom: quieto, dedo: dedoXY, dedoF: quieto ? 0 : dedoF * FORCAS[mov], forca: FORCAS[mov], textos: T(), alta, desdePalma, f: { ...fases, nos, caminho, pausa, alta, desdePalma, ar } };
  }
  function pintar() {
    if (!w) return; const e = estado();
    vista = null;
    if (mu) { vista = mu.viajar(w, h, { ...e, olhar, leve }); Mundo.legendar(g, w, h, vista, T(), topo, veu); }
    else { veu.style.opacity = 0; if (c3) Cena3D.sobrepor(g, w, h, c3.desenhar(w, h, { ...e, olhar, rotulos: true }), e.rolada, T(), topo); else Cena.desenhar(g, w, h, { ...e, topo }); }
    porPontos(vista);
  }
  function quadro(agora) {
    const real = (agora - ultimo) / 1000 || .016, dt = Math.min(.12, real); ultimo = agora;
    if ((mu || c3) && real < 1.5) medirRitmo(real);
    if (mu && aquece.length) mu.aquecer(w, h, aquece.shift());
    const c = Math.max(suave(.05, .95, passo - 4), calmaVoz * .85), viva = 1 - pausa, ativo = reagir(dt), F = FORCAS[mov];
    if (!quieto) {
      impulso += (lim(Math.abs(alvo - passo) * 1.6) - impulso) * (1 - Math.exp(-dt * 3));      // rolar mexe os fios, com limite
      dedoF += ((agoraS() - dedoVisto < 2.5 ? 1 : 0) - dedoF) * (1 - Math.exp(-dt * 2.5)); for (const i of [0, 1]) dedoXY[i] += (dedoAlvo[i] - dedoXY[i]) * (1 - Math.exp(-dt * 5));
      tempo += dt * mix(.5, 1, F); fases.fluxo += dt * F * mix(1, .25, c) * (1 + alta * .6 + impulso * .7); fases.giro += dt * F * (.35 + impulso * .15) * viva * mix(1, .4, c);
      fases.pulso += dt * mix(2.6, 1, c); fases.coracao += dt * mix(1.55, .95, Math.max(c, pausa * .8)); fases.roda += dt * .2 * F * viva * (1 - calmaVoz * .75); fases.trilha += dt * F * viva * (atual > 4 ? .055 : 0);
      for (const i of [0, 1]) olhar[i] += (mira[i] * F - olhar[i]) * (1 - Math.exp(-dt * 4));
    } else olhar[0] = olhar[1] = 0;
    const falta = folha.open ? 0 : alvo - passo, teto = Math.max(.4, Math.abs(falta) * .8) * dt; marcha += (lim(falta * (1 - Math.exp(-dt * 3.4)), -teto, teto) / dt - marcha) * (1 - Math.exp(-dt * 6)); passo = folha.open ? passo : quieto ? alvo : Math.abs(falta) < .0005 ? alvo : passo + marcha * dt;
    if (respIni) { const s = (agoraS() - respIni) % 10, txt = `${s < 5 ? T().resp.in : T().resp.out} ${Math.floor(s % 5) + 1}`; for (const c of contas) if (c.textContent !== txt) c.textContent = txt; }
    if (!painel.open) pintar();
    if (document.hidden || (painel.open && !ouvido) || (quieto && !ativo && !respIni && !ouvido)) { rodando = false; return; }
    requestAnimationFrame(quadro);
  }
  /* aparelho lento: primeiro menos pixels, depois menos efeitos. O 3D e o movimento continuam sempre */
  function medirRitmo(real) {
    if (mu && !carregou || aquece.length) { conta = soma0 = 0; return; }       // só vale depois que tudo carregou
    conta++; soma0 += real; if (soma0 < .7 || conta < 3) return; const q = soma0 / conta; conta = soma0 = 0; taxa = 1 / q;
    if (ajuste && q > .0315 && q < .0352 && Math.abs(q - ajuste.q) < .0012) { nitidez = ajuste.nitidez; leve = ajuste.leve; teto30 = .037; ajuste = null; tamanho3(); return; }      // preso em 30 por economia de bateria: baixar mais não ajuda
    if (q > teto30 && mu && !quieto) ajuste = { q, nitidez, leve };
    if (q > teto30 && mu && !quieto) { if (nitidez > .7) { nitidez = Math.max(.7, nitidez * Math.max(.7, Math.sqrt(.017 / q))); tamanho3(); } else if (!leve && q > .028) leve = true; else if (nitidez > .35 && q > .032) { nitidez = Math.max(.35, nitidez * Math.max(.7, Math.sqrt(.02 / q))); tamanho3(); } }
    if (info) info.textContent = `${mu ? '3D' : c3 ? 'imagens em relevo' : 'desenho'} | ${taxa.toFixed(0)} quadros/s | ${(mu ? canvasM : c3 ? canvas3 : canvas).width}x${(mu ? canvasM : c3 ? canvas3 : canvas).height} | nitidez ${nitidez.toFixed(2)}${leve ? ' leve' : ''} | movimento ${T().movimento[1][mov]} | ${placa()}`;
  }
  function placa() { try { const g3 = (mu || c3).gl, e = g3.getExtension('WEBGL_debug_renderer_info'); return e ? g3.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; } catch { return '?'; } }
  function mostrarInfo() { if (info) { info.remove(); info = null; } else { info = el('p', { id: 'info', textContent: '...' }); document.body.append(info); rodar(); } }
  function rodar() { if (!rodando) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } }

  /* ---------- microfone: um toque só, porque o navegador exige ---------- */
  function botaoMic() {
    const b = $('#mic'); b.querySelector('span').textContent = ouvido ? T().voz.ouvindo : atual > 0 ? T().voz.ligar : T().voz.comecar;
    b.setAttribute('aria-pressed', !!ouvido); b.setAttribute('aria-label', ouvido ? T().voz.desligar : T().voz.ligar); if (!ouvido) b.style.removeProperty('--volume');
  }
  async function alternarMic() {
    if (abrindo) return;
    if (ouvido) { ouvido.fechar(); ouvido = null; }
    else { abrindo = true; try { ouvido = await abrirOuvido(palma); ouvido.aoCair(() => { if (ouvido) { ouvido = null; botaoMic(); } }); dizer(T().voz.dica, 7); abrirOpcoes(false); } catch { dizer(T().voz.nao, 8); } finally { abrindo = false; } }
    botaoMic(); montarAcoes(); rodar();
  }
  $('#mic').onclick = alternarMic;

  /* ---------- sem microfone: toque = palma, dois toques = voz alta, segurar = fala ---------- */
  let dedo = null, espera = 0;
  const tocou = (x, y) => { dedoAlvo[0] = x / w; dedoAlvo[1] = y / h; if (dedoF < .05) { dedoXY[0] = dedoAlvo[0]; dedoXY[1] = dedoAlvo[1]; } dedoVisto = agoraS(); };
  const naCena = (e) => !e.target.closest?.('button,select,a,dialog,input');
  const soltar = () => { clearTimeout(dedo?.seg); toque.fala = false; dedo = null; noPego = -1; };
  addEventListener('pointerdown', (e) => {
    if (!naCena(e) || painel.open || folha.open || e.button) return;
    dedo = { x: e.clientX, y: e.clientY, t: agoraS(), seg: setTimeout(() => { noPego = vista?.nos && atual === 1 ? vista.nos.reduce((m, p, i) => { const l = p ? Math.hypot(p[0] - e.clientX, p[1] - e.clientY) : 1e9; return l < Math.max(70, p?.[2] * 1.25) && l < m[1] ? [i, l] : m; }, [-1, 1e9])[0] : -1; toque.fala = true; rodar(); }, 380) };
  });
  addEventListener('pointerup', (e) => {
    if (!dedo) return; const curto = agoraS() - dedo.t < .32 && Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y) < 12; soltar(); if (!curto) return;
    if (espera) { clearTimeout(espera); espera = 0; toque.altaAte = agoraS() + 1.4; rodar(); } else espera = setTimeout(() => { espera = 0; palma(); }, 280);
  });
  addEventListener('pointercancel', soltar); addEventListener('blur', soltar);
  addEventListener('contextmenu', (e) => { if (naCena(e) && e.pointerType === 'touch') e.preventDefault(); });
  addEventListener('pointermove', (e) => {
    if (dedo && Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y) > 14) soltar();
    if (e.pointerType === 'mouse') { tocou(e.clientX, e.clientY); mira[0] = e.clientX / w * 2 - 1; mira[1] = e.clientY / h * 2 - 1; }
  }, { passive: true });
  for (const n of ['touchstart', 'touchmove']) addEventListener(n, (e) => { if (e.touches[0]) { tocou(e.touches[0].clientX, e.touches[0].clientY); mira[0] = (e.touches[0].clientX / w * 2 - 1) * .9; mira[1] = (e.touches[0].clientY / h * 2 - 1) * .5; } }, { passive: true });   // vale também enquanto o dedo rola
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { mira[0] = mira[1] = 0; }, { passive: true });
  addEventListener('keydown', (e) => {
    if (!naCena(e) || painel.open || folha.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') irPara(Math.round(posicao()) + 1); if (e.key === 'ArrowLeft') irPara(Math.round(posicao()) - 1);
    if (e.repeat) return;
    if (e.key === 'Escape') abrirOpcoes(false);
    if (e.key.toLowerCase() === 'i') mostrarInfo();
    if (e.key.toLowerCase() === 'p') { mudarMov(mov ? 0 : movAntes, false); dizer(T().movimento[mov ? 4 : 3]); }
    if (e.key === '1') { toque.fala = true; rodar(); } if (e.key === '2') { toque.altaAte = agoraS() + 1.4; rodar(); } if (e.key === '3') palma();
  });
  addEventListener('keyup', (e) => { if (e.key === '1') toque.fala = false; });

  /* ---------- o resto ---------- */
  $('#opcoes').onclick = () => abrirOpcoes($('#acoes').hidden); for (const n of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(n, (e) => { if (e.key !== '1') guia = null; }, { passive: true });
  navigator.permissions?.query?.({ name: 'microphone' }).then((p) => { if (p.state === 'granted') addEventListener('pointerup', (e) => { if (!ouvido && !abrindo && !e.target.closest?.('#mic')) alternarMic(); }, { once: true }); }).catch(() => {});      // quem já deixou não precisa procurar o botão
  $('#abrir').onclick = abrirPainel; $('#mexer').onclick = () => { mudarMov(2); dizer(T().movimento[4]); };
  painel.addEventListener('close', () => { pintar(); rodar(); });
  painel.addEventListener('click', (e) => { if (e.target === painel) painel.close(); });
  $('#idioma').onchange = (e) => { lingua = e.target.value; guarda.por('lingua', lingua); montar(); };
  canvas3.addEventListener('webglcontextlost', () => { c3 = null; canvas3.hidden = true; pintar(); rodar(); });
  canvasM.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (mu) { mu = null; carregou = false; canvasM.hidden = true; pintar(); rodar(); } });
  canvasM.addEventListener('webglcontextrestored', () => { try { mu = Mundo.criar(canvasM); } catch {} if (mu) { canvasM.hidden = false; tamanho3(); abrirMundo(); } });      // o celular solta o 3D quando a pessoa troca de aplicativo; na volta ele se refaz
  addEventListener('scroll', () => { ler(); rodar(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && ouvido) alternarMic(); else if (!document.hidden) rodar(); });
  let larg = innerWidth;                                 // no celular a barra do navegador muda só a altura
  addEventListener('resize', () => { if (innerWidth !== larg || !pequeno) { larg = innerWidth; medir(); } else { for (const p of passos) p.topo = p.no.offsetTop; ler(); rodar(); } });

  function usaImagens() {                                // a versão mais leve: as dez imagens em relevo
    mu = null; canvasM.hidden = true; 
    try { c3 = Cena3D.criar(canvas3); } catch (e) { console.warn(e); } if (!c3) return pintar();
    canvas3.hidden = false; tamanho3(); let falta = 1; const monta = () => { if (c3 && falta < 5) { c3.preparar(falta++); setTimeout(monta, 150); } }; setTimeout(monta, 500);
    c3.carregarImagens(IMAGENS, () => { pintar(); rodar(); }); pintar(); rodar();
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';      // a viagem começa sempre pela cabeça ansiosa
  montar(); scrollTo(0, 0); rodar(); if (/[?&]info/.test(location.search)) mostrarInfo(); canvas3.classList.add('ver');
  function abrirMundo() { const este = mu; mu.carregarFotos('imagens/', () => { if (mu !== este) return; canvasM.classList.add('ver'); pintar(); rodar(); }, pequeno).then(() => { if (mu !== este) return; carregou = true; aquece = [0, .4, .8, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9]; rodar(); }).catch((e) => { if (mu !== este) return; console.warn('Imagens não carregaram', e); usaImagens(); }); }
  if (mu) abrirMundo();
  else if (/[?&]imagens/.test(location.search)) usaImagens();
}
