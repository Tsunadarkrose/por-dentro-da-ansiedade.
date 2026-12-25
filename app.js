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

  const pequeno = Math.min(screen.width || 9999, screen.height || 9999) < 600, celular = pequeno || matchMedia('(pointer: coarse)').matches;      // celular; celular ou tablet
  const fraco = (navigator.deviceMemory || 8) <= 3 || (navigator.hardwareConcurrency || 8) <= 4; let enxuto = (navigator.deviceMemory || 8) <= 3;
  let mu = null, c3 = null, nitidez = 1, leve = false, conta = 0, soma0 = 0, taxa = 0, carregou = false, ajuste = null, teto30 = .024, aquece = [], info = null;
  const veu = el('div', { id: 'veu' }); canvas.before(veu);
  if (!/[?&]imagens/.test(location.search)) try { mu = Mundo.criar(canvasM, null, { celular }); } catch (e) { console.warn('Mundo 3D indisponível', e); }
  canvasM.hidden = !mu; canvas3.hidden = true;
  let lingua = TEXTOS[guarda.ler('lingua')] ? guarda.ler('lingua') : TEXTOS[nav[0]] ? nav[0] : 'pt';
  let pais = PAISES[guarda.ler('pais')] ? guarda.ler('pais') : PAISES[(nav[1] || '').toUpperCase()] ? nav[1].toUpperCase() : 'XX';      // sem região no navegador, a pessoa escolhe: língua não é país
  const FORCAS = [0, .45, 1];                            // movimento: parado, suave, completo
  let mov = guarda.ler('ritmo') in FORCAS ? +guarda.ler('ritmo') : matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2, quieto = !mov, movAntes = mov || 2;
  let w = 0, h = 0, passo = 0, alvo = 0, tempo = 3, ultimo = 0, atual = -1, rodando = false;
  let passos = [], alturas = [], altos = [], topo = 0;                         // cada passo é um texto na tela: {nivel, no}
  const olhar = [0, 0], mira = [0, 0], dedoXY = [.5, .5], dedoAlvo = [.5, .5];
  let marcha = 0, guia = null, entrou = false; let dedoF = 0, dedoVisto = -99, impulso = 0;
  const T = () => TEXTOS[lingua], agoraS = () => performance.now() / 1000;
  const pars = (l) => l.map((t) => el('p', { textContent: t }));

  /* ---------- texto na tela ---------- */
  function montar() {
    const t = T(); document.documentElement.lang = t.lang; document.title = t.titulo; passos = [];
    const botoes = (nomes, faz) => el('p', { className: 'botoes' }, ...nomes.map((nome, i) => el('button', { type: 'button', textContent: nome, onclick: faz[i] })));
    t.niveis.forEach((n, i) => {                         // sozinha, a cena mostra só uma frase e uma pista. O resto mora nos dois pontos de luz
      const a = el('article', { id: 'cena-' + n.id }, el(i ? 'h2' : 'h1', { textContent: i ? n.nome : t.titulo }), el('p', { className: 'frase', textContent: n.frase }));
      if (n.pista) a.append(el('p', { className: 'pista', textContent: n.pista }));
      if (n.id === '2A' || n.id === '2B') a.append(botoes(t.noOp, [() => soltarNo(), () => { observa = agoraS() + 14; dizer(t.obs, 4); }]));
      if (!i) a.append(el('p', { className: 'rola', textContent: t.role }), el('p', { className: 'aviso', textContent: t.aviso }), el('p', { className: 'credito', textContent: t.credito }));
      if (n.id === '5A') a.append(botoes(t.alarmeOp, [() => irPara(atual + 1), pausar, () => { mudarMov(1); dizer(t.suave); }]));
      if (n.id === '1B') a.append(botoes(t.fimOp, [() => irPara(0), abrirPainel, encerrar]));
      passos.push({ nivel: i, no: a });
    });
    $('#viagem').replaceChildren(...passos.map((p) => p.no));
    $('#idioma').replaceChildren(...Object.entries(TEXTOS).map(([k, v]) => el('option', { value: k, textContent: v.nome, selected: k === lingua })));
    $('#idioma').setAttribute('aria-label', t.idioma); $('#abrir').textContent = t.painel; $('#mexer').textContent = t.movimento[5]; $('#opcoes span').textContent = t.opcoes; $('#mexer').hidden = !quieto; rotuloPausa(); $('#explorar').textContent = t.explorar;
    if (folha.open) folha.close(); botaoMic(); montarPainel(); atual = -1; medir();
  }
  /* o convite pra entrar: no celular, um só, com os dois gestos que funcionam */
  function convite() { const r = document.querySelector('.rola'); if (r) r.textContent = movel && celular ? T().pinca[0] : T().role; $('#semvoz').textContent = T().noOp[0]; $('#mais').setAttribute('aria-label', T().zoom[0]); $('#menos').setAttribute('aria-label', T().zoom[1]); }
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
    ajuda.append(el('h3', { className: 'apoio', textContent: t.apoio }), el('ul', {}, ...itens), el('p', { className: 'aviso', textContent: t.aviso }));
    painel.setAttribute('aria-label', t.painel);
    painel.replaceChildren(el('button', { type: 'button', className: 'fechar', textContent: t.fechar, onclick: () => painel.close() }), ajuda,
      el('section', { id: 'som' }, el('h2', { textContent: t.hSom }), el('dl', {}, ...t.som.map(([a, b, c]) => el('div', {}, el('dt', {}, a, el('small', { textContent: t.ou + ' ' + b })), el('dd', { textContent: c })))), ...pars([t.somNota]),
        el('fieldset', { id: 'mover' }, el('legend', { textContent: t.movimento[0] }), ...t.movimento[1].map((nome, i) => el('label', {}, el('input', { type: 'radio', name: 'mov', value: i, checked: i === mov, onchange: () => mudarMov(i) }), nome))), el('p', { textContent: t.movimento[2] })),
      el('section', { id: 'psi' }, el('h2', { textContent: t.hPsi }), ...pars(t.psi)),
      el('section', { id: 'fontes' }, el('h2', { textContent: t.hFontes }), ...pars([t.padrao, t.fontes, t.livros]),
        el('ol', {}, ...FONTES.map(([quem, que, url]) => el('li', {}, quem + '. ', url ? el('a', { href: url, target: '_blank', rel: 'noopener', textContent: que }) : que)))));
  }
  function mudarMov(i, guardar = true) { mov = i; raiz.classList.toggle('parado', !i); if (i) movAntes = i; quieto = !i; if (guardar) guarda.por('ritmo', i); $('#mexer').hidden = !quieto; rotuloPausa(); const r = painel.querySelector(`input[name=mov][value="${i}"]`); if (r) r.checked = true; ler(); pintar(); rodar(); }
  function abrirPainel() { if (folha.open) folha.close(); painel.showModal(); painel.scrollTop = 0; }
  function pausar() { mudarMov(mov ? 0 : movAntes, false); dizer(T().movimento[mov ? 4 : 3]); }
  function rotuloPausa() { const nome = T().nav[mov ? 2 : 3]; for (const b of document.querySelectorAll('#cena-5A .botoes button:nth-child(2), #acoes .pausa')) b.textContent = nome; }
  function encerrar() { guia = null; soltar(); if (ouvido) { ouvido.fechar(); ouvido = null; botaoMic(); montarAcoes(); } somLigado = false; ajustarSom(); mudarMov(0, false); dizer(T().fim, 14); }

  /* ---------- círculos numerados: os textos moram neles. O número guia a leitura, do 1 em diante, e depois vem a próxima cena ---------- */
  const raiz = document.documentElement, vistos = new Set(); let movel = false, pontos = [], preso = 0, depois = null;
  raiz.classList.toggle('parado', quieto);
  const praticaDe = (n) => T().praticas[T().niveis[n].id];
  /* os círculos de uma cena, na ordem de leitura: as dúvidas (só nos nós), as duas explicações e a prática (só em três cenas) */
  function circulos(n) {
    const c = T().niveis[n], l = c.pontos.map(([nome], i) => ({ nome, lugar: PONTOS[n][i], abre: (k, daLista) => abrirTexto(n, k, i, daLista) }));
    if (c.id === '2A') l.unshift({ nome: T().duvidas[0], lugar: DUVIDAS, abre: (k, daLista) => abrirDuvidas(n, k, daLista) });
    if (!n && movel) l.push({ nome: T().titulo, lugar: APRESENTACAO, abre: (k, daLista) => abrirApresentacao(n, k, daLista) });      // no celular, a apresentação e o aviso moram no terceiro círculo
    if (PRATICAS[c.id]) l.push({ nome: praticaDe(n)[0], lugar: PRATICAS[c.id], pratica: true, abre: (k, daLista) => abrirPratica(n, k, daLista) });
    return l;
  }
  function abrirPonto(n, k, daLista) { vistos.add(n + '.' + k); if (n === atual) marcar(); circulos(n)[k].abre(k, daLista); }
  function marcar() { const vez = pontos.findIndex((_, k) => !vistos.has(atual + '.' + k)); pontos.forEach(({ b }, k) => { b.classList.toggle('visto', vistos.has(atual + '.' + k)); b.classList.toggle('agora', k === vez); }); }
  /* no fim de cada texto, o próximo número. No último, a próxima cena */
  function seguir(n, k, forte = true) {
    const t = T(), l = circulos(n), className = forte ? 'forte' : '';
    if (k < l.length - 1) return [el('button', { type: 'button', className, textContent: `${t.seguinte} ${k + 2}`, onclick: () => abrirPonto(n, k + 1) })];
    if (n < 9 && movel && celular) return [el('button', { type: 'button', className, textContent: t.praticas.voltar, onclick: () => { depois = () => mostrarDedos(6); folha.close(); } })];      // no celular quem leva adiante é a pinça
    return n < 9 ? [el('button', { type: 'button', className, textContent: t.nav[1], onclick: () => { depois = () => irPara(n + 1); folha.close(); } })] : [];
  }
  function montarPontos(n) {
    pontos = circulos(n).map(({ nome, lugar, pratica }, k) => { const b = el('button', { type: 'button', className: 'ponto' + (pratica ? ' pratica' : ''), onclick: () => abrirPonto(n, k) }, el('b', { textContent: k + 1 }), el('span', { textContent: nome })); b.setAttribute('aria-label', `${k + 1}. ${nome}`); b.hidden = true; return { b, lugar }; });
    $('#pontos').replaceChildren(...pontos.map((p) => p.b)); marcar();
  }
  /* cada ponto fica preso a um lugar da ilustração: anda junto quando a câmera gira */
  function porPontos(q) {
    const n = atual, esq0 = movel ? 30 : w * .36, embaixo = movel && w < h && !(n % 9), teto = movel && w < h && !embaixo ? altos[n] + 104 : 92, chao = !movel ? h - 120 : embaixo ? h - (n ? altos[n] + 196 : 215) : h - (w > h ? 84 : 176), k = PARADAS[n] + 1, perto = 1 - suave(.1, .3, Math.abs(passo - n)), a = q ? (q.k === k ? suave(.75, .97, q.rep) : 0) * perto : perto, postos = [];
    for (const { b, lugar: [x, y, d] } of pontos) {
      const p = a > .02 && (q ? q.naFoto(k, x, y, d || Mundo.distPista(y)) : [w * ((movel ? .5 : .64) + (x - .5) * (w > h ? .7 : 1.5)), h * (.44 + (y - .47) * .7)]); b.hidden = !p || a < .3; if (b.hidden) continue;
      let X = lim(p[0], movel && w > h ? w * .5 : esq0, w - (movel ? 74 : 30)), Y = lim(p[1], Math.min(teto, chao), chao); for (const o of postos) if (Math.abs(o[0] - X) < 50 && Math.abs(o[1] - Y) < 50) Y = o[1] + (Y < o[1] ? -50 : 50); postos.push([X, Y, b]);
      b.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`; b.style.opacity = a.toFixed(2);
    }
    // o nome vai pro lado em que cabe, sem cobrir outro ponto nem outro nome
    const feitos = []; for (const [X, Y, b] of postos) { if (!b.classList.contains('agora')) { b.classList.toggle('esq', X > w * .52); b.classList.remove('pe', 'topo'); b.classList.add('mudo'); continue; } const lw = b.lastChild.textContent.length * (movel ? 7.7 : 8.4) + 24, cabe = [X > w * .52, X <= w * .52].map((esq) => { const de = esq ? X - 18 - lw : X + 18, r = [de, Y - 15, de + lw, Y + 15]; return de > (!movel ? w * .33 : w < h ? 4 : w * (n ? .41 : .455)) && de + lw < w - 4 && !postos.some((o) => o[2] !== b && o[0] > r[0] - 14 && o[0] < r[2] + 14 && Math.abs(o[1] - Y) < 26) && !feitos.some((q) => q[0] < r[2] && q[2] > r[0] && q[1] < r[3] && q[3] > r[1]) ? [esq, r] : null; }).find(Boolean); b.classList.remove('mudo'); b.classList.toggle('esq', !!cabe?.[0]);
      const perto = (sinal) => postos.some((q) => q[2] !== b && Math.abs(q[0] - X) < lw / 2 + 20 && Math.abs(q[1] - Y - sinal * 34) < 32), pe = cabe ? 0 : perto(1) ? -1 : 1;      // sem lugar do lado, o nome vai embaixo ou em cima
      b.classList.toggle('pe', pe > 0); b.classList.toggle('topo', pe < 0); if (pe) b.style.setProperty('--dx', `${(lim(X, lw / 2 + 6, w - lw / 2 - 6) - X).toFixed(0)}px`); if (cabe) feitos.push(cabe[1]); }
  }
  function abrirFolha(titulo, conta, ...dentro) {
    folha.classList.remove('pratica');
    const h2 = el('h2', { id: 'folha-t', textContent: titulo, tabIndex: -1 }), corpo = el('div', { className: 'corpo', tabIndex: 0 }, ...dentro); corpo.setAttribute('role', 'group'); corpo.setAttribute('aria-labelledby', 'folha-t'); folha.setAttribute('aria-labelledby', 'folha-t');
    folha.replaceChildren(el('div', { className: 'topo' }, ...(conta ? [el('b', { className: 'conta', textContent: conta[0], title: `${conta[0]} ${T().de} ${conta[1]}` })] : []), h2, el('button', { type: 'button', className: 'fechar', textContent: T().fechar, onclick: () => folha.close() })), corpo);
    if (!folha.open) { preso = scrollY; guia = null; soltar(); mira[0] = mira[1] = 0; alvo = passo; marcha = 0; raiz.classList.add('preso'); folha.showModal(); } h2.focus?.({ preventScroll: true }); rodar();      // a câmera para aqui até a folha fechar
  }
  const contagem = (n, k) => [k + 1, circulos(n).length], daListaB = (sim) => (sim ? [el('button', { type: 'button', textContent: T().voltarLista, onclick: abrirLista })] : []);
  function abrirTexto(n, k, i, daLista) {
    const t = T(), c = t.niveis[n], socorro = i === 1 && (c.id === '5A' || c.id === '1B'), fim = c.id === '3A' && !i ? [el('p', { className: 'aviso', textContent: t.corpoAviso })] : [];
    abrirFolha(c.pontos[i][0], contagem(n, k), ...pars([c.pontos[i][1]]), ...fim, el('p', { className: 'botoes' }, ...(socorro ? [el('button', { type: 'button', className: 'forte', textContent: t.abrirAjuda, onclick: abrirPainel })] : []), ...seguir(n, k, !socorro), ...daListaB(daLista)));
  }
  function abrirApresentacao(n, k, daLista) { const t = T(); abrirFolha(t.titulo, contagem(n, k), ...pars([t.niveis[0].frase, t.aviso]), el('p', { className: 'botoes' }, ...seguir(n, k), ...daListaB(daLista))); }
  /* todas as dúvidas juntas num círculo só, uma por linha: nada voa pela tela */
  function abrirDuvidas(n, k, daLista) {
    const t = T(), [nome, antes, depoisD] = t.duvidas;
    abrirFolha(nome, contagem(n, k), ...pars([antes]), el('ul', { className: 'duvidas' }, ...t.frases.map((f) => el('li', { textContent: f }))), ...pars([depoisD]), el('p', { className: 'botoes' }, ...seguir(n, k), ...daListaB(daLista)));
  }
  /* prática: a imagem fica parada até a pessoa tocar em Experimentar. A demonstração dura oito segundos e não toca nada sozinha */
  function abrirPratica(n, k, daLista) {
    const t = T(), p = t.praticas, id = t.niveis[n].id, [nome, convite, outro, descricao] = p[id], arq = { '3A': 'apoio', '5B': 'respiracao', '4B': 'presente' }[id]; 
    const img = (nomeArq, className, alt = '') => el('img', { src: `imagens/praticas/${nomeArq}.webp`, className, alt, width: 1040, height: 585, decoding: 'async' }), cena = el('div', { className: 'demo ' + arq }, img(id === '4B' ? 'presente' : arq, '', descricao));
    const botao = el('button', { type: 'button', className: 'forte', textContent: p.experimentar, onclick: () => {
      if (cena.classList.contains('toca')) { cena.classList.toggle('segura'); botao.textContent = cena.classList.contains('segura') ? p.experimentar : p.pausar; return; }
      if (cena.children.length < 2) cena.append(...(id === '4B' ? [img('presente-fundo', 'fundo'), ...[1, 2, 3].map((k) => img('presente', 'forma f' + k))] : id === '5B' ? [img(arq, 'peito'), el('i', { className: 'luz' })] : ['banco', 'pes', 'ombros'].map((c) => el('i', { className: 'luz ' + c }))));
      cena.classList.add('toca'); botao.textContent = p.pausar; } });
    cena.addEventListener('animationend', (e) => { if (e.target === cena) { cena.classList.remove('toca', 'segura'); botao.textContent = p.denovo; } });
    const acoes = el('p', { className: 'botoes' }, ...(quieto ? [] : [botao]), ...seguir(n, k, quieto), ...(movel && celular && k === circulos(n).length - 1 ? [] : [el('button', { type: 'button', textContent: p.voltar, onclick: () => folha.close() })]), ...daListaB(daLista));
    abrirFolha(nome, contagem(n, k), cena, ...pars([convite, outro]), acoes, el('p', { className: 'aviso', textContent: p.cuidado })); folha.classList.add('pratica');
  }
  function abrirLista() { const n = atual; abrirFolha(T().explorar, null, el('ul', { className: 'lista' }, ...circulos(n).map(({ nome }, k) => el('li', {}, el('button', { type: 'button', textContent: `${k + 1}. ${nome}`, onclick: () => abrirPonto(n, k, true) }))))); }
  $('#explorar').onclick = abrirLista;
  folha.addEventListener('close', () => { raiz.classList.remove('preso'); if (Math.abs(scrollY - preso) > 1) scrollTo(0, preso); folha.replaceChildren(); ler(); rodar(); const f = depois; depois = null; f?.(); });
  folha.addEventListener('click', (e) => { if (e.target === folha) folha.close(); });
  folha.addEventListener('touchmove', (e) => { if (e.touches.length > 1) return; const c = e.target.closest?.('.corpo'); if (!c || c.scrollHeight <= c.clientHeight) e.preventDefault(); }, { passive: false });      // ler não rola a viagem

  /* ---------- rolagem ---------- */
  function medir() {
    const y = alturas.length ? posicao() : 0;
    w = innerWidth; h = Math.max(innerHeight, $('#lvh').offsetHeight); { const era = movel; movel = Cena.ehMovel(w, h); if (era !== movel) atual = -1; } convite(); travar(); raiz.classList.toggle('movel', movel); raiz.classList.toggle('deitado', movel && w > h);
    const d = Math.min(devicePixelRatio || 1, 1.5);
    for (const c of [canvas, canvas3, canvasM]) { c.style.width = w + 'px'; c.style.height = h + 'px'; }
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); tamanho3();
    let s = 0; alturas = passos.map((p, i) => (i ? (s += h * (p.nivel === passos[i - 1].nivel ? .75 : ESTRADA[p.nivel - 1])) : 0));
    $('#trilho').style.height = s + h + 'px';
    altos = passos.map((p) => p.no.offsetHeight); for (const p of passos) p.topo = p.no.offsetTop;       // no celular a cena escurece só atrás do texto
    if (y) scrollTo(0, naAltura(y)); if (folha.open) preso = scrollY;
    ler(); passo = alvo; pintar();
  }
  function tamanho3() {
    const d = Math.min(devicePixelRatio || 1, celular ? 2.3 : 1.75, Math.sqrt((celular ? 1.75e6 : 1.5e6) / (w * h || 1))) * (celular ? 1 : nitidez);      // as imagens têm 1,6 milhão de pixels: mais que isso só pesa
    if (mu) { canvasM.width = Math.round(w * d); canvasM.height = Math.round(h * d); } if (!c3) return;
    canvas3.width = Math.round(w * d); canvas3.height = Math.round(h * d); c3.gl.viewport(0, 0, canvas3.width, canvas3.height);
  }
  function posicao() {                                   // em passos, com fração
    const y = Math.max(0, scrollY); let i = 0; while (i < alturas.length - 2 && y > alturas[i + 1]) i++;
    return i + lim((y - alturas[i]) / (alturas[i + 1] - alturas[i] || 1));
  }
  const naAltura = (p) => { const i = Math.min(alturas.length - 2, Math.floor(p)); return mix(alturas[i], alturas[i + 1], p - i); };
  const curva = (f) => mix(f, suave(.08, .92, f), .75);
  /* pinça: abrir os dedos entra mais fundo, fechar volta. A câmera acompanha os dedos o tempo todo, vários gestos somam e dá pra parar no meio do caminho.
     fundo: onde a câmera deve estar. A rolagem vai junto, então um dedo continua de onde a pinça parou */
  let pinca = null, embalo = null, fimPinca = -99, fundo = 0;
  function irAoFundo(v) {
    fundo = lim(v, 0, PARADAS.length - 1); const i = Math.min(PARADAS.length - 2, Math.floor(fundo)), q = fundo - i; let a = 0, b = 1; for (let k = 0; k < 22; k++) { const m = (a + b) / 2; if (curva(m) < q) a = m; else b = m; }
    scrollTo(0, naAltura(i + (a + b) / 2)); ler(); rodar();
  }
  const abertura = (t) => Math.max(24, Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY));
  const podePinca = (e) => movel && !painel.open && !folha.open && !e.target.closest?.('dialog,#acoes');
  function comecarPinca(e) { guia = embalo = null; soltar(); clearTimeout(espera); espera = 0; mira[0] = mira[1] = 0; fundo = alvo; pinca = { d: abertura(e.touches), y: scrollY, v: 0, t: agoraS() }; abrirOpcoes(false); esconderDedos(); }
  function moverPinca(e) {
    const d = abertura(e.touches), a = agoraS(), anda = Math.log2(d / pinca.d) * .34, dt = Math.max(.004, a - pinca.t); if (Math.abs(scrollY - pinca.y) > 3) fundo = alvo;
    pinca.v = mix(pinca.v, anda / dt, Math.min(1, dt * 14)); pinca.d = d; pinca.t = a; irAoFundo(fundo + anda); pinca.y = scrollY;
  }
  /* ao soltar, a câmera desliza um pouco e para. Perto de uma cena, ela se ajeita nela; no meio do túnel, fica onde está */
  function acabarPinca() { const v = agoraS() - pinca.t < .09 ? pinca.v : 0; pinca = null; fimPinca = agoraS(); let ate = lim(fundo + lim(v * .16, -.16, .16), 0, PARADAS.length - 1); if (Math.abs(ate - Math.round(ate)) < .1) ate = Math.round(ate); if (Math.abs(ate - fundo) > .002) { embalo = { ate }; rodar(); } }
  function deslizar(dt) { const f = embalo.ate - fundo; if (folha.open || painel.open) { embalo = null; return; } if (Math.abs(f) < .002) { const p = embalo.ate; embalo = null; irAoFundo(p); } else if (embalo.lento) irAoFundo(fundo + lim(Math.sign(f) * .3 * dt * Math.min(1, (Math.abs(f) + .03) / .16), -Math.abs(f), Math.abs(f))); else irAoFundo(fundo + f * (1 - Math.exp(-dt * 5))); }
  function viajarAte(i) { guia = null; fundo = alvo; embalo = { ate: i, lento: true }; rodar(); }      // devagar, e qualquer toque para
  function ler() {
    if (folha.open) return;                              // com um texto aberto, a câmera não anda
    const p = posicao(), i = Math.min(passos.length - 2, Math.floor(p)), f = p - i;
    // dentro de um nível a câmera anda um pouquinho; entre dois níveis ela viaja
    const pe = (k) => passos[k].nivel + (passos[k + 1]?.nivel === passos[k].nivel ? -.012 : passos[k - 1]?.nivel === passos[k].nivel ? .012 : 0), a = pe(i), b = pe(i + 1);
    alvo = lim(b - a < .5 ? mix(a, b, f) : mix(a, b, curva(f)), 0, PARADAS.length - 1);
    let soma = 0, peso = 0;
    passos.forEach(({ no, topo: y }, k) => {
      const d = movel ? alvo - k : p - k, o = movel ? 1 - suave(.1, .24, Math.abs(d)) : 1 - suave(.14, .32, Math.abs(d)); soma += y * o; peso += o; const chave = o.toFixed(3) + (o ? d.toFixed(3) : '') + movel + quieto; if (no.chave === chave) return; no.chave = chave; no.style.opacity = o.toFixed(3); no.classList.toggle('fora', o < .5);
      const meio = movel ? '0px' : '-50%'; no.style.transform = `translateY(calc(${meio} + ${quieto ? 0 : Math.round(-d * (movel ? 30 : 70))}px))`;
    });
    topo = movel ? h * 1.3 : mix(h * .72, soma / (peso || 1), Math.min(1, peso));
    const n = passos[Math.round(p)].nivel;
    if (n !== atual) { atual = n; falaDita = false; raiz.classList.toggle('inicio', !n); montarPontos(n); montarAcoes(); botaoMic(); $('#hud').textContent = n ? T().niveis[n].nome : ''; }
  }
  const irPara = (i) => movel && celular && !quieto && Math.abs(i - alvo) < 1.6 && i >= 0 && i < 10 ? viajarAte(i) : scrollTo({ top: alturas[lim(i, 0, passos.length - 1)], behavior: quieto ? 'auto' : 'smooth' });

  /* ---------- reações: fala acalma, voz alta abre, palma interrompe ---------- */
  let ouvido = null, abrindo = false, calmaVoz = 0, alta = 0, tPalma = -99, pausa = 0, falaDita = false, altaDita = -99, notaFim = 0;
  /* cada cena guarda o quanto já respondeu, e cada nó o quanto já se soltou. O silêncio não desfaz nada.
     Na ida só os nós se soltam: o redemoinho em volta continua tenso até o alarme */
  const vel = [0, 0, 0, 0], puxao = [0, 0, 0, 0], vivo = [0, 0, 0, 0];      // de cada nó: a velocidade, o quanto um toque ainda vai soltar e o brilho de quem está sendo desatado
  const calmas = PARADAS.map(() => 0), lacos = [0, 0, 0, 0], soltos = [0, 0, 0, 0], RITMO = [.2, .1, .13, .12, .13, .13, .16, .13, .1, .2]; let fraseDita = false, observa = 0, tensa = 0, tForte = 0, noPego = -1, vez = -1, nosDitos = 0, vista = null;
  const vozes = () => movel ? [calmas[0] * .5, Math.max(...lacos) * .16, calmas[2] * .66, Math.max(calmas[3], trechos.size / 4) * .5, 0] : [calmas[0] * .2, Math.max(...lacos) * .16, calmas[2] * .38, calmas[3] * .4, 0], passou = (n) => suave(.12, .5, passo - n);      // seguir em frente também resolve a cena
  const toque = { fala: false, altaAte: 0 };
  /* no celular, cada cena tem um momento: a voz (ou o dedo) da pessoa faz alguma coisa por quem está na cena, e o anel em volta do microfone mostra o quanto já andou.
     Nada disso é obrigatório, nem mede ninguém */
  const trechos = new Set(), prontos = new Set(); let feitoAnel = -1, pedidoTxt = '', chegou = 0, falaTrecho = 0;
  const andou = (n) => n === 1 ? Math.max(...lacos) : n === 3 ? trechos.size / 4 : n === 8 ? soltos.reduce((x, y) => x + y) / 4 : calmas[n];
  function momento(dt, falou) {
    if (!movel || !celular) return; const a = agoraS(), n = atual, perto = Math.abs(passo - n) < .12 && !folha.open && !painel.open;
    if (n === 3 && falou && perto) { falaTrecho += dt; if (falaTrecho > 1.5) { falaTrecho = 0; acenderTrecho(); } }
    const v = Math.min(1, andou(n)), l = soVoz() ? nosDaqui() : null, r = Math.round((l ? (vez >= 0 ? l[vez] : 0) : v) * 100); if (r !== feitoAnel) { feitoAnel = r; $('#mic').style.setProperty('--feito', 100 - r); $('#mic').classList.toggle('pronto', r >= 98); }
    if (perto) chegou = chegou || a; else chegou = 0;
    if (perto && v > .97 && !prontos.has(n)) { prontos.add(n); dizer(T().feito[n], 5.5); if (n < 9) setTimeout(() => { if (atual === n && !pinca && !embalo) mostrarDedos(7); }, 5600); }
    const d = ouvido?.det, txt = l && perto && !(notaFim && !falou) ? (Math.min(...l) >= .985 ? '' : T().nosVoz[!d ? 0 : d.mudo > 500 ? 4 : falou ? 2 : d.som > 90 ? 3 : l.some((x) => x >= .985) ? 5 : 1]) : !perto || notaFim || (n === 0 && !ouvido) || prontos.has(n) ? '' : T()[ouvido ? 'pede' : 'pedeToque'][n]; if (txt !== pedidoTxt) { pedidoTxt = txt; const p = $('#pedido'); if (txt) p.textContent = txt; p.classList.toggle('ver', !!txt); }
    $('#semvoz').hidden = !(l && perto && negado && !ouvido && Math.min(...l) < .985);
    if (chegou && a - chegou > 22 && n > 0 && n < 9 && !falou && aprendeu !== n) { aprendeu = n; mostrarDedos(7); }
    if (sinal.classList.contains('ver') && Math.abs(alvo - n) > .06) esconderDedos();
  }
  function acenderTrecho(i = (M.trecho + (M.tTrecho > 0 ? 1 : 0)) % 4) { M.trecho = i; M.tTrecho = agoraS(); trechos.add(i); }
  const fases = { pulso: 0, fluxo: 3, giro: 1, coracao: 0, roda: 0, trilha: 0 }, M = { trecho: 0, trechoF: 0, avanco: 0, rota: 0, nos: [0, 0, 0, 0], tTrecho: -99, tNo: [-99, -99, -99, -99], onda: 0 };
  function dizer(txt, seg = 3.2) { $('#nota').textContent = txt; $('#nota').classList.add('ver'); notaFim = agoraS() + seg; rodar(); }
  const reacao = (tipo) => T().reacoes[atual][['fala', 'alta', 'palma'].indexOf(tipo)];
  /* o que dá pra fazer aqui, e o que acontece */
  function montarAcoes() {
    const nomes = T().acoes[ouvido || soVoz() ? 'voz' : matchMedia('(pointer: coarse)').matches ? 'toque' : 'mouse'], [antes, depois] = T().nav, b = (textContent, onclick, className = '') => el('button', { type: 'button', textContent, onclick, className });
    $('#acoes').replaceChildren(...(movel && celular ? [el('li', {}, el('b', { textContent: T().pinca[1] }), T().pinca[2]), ...(nosDaqui() ? [el('li', { className: 'botoes' }, b(T().noOp[0], () => { abrirOpcoes(false); soltarNo(); }))] : [])] : []), ...['fala', 'alta', 'palma'].map((q, i) => el('li', {}, el('b', { textContent: nomes[i] }), i === 2 && soVoz() ? T().reacoes[0][2] : reacao(q))), el('li', { className: 'botoes' }, ...(atual > 0 ? [b(antes, () => irPara(atual - 1))] : []), ...(atual < 9 ? [b(depois, () => irPara(atual + 1))] : []), b('', pausar, 'pausa')), ...controleSom()); rotuloPausa();
  }
  function abrirOpcoes(sim) { $('#acoes').hidden = !sim; $('#opcoes').setAttribute('aria-expanded', sim); }
  const noPerto = (x, y) => (vista?.nos && x !== undefined ? vista.nos.reduce((m, p, i) => { const l = p ? Math.hypot(p[0] - x, p[1] - y) : 1e9; return l < Math.max(70, p?.[2] * 1.25) && l < m[1] ? [i, l] : m; }, [-1, 1e9])[0] : -1);
  /* os mesmos nós na ida e na volta, cada lado com o seu estado */
  /* no celular, quem abre um nó é a voz da pessoa. Silêncio, barulho em volta, toque, rolagem e pinça não abrem. Sem microfone, resta o botão */
  const soVoz = () => movel && celular && (atual === 1 || atual === 8); let negado = false;
  const nosDaqui = () => (atual === 1 ? lacos : atual === 8 ? soltos : null), falta = (l) => (movel && w < h ? [3, 2, 1, 0] : [1, 0, 3, 2]).find((i) => l[i] < .985) ?? -1;      // começa pelo nó mais à vista: no celular em pé, os de cima ficam atrás do texto
  function soltarNo(i = -1, quanto = 1) { const l = nosDaqui(); if (!l) return; if (i < 0) i = vez >= 0 && l[vez] < .985 ? vez : falta(l); if (i < 0) return; vez = i; puxao[i] = Math.max(puxao[i], Math.min(quanto, 1 - l[i])); M.tNo[i] = agoraS(); dizer(reacao('palma')); rodar(); }
  function desatar(dt, falou, grita, firme) {
    const l = nosDaqui(), a = agoraS(); if (l && falou) { if (noPego >= 0) vez = noPego; else if (vez < 0 || l[vez] >= .985) vez = falta(l); }      // fica no mesmo nó até ele soltar, mesmo com pausas
    for (let i = 0; i < 4; i++) {
      const v = l ? l[i] : 1, voz = l && falou && i === vez && v < 1, meta = voz ? (grita ? .24 : firme ? .5 : .42) : puxao[i] > 0 && v < 1 ? .5 : 0;
      vel[i] += (meta - vel[i]) * (1 - Math.exp(-dt * (meta ? 5 : soVoz() ? 9 : 2.5))); if (vel[i] < .002) vel[i] = 0;
      if (l && vel[i]) { const anda = Math.min(1 - v, vel[i] * dt); l[i] = v + anda; if (!voz) puxao[i] = Math.max(0, puxao[i] - anda); if (l[i] > .985) { l[i] = 1; puxao[i] = 0; } } if (!l) puxao[i] = vel[i] = 0;
      if (meta) M.tNo[i] = a; vivo[i] += ((meta ? 1 : 0) - vivo[i]) * (1 - Math.exp(-dt * 5)); if (vivo[i] < .004) vivo[i] = 0;
      M.nos[i] = suave(0, .3, a - M.tNo[i] + .3) * (1 - suave(3.5, 5, a - M.tNo[i]));
    }
  }
  function palma(x, y, som) {
    const a = agoraS(); if (a - tPalma < .7 || painel.open || folha.open) return;   // no máximo uma onda a cada 0,7 s, sem piscar
    tPalma = a; const q = noPerto(x, y), id = T().niveis[atual].id, noh = id === '2A' || id === '2B'; dizer(som && noh ? T().reacoes[0][2] : noh && soVoz() ? T().nosVoz[ouvido ? 1 : 0] : reacao('palma')); if (som && noh) return rodar();      // a palma só faz uma onda: quem solta o nó é a voz ou o toque
    if (noh && soVoz()) return rodar();
    if (noh) soltarNo(q, .55);
    if (id === '4A') { let i = (M.trecho + (M.tTrecho > 0 ? 1 : 0)) % 4; if (x !== undefined && vista?.naFoto) i = Mundo.ESTACOES.reduce((m, [u, v], k) => { const p = vista.naFoto(4, u, v, Mundo.distPista(v)), l = p ? Math.hypot(p[0] - x, p[1] - y) : 1e9; return l < m[1] ? [k, l] : m; }, [i, 1e9])[0]; acenderTrecho(i); }
    if (id === '5B' || id === '3B') calmas[atual] = lim(calmas[atual] + .3); if (id === '4B') calmas[atual] = 1;
    rodar();
  }
  function reagir(dt) {
    const a = agoraS(), d = ouvido?.ler(), trava = soVoz(), olha = a < observa && (atual === 1 || atual === 8), fala = trava ? !!(d && d.fala && d.humana) : (d && d.fala) || toque.fala || olha, grita = trava ? !!(fala && d.alta) : (d && d.alta) || a < toque.altaAte;
    if (d) $('#mic').style.setProperty('--volume', (d.volume || 0).toFixed(2));
    alta = lim(alta + (grita ? dt / .35 : -dt / 1.6));
    const falou = fala || grita, entreNos = atual === 1 || atual === 8;      // qualquer voz solta. A forte solta mais devagar e aperta os fios um pouco, por pouco tempo
    $('#mic').classList.toggle('ouviu', trava ? fala : !!d?.fala); $('#mic').classList.toggle('espera', trava && !fala);
    tForte = grita ? tForte + dt : 0; tensa += ((entreNos && tForte > .5 ? .4 : 0) - tensa) * (1 - Math.exp(-dt * (tForte > .35 ? 1.1 : .8))); if (tensa < .002) tensa = 0;
    if (falou) calmas[atual] = lim(calmas[atual] + dt * (movel ? Math.max(.24, RITMO[atual]) : RITMO[atual]) * (grita ? .5 : d?.firme ? 1.35 : 1));      // um som contínuo e confortável ajuda um pouco mais, mas não é preciso
    if (atual === 5 && !quieto) calmas[5] = lim(calmas[5] + dt / 28);      // sem fazer nada, o dourado também chega
    desatar(dt, falou, grita, d?.firme); momento(dt, falou); if (movel && atual === 9 && falou) alta = Math.max(alta, Math.min(.75, alta + dt * 1.2));
    const p = a - tPalma; pausa = suave(0, .22, p) * (1 - suave(2, 3.3, p));
    const pt = a - M.tTrecho; M.trechoF = suave(0, .5, pt) * (1 - suave(5, 7, pt)); M.avanco = suave(.2, 1.8, pt); M.rota += (calmas[6] - M.rota) * (1 - Math.exp(-dt * 1.4)); M.onda += ((falou && atual === 0 ? 1 : 0) - M.onda) * (1 - Math.exp(-dt * 2));
    const meta = [4, 5].includes(atual) ? calmas[atual] : atual === 1 ? Math.max(...lacos) : atual === 8 ? soltos.reduce((x, y) => x + y) / 4 : calmas[atual]; calmaVoz += (meta - calmaVoz) * (1 - Math.exp(-dt * 2.2)); if (Math.abs(meta - calmaVoz) < .002) calmaVoz = meta;
    if (grita && tForte > .5 && a - altaDita > 6) { altaDita = a; dizer(reacao('alta')); }
    else if (falou && !falaDita && (calmaVoz > .04 || noPego >= 0)) { falaDita = true; dizer(reacao('fala')); }
    if (fala && !entrou && !quieto && !movel && !folha.open && atual === 0 && calmas[0] > .3) { entrou = true; guia = { de: scrollY, ate: alturas[1], t: 0 }; }      // no começo, a primeira fala pode levar pra dentro. Qualquer rolagem, toque ou tecla devolve o controle
    if (guia) { guia.t += dt / 7; scrollTo(0, mix(guia.de, guia.ate, suave(0, 1, guia.t))); if (guia.t >= 1) guia = null; }
    if (atual === 8 && ouvido && !fraseDita && !notaFim && Math.abs(passo - 8) < .05) { fraseDita = true; dizer(T().frase2, 8); }
    if (atual === 8 && !nosDitos && !notaFim && Math.min(...soltos) > .97) { nosDitos = 1; dizer(T().soltos, 6); }
    if (notaFim && a > notaFim) { notaFim = 0; $('#nota').classList.remove('ver'); }
    return guia || embalo || passeioB || (chegou && a - chegou < 24) || fala || grita || Math.abs(meta - calmaVoz) > .001 || alta > 0 || tensa > 0 || vel.some((v) => v) || vivo.some((v) => v) || p < 5.8 || pt < 7.2 || M.nos.some((v) => v > 0) || Math.abs(calmas[6] - M.rota) > .004 || notaFim;
  }

  /* ---------- desenho ---------- */
  function estado() {
    const i = Math.min(PARADAS.length - 2, Math.floor(passo)), rolada = suave(.05, .95, passo - 4), s = tempo % 10;
    const ar = quieto ? .5 : .5 - .5 * Math.cos(s / 10 * Math.PI * 2), desdePalma = agoraS() - tPalma;
    return { u: quieto ? Math.round(passo) : passo, voz: vozes().map((v) => suave(0, 1, v)), z: mix(PARADAS[i], PARADAS[i + 1], suave(.05, .95, passo - i)), calma: Math.max(rolada, calmaVoz * .4), rolada, t: tempo, ar, semZoom: quieto, dedo: dedoXY, dedoF: quieto ? 0 : dedoF * FORCAS[mov], forca: FORCAS[mov], textos: T(), alta: atual === 1 || atual === 8 ? 0 : alta, desdePalma, f: { ...fases, ...M, tensa, vira: quieto ? 1 : Math.max(calmas[5], passo > 5.5 ? 1 : 0), rota: Math.max(M.rota, passou(6)), perna: .06 + .94 * (1 - Math.max(suave(0, .9, calmas[7]), passou(7))), peito: desdePalma < 4 ? suave(0, .3, desdePalma) * (1 - suave(1.2, 4, desdePalma)) : 0, nos: lacos.map((v) => suave(0, 1, v)), vivo, soltos: soltos.map((v) => suave(0, 1, movel && celular ? v : Math.max(v, passou(8)))), marcas: { ...M, perguntas: soltos.map((v) => suave(.45, .9, v)) }, pausa, alta: atual === 1 || atual === 8 ? 0 : alta, desdePalma, ar } };
  }
  function pintar() {
    if (!w) return; const e = estado();
    vista = null;
    if (mu) { vista = mu.viajar(w, h, { ...e, olhar, leve, escala }); const letreiro = !movel || (vista.k === 4 && !vista.volta && M.trechoF > .01);      // no celular a camada de letras só existe quando tem o que escrever
      if (canvas.hidden === letreiro) canvas.hidden = !letreiro; if (veu.hidden !== movel) veu.hidden = movel; if (letreiro) Mundo.legendar(g, w, h, vista, T(), topo, veu); }
    else { canvas.hidden = false; veu.style.opacity = 0; if (c3) Cena3D.sobrepor(g, w, h, c3.desenhar(w, h, { ...e, olhar, rotulos: true }), e.rolada, T(), topo); else Cena.desenhar(g, w, h, { ...e, topo }); }
    porPontos(vista);
  }
  function quadro(agora) {
    const real = (agora - ultimo) / 1000 || .016, dt = Math.min(.12, real); ultimo = agora;
    if ((mu || c3) && real < 1.5) (mu && celular ? ritmoCelular : medirRitmo)(real, dt); if (passeioB) irAoFundo(fundo + passeioB * dt * .3); else if (embalo) deslizar(dt);
    if (mu && aquece.length) mu.aquecer(w, h, aquece.shift());
    const c = Math.max(suave(.05, .95, passo - 4), calmaVoz * .85), viva = 1 - pausa, ativo = reagir(dt), F = FORCAS[mov];
    if (!quieto) {
      impulso += (lim(Math.abs(alvo - passo) * 1.6) - impulso) * (1 - Math.exp(-dt * 3));      // rolar mexe os fios, com limite
      dedoF += ((agoraS() - dedoVisto < 2.5 ? 1 : 0) - dedoF) * (1 - Math.exp(-dt * 2.5)); for (const i of [0, 1]) dedoXY[i] += (dedoAlvo[i] - dedoXY[i]) * (1 - Math.exp(-dt * 5));
      tempo += dt * mix(.5, 1, F); fases.fluxo += dt * F * mix(1, .25, c) * (1 + alta * .6 + impulso * .7); fases.giro += dt * F * (.35 + impulso * .15) * viva * mix(1, .4, c);
      fases.pulso += dt * mix(2.6, 1, c); fases.coracao += dt * mix(1.55, .95, Math.max(c, pausa * .8)); fases.roda += dt * .2 * F * viva * (1 - calmaVoz * .75); fases.trilha += dt * F * viva * (atual > 4 ? mix(.018, .06, M.rota) : 0);
      for (const i of [0, 1]) olhar[i] += (mira[i] * F - olhar[i]) * (1 - Math.exp(-dt * 4));
    } else olhar[0] = olhar[1] = 0;
    const falta = folha.open ? 0 : alvo - passo, teto = Math.max(.4, Math.abs(falta) * .8) * dt; marcha += (lim(falta * (1 - Math.exp(-dt * 3.4)), -teto, teto) / dt - marcha) * (1 - Math.exp(-dt * 6)); passo = folha.open ? passo : quieto || Math.abs(falta) < .0005 ? alvo : movel ? passo + lim(falta * (1 - Math.exp(-dt * (pinca || embalo || passeioB ? 14 : 8))), -2.2 * dt, 2.2 * dt) : passo + marcha * dt;      // no celular a câmera anda junto com os dedos
    if (!painel.open && !(movel && folha.open && ++pulados % 3)) pintar();      // com um texto aberto por cima, a cena anda em marcha lenta e o celular descansa
    if (document.hidden || (painel.open && !ouvido) || (quieto && !ativo && !ouvido)) { rodando = false; return; }
    requestAnimationFrame(quadro);
  }
  /* celular: a cena é desenhada com a nitidez que o aparelho aguenta. Parada e viagem têm cada uma a sua, porque a viagem pesa mais e o movimento esconde a diferença.
     A mudança é gradual e nada pisca. Celular fraco já começa mais leve; se sobrar força, a nitidez sobe de volta */
  /* quando falta força, primeiro sai o que quase não se nota (o brilho e a dupla leitura dos fios) e só depois a nitidez, que é o que mais aparece */
  const nit = { p: fraco ? .58 : .78, v: fraco ? .42 : .58 }, MEIO = { p: .62, v: .44 }, PISO = { p: .48, v: .34 }, TOPO = { p: 1, v: .82 }, LIMITE = { p: .0225, v: .0195 }, amostra = { p: [], v: [] }, folgas = { p: 0, v: 0 }; let escala = nit.p, pulados = 0, trinta = 0;
  function ritmoCelular(real, dt) {
    const m = vista && vista.viaja > .04 ? 'v' : 'p'; escala += (nit[m] - escala) * (1 - Math.exp(-dt * 7)); if (Math.abs(nit[m] - escala) < .004) escala = nit[m];
    if (!carregou || aquece.length || folha.open || painel.open || quieto) { amostra.p.length = amostra.v.length = 0; return; }
    const l = amostra[m]; l.push(real); if (l.length < 16) return; const q = l.sort((a, b) => a - b)[8], alto = l[13]; l.length = 0; taxa = 1 / q;
    if (q > LIMITE[m] && trinta < 2 && !(trinta && q < .037)) {
      folgas[m] = 0; if (!leve && nit[m] <= MEIO[m]) leve = true; else if (nit[m] > PISO[m] && !trinta) { TOPO[m] = Math.max(PISO[m], nit[m] * .97); nit[m] = Math.max(PISO[m], nit[m] * lim(Math.sqrt(.0155 / q), .72, .94)); }
      else if (!leve) leve = true; else if (!trinta && q > .031 && q < .0352) { trinta = 1; nit.p = .7; nit.v = .5; }      // preso em 30 por economia de bateria: baixar mais não ajuda
      else if (trinta) { trinta = 2; nit.p = PISO.p; nit.v = PISO.v; } }
    else if (alto < .0185 && nit[m] < TOPO[m] && ++folgas[m] > 5) { folgas[m] = 0; nit[m] = Math.min(TOPO[m], nit[m] * 1.06); }
    if (info) info.textContent = `3D celular | ${taxa.toFixed(0)} quadros/s | ${canvasM.width}x${canvasM.height} | nitidez parada ${nit.p.toFixed(2)} viagem ${nit.v.toFixed(2)}${leve ? ' leve' : ''}${fraco ? ' fraco' : ''} | ${placa()}`;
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
  /* som ambiente: começa sempre desligado, só existe com arquivo em SOM_AMBIENTE, e some antes de o microfone abrir */
  let musica = null, somLigado = false, volume = .4, rampa = 0;
  function levarSom(ate, seg = 1.5) { clearInterval(rampa); return new Promise((ok) => { const de = musica.volume, t0 = agoraS(); if (ate > 0) musica.play()?.catch?.(() => {}); rampa = setInterval(() => { const k = lim((agoraS() - t0) / seg); musica.volume = mix(de, ate, k); if (k >= 1) { clearInterval(rampa); if (!ate) musica.pause(); ok(); } }, 40); }); }
  const ajustarSom = (seg) => (musica && (somLigado || !musica.paused) ? levarSom(somLigado && !ouvido && !abrindo ? volume : 0, seg) : Promise.resolve());
  function controleSom() {
    if (!SOM_AMBIENTE) return []; const [nome, vol] = T().ambiente;
    return [el('li', { className: 'som' }, el('button', { type: 'button', textContent: nome, ariaPressed: String(somLigado), onclick: (e) => { musica = musica || Object.assign(new Audio(SOM_AMBIENTE), { loop: true, volume: 0 }); somLigado = !somLigado; e.target.setAttribute('aria-pressed', somLigado); ajustarSom(); } }),
      el('label', {}, vol, el('input', { type: 'range', min: 0, max: 100, value: volume * 100, oninput: (e) => { volume = e.target.value / 100; ajustarSom(.3); } })))];
  }
  async function alternarMic() {
    if (abrindo) return;
    if (ouvido) { ouvido.fechar(); ouvido = null; }
    else { abrindo = true; try { ajustarSom(.6); ouvido = await abrirOuvido(() => palma(undefined, undefined, true)); ouvido.aoCair(() => { if (ouvido) { ouvido = null; botaoMic(); ajustarSom(3); } }); negado = false; dizer(soVoz() ? T().nosVoz[1] : T().voz.dica, soVoz() ? 2.5 : 7); abrirOpcoes(false); } catch { negado = true; dizer(soVoz() ? T().nosVoz[6] : T().voz.nao, 8); } finally { abrindo = false; } }
    botaoMic(); montarAcoes(); ajustarSom(ouvido ? .6 : 3); rodar();
  }
  { let t0 = 0, seg = 0; const b = $('#mic'), fim = () => { clearTimeout(seg); if (toque.fala && t0) toque.fala = false; };      // no celular, segurar o botão faz o mesmo que falar
    b.addEventListener('pointerdown', () => { if (!movel) return; t0 = agoraS(); seg = setTimeout(() => { toque.fala = true; esconderDedos(); rodar(); }, 380); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, fim);
    b.addEventListener('contextmenu', (e) => e.preventDefault()); b.onclick = () => { const longo = t0 && agoraS() - t0 > .36; t0 = 0; if (!longo || (soVoz() && !ouvido)) alternarMic(); }; }
  $('#semvoz').onclick = () => soltarNo();

  /* ---------- sem microfone: toque = palma, dois toques = voz alta, segurar = fala ---------- */
  let dedo = null, espera = 0;
  const tocou = (x, y) => { dedoAlvo[0] = x / w; dedoAlvo[1] = y / h; if (dedoF < .05) { dedoXY[0] = dedoAlvo[0]; dedoXY[1] = dedoAlvo[1]; } dedoVisto = agoraS(); };
  const naCena = (e) => !e.target.closest?.('button,select,a,dialog,input');
  const soltar = () => { clearTimeout(dedo?.seg); toque.fala = false; dedo = null; noPego = -1; };
  addEventListener('pointerdown', (e) => {
    if (!naCena(e) || painel.open || folha.open || e.button || e.isPrimary === false || pinca) return;
    dedo = { x: e.clientX, y: e.clientY, t: agoraS(), seg: setTimeout(() => { noPego = noPerto(e.clientX, e.clientY); toque.fala = true; rodar(); }, 380) };
  });
  addEventListener('pointerup', (e) => {
    if (!dedo) return; const curto = agoraS() - dedo.t < .32 && Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y) < 12; soltar(); if (!curto) return;
    if (espera) { clearTimeout(espera); espera = 0; toque.altaAte = agoraS() + 2.2; rodar(); } else espera = setTimeout(() => { espera = 0; palma(e.clientX, e.clientY); }, 280);
  });
  addEventListener('pointercancel', soltar); addEventListener('blur', soltar);
  addEventListener('contextmenu', (e) => { if (naCena(e) && e.pointerType === 'touch') e.preventDefault(); });
  addEventListener('pointermove', (e) => {
    if (dedo && Math.hypot(e.clientX - dedo.x, e.clientY - dedo.y) > 14) soltar();
    if (e.pointerType === 'mouse') { tocou(e.clientX, e.clientY); mira[0] = e.clientX / w * 2 - 1; mira[1] = e.clientY / h * 2 - 1; }
  }, { passive: true });
  addEventListener('touchstart', (e) => { embalo = null; if (e.touches.length !== 2 || !podePinca(e)) return; if (e.cancelable) e.preventDefault(); comecarPinca(e); }, { passive: false });
  /* a página não amplia nem escapa. Num texto aberto, a pinça aumenta só a letra */
  let letra = 1, letraD = 0;
  addEventListener('touchmove', (e) => { if (e.touches.length < 2) { letraD = 0; return; } if (movel && e.cancelable) e.preventDefault(); if (movel && (folha.open || painel.open)) { const d = abertura(e.touches); if (letraD) { letra = lim(letra * d / letraD, 1, 1.9); raiz.style.setProperty('--letra', letra.toFixed(3)); } letraD = d; return; } if (!pinca && !podePinca(e)) return; if (!pinca) comecarPinca(e); else moverPinca(e); }, { passive: false });
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, (e) => { if (pinca && e.touches.length < 2) acabarPinca(); }, { passive: true });
  for (const n of ['gesturestart', 'gesturechange']) addEventListener(n, (e) => { if (movel) e.preventDefault(); }, { passive: false });      // Safari
  addEventListener('click', (e) => { if (pinca || agoraS() - fimPinca < .35) { e.preventDefault(); e.stopPropagation(); } }, true);      // o fim da pinça não abre nenhum círculo
  { const v = document.querySelector('meta[name=viewport]'), base = v?.content; var travar = () => { if (v) v.content = base + (movel && celular ? ', maximum-scale=1, user-scalable=no' : ''); }; }
  /* o gesto de voltar do celular fecha o texto aberto. Na cena, o primeiro avisa e só o segundo sai */
  let guarda1 = false, saindo = 0; const guardar = () => { if (guarda1 || !movel || !celular) return; try { history.pushState({ viagem: 1 }, ''); guarda1 = true; } catch {} };
  addEventListener('pointerup', () => { if (agoraS() > saindo) guardar(); });
  addEventListener('popstate', () => { if (!guarda1) return; guarda1 = false; if (folha.open || painel.open) { folha.open ? folha.close() : painel.close(); return; } saindo = agoraS() + 3; dizer(T().sair, 3); });
  /* dois dedinhos mostram o gesto: na abertura ficam até a pessoa tentar; nas outras cenas aparecem quando a parte dela terminou ou quando ela fica parada */
  const sinal = $('#pinca'); let aprendeu = 0, somem = 0; 
  function esconderDedos() { sinal.classList.remove('ver'); clearTimeout(somem); }
  function mostrarDedos(seg = 0) { if (!movel || !celular || folha.open || painel.open || atual > 8) return; sinal.lastElementChild.textContent = atual > 0 ? T().pinca[3] : ''; sinal.lastElementChild.hidden = atual < 1; sinal.classList.add('ver'); clearTimeout(somem); if (seg) somem = setTimeout(esconderDedos, seg * 1000); rodar(); }
  function ensinar() { if (alvo < .03) mostrarDedos(); }
  /* + e −: o mesmo caminho da pinça, com um dedo só. Segurar anda devagar, soltar para */
  let passeioB = 0; for (const [id, dir] of [['#mais', 1], ['#menos', -1]]) { const b = $(id); let t0 = 0;
    b.addEventListener('pointerdown', (e) => { if (e.button) return; t0 = agoraS(); guia = embalo = null; fundo = alvo; passeioB = dir; esconderDedos(); rodar(); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { if (passeioB !== dir) return; passeioB = 0; let ate = lim(fundo, 0, 9); if (Math.abs(ate - Math.round(ate)) < .1) ate = Math.round(ate); embalo = { ate }; rodar(); });
    b.addEventListener('click', (e) => { if (agoraS() - t0 > .35 && t0) { t0 = 0; return; } t0 = 0; fundo = alvo; let ate = lim(alvo + dir * .25, 0, 9); if (Math.abs(ate - Math.round(ate)) < .1) ate = Math.round(ate); embalo = { ate }; esconderDedos(); rodar(); }); }
  for (const n of ['touchstart', 'touchmove']) addEventListener(n, (e) => { if (e.touches.length > 1) return; if (e.touches[0]) { tocou(e.touches[0].clientX, e.touches[0].clientY); mira[0] = (e.touches[0].clientX / w * 2 - 1) * .9; mira[1] = (e.touches[0].clientY / h * 2 - 1) * .5; } }, { passive: true });   // vale também enquanto o dedo rola
  for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { mira[0] = mira[1] = 0; }, { passive: true });
  addEventListener('keydown', (e) => {
    if (!naCena(e) || painel.open || folha.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') irPara(Math.round(posicao()) + 1); if (e.key === 'ArrowLeft') irPara(Math.round(posicao()) - 1);
    if (e.repeat) return;
    if (e.key === 'Escape') abrirOpcoes(false);
    if (e.key.toLowerCase() === 'i') mostrarInfo();
    if (e.key.toLowerCase() === 'p') pausar();
    if (e.key === '1') { toque.fala = true; rodar(); } if (e.key === '2') { toque.altaAte = agoraS() + 2.2; rodar(); } if (e.key === '3') palma();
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
  canvasM.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (celular) enxuto = true; if (mu) { mu = null; carregou = false; canvasM.hidden = true; pintar(); rodar(); } });
  canvasM.addEventListener('webglcontextrestored', () => { try { mu = Mundo.criar(canvasM, null, { celular }); } catch {} if (mu) { canvasM.hidden = false; tamanho3(); abrirMundo(); } });      // o celular solta o 3D quando a pessoa troca de aplicativo; na volta ele se refaz
  addEventListener('scroll', () => { ler(); rodar(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && ouvido) alternarMic(); else if (!document.hidden) rodar(); });
  let larg = innerWidth;                                 // no celular a barra do navegador muda só a altura
  addEventListener('resize', () => { if (innerWidth !== larg || !pequeno) { larg = innerWidth; medir(); } else { altos = passos.map((p) => p.no.offsetHeight); for (const p of passos) p.topo = p.no.offsetTop; ler(); rodar(); } });

  function usaImagens() {                                // a versão mais leve: as dez imagens em relevo
    mu = null; canvasM.hidden = true; 
    try { c3 = Cena3D.criar(canvas3); } catch (e) { console.warn(e); } if (!c3) return pintar();
    canvas3.hidden = false; tamanho3(); let falta = 1; const monta = () => { if (c3 && falta < 5) { c3.preparar(falta++); setTimeout(monta, 150); } }; setTimeout(monta, 500);
    c3.carregarImagens(IMAGENS, () => { pintar(); rodar(); }); pintar(); rodar();
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';      // a viagem começa sempre pela cabeça ansiosa
  montar(); scrollTo(0, 0); rodar(); if (/[?&]info/.test(location.search)) mostrarInfo(); canvas3.classList.add('ver');
  let ensinando = false; document.fonts?.ready?.then(() => { if (w) { altos = passos.map((p) => p.no.offsetHeight); rodar(); } });
  function abrirMundo() { const este = mu; mu.carregarFotos('imagens/', () => { if (mu !== este) return; canvasM.classList.add('ver'); pintar(); rodar(); if (!ensinando) { ensinando = true; setTimeout(ensinar, 700); } }, enxuto).then(() => { if (mu !== este) return; carregou = true; aquece = [0, .4, .8, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9]; rodar(); }).catch((e) => { if (mu !== este) return; console.warn('Imagens não carregaram', e); usaImagens(); }); }
  if (mu) abrirMundo();
  else if (/[?&]imagens/.test(location.search)) usaImagens();
}
