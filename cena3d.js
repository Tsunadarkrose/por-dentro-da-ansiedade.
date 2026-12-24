/* A viagem em 3D, em WebGL puro, sem biblioteca. As formas são criadas por conta no próprio aparelho.
   Mesmas cinco cenas de cena.js: 0 cabeça, 1 pensamentos, 2 corpo, 3 ciclo, 4 alarme.
   calma vai de 0 (descida) a 1 (volta). Sem WebGL, o site usa o desenho plano de cena.js. */
const Cena3D = (() => {
  const ZOOM = 6, DIST = 4.4, U = 1 / 500, TAU = Math.PI * 2;
  const FOCO = [[.09, .27, 0], [0, 0, 0], [-.02, .2, 0], [0, -.12, 0], [0, 0, 0]];   // por onde a câmera entra na próxima
  const INCLINA = [[-.16, .02], [0, 0], [.42, .08], [0, .62], [0, .06]];            // giro próprio de cada cena
  const cor = (r, g, b) => [r / 255, g / 255, b / 255];
  const ALERTA = cor(255, 104, 84), SOL = cor(255, 205, 150), PAZ = cor(128, 214, 200), TINTA = cor(236, 244, 239);
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t, mixV = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const sorteio = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const soma = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), tam = (a) => Math.hypot(...a);

  /* ================= programas ================= */
  const COMUM = `precision highp float;
    uniform mat3 uGira; uniform vec3 uDesl; uniform float uEsc; uniform vec4 uLente; uniform float uT,uC,uFluxo,uSopro; uniform vec3 uOndaP; varying float vD;
    vec4 proj(vec3 v){ float n=.04,f=40.; return vec4(v.x*uLente.x-v.z*uLente.z, v.y*uLente.y-v.z*uLente.w, -(f+n)/(f-n)*v.z-2.*f*n/(f-n), -v.z); }
    vec3 cam(vec3 p){ return uGira*((p-uDesl)*uEsc)-vec3(0.,0.,${DIST.toFixed(2)}); }`;
  const FRAG = `precision highp float; uniform float uA,uT,uC,uFluxo,uOnda,uOndaF,uPulsa,uSopro; uniform vec3 uFundo,uOndaC; varying float vD;
    vec3 onda(){ return uOndaC*uOndaF*exp(-pow((vD-uOnda)*6.,2.)); }          // a onda de luz da palma
    vec3 fim(vec3 c,float z){ return mix(uFundo,c,exp(-max(0.,-z-3.2)*.22)); }`;

  // superfícies: porcelana (vidro=0) ou vidro (vidro=1), iluminadas também pela luz de dentro da cena
  const V_MALHA = COMUM + `attribute vec3 p; attribute vec3 n; uniform float uSobe; uniform vec3 uPos; uniform float uTam;
    varying vec3 vN,vV,vP; void main(){ vec3 q=p; q.y+=uSobe*smoothstep(.02,-.36,q.x)*(1.-smoothstep(-.40,-.52,q.x)*step(q.y,-.6)*.9);
    vP=q; q=q*uTam+uPos; vD=length(q-uOndaP); vec3 v=cam(q); vV=v; vN=uGira*n; gl_Position=proj(v); }`;
  const F_MALHA = FRAG + `varying vec3 vN,vV,vP; uniform vec3 uCor,uBorda,uLuz,uLuzCor; uniform float uVidro,uBrilho,uForca,uAlcance; uniform vec4 uFuro; uniform float uRecorte,uListra;
    void main(){
      if(uFuro.z>0. && vP.z>0.){ vec2 d=(vP.xy-uFuro.xy)/uFuro.zw; if(dot(d,d)<1.) discard; }
      if(uRecorte>0.){ vec3 d=(vP-vec3(.084,.29,0.))/vec3(.462,.408,.33); if(dot(d,d)>1.) discard; }
      vec3 N=normalize(vN), E=normalize(-vV); if(dot(N,E)<0.) N=-N;
      float fr=pow(1.-max(dot(N,E),0.),2.6);
      vec3 K=normalize(vec3(-.55,.75,.6)), H=normalize(K+E);
      float dif=max(dot(N,K)*.62+.38,0.); dif*=dif; float ceu=N.y*.5+.5;
      vec3 L=uLuz-vV; float dl=length(L); L/=dl; float at=uForca/(1.+dl*dl*uAlcance);
      float dentro=(max(dot(N,L),0.)*.75+.35)*at;                          // .35: luz que atravessa o material
      vec3 c=uCor*(dif*.95+ceu*.28+.1)+uBorda*fr*1.05+uLuzCor*dentro+vec3(1.)*pow(max(dot(N,H),0.),46.)*.32;
      if(uListra>0.){ float a=atan(vP.z,vP.x), q=fract(a/6.2832-uFluxo*.12); c+=uLuzCor*(pow(q,4.)*(1.-smoothstep(.93,1.,q)))*1.3*(1.-uC*.6); }
      c=mix(c,uCor*(1.05+.5*max(dot(N,E),0.))+vec3(1.)*pow(max(dot(N,H),0.),30.)*.5,uBrilho);
      c+=onda()*.8; float a=mix(1.,.13+fr*.85+pow(max(dot(N,H),0.),46.)*.6+dentro*.3+uOndaF*exp(-pow((vD-uOnda)*6.,2.))*.3,uVidro);
      gl_FragColor=vec4(fim(c,vV.z),lim_(a)*uA); }`.replace('lim_(a)', 'clamp(a,0.,1.)');

  // fios: fitas viradas pra câmera, sombreadas como cilindros. a = ansiedade, b = calma
  const V_FIO = COMUM + `attribute vec3 a,a2,b,b2; attribute vec4 k; uniform float uGrosso,uMexe,uGiraFio;
    varying float vL,vS,vF; varying vec3 vV;
    vec3 pos(vec3 q,vec3 r){ float g=uGiraFio*(1.-uC)*(.35+.65/(.35+length(q.xy))); float cs=cos(g),sn=sin(g); q.xy=mat2(cs,sn,-sn,cs)*q.xy;
      q+=uMexe*(1.-uC)*sin(uT*1.1+k.w+q.yzx*5.); r+=.02*uC*sin(uT*.5+r.x*4.+k.w)*vec3(0.,1.,0.); return mix(q*(1.+uSopro*.45),r,smoothstep(0.,1.,uC)); }
    void main(){ vec3 v=cam(pos(a,b)), v2=cam(pos(a2,b2)); vec3 lado=normalize(cross(v2-v+vec3(1e-6),v));
      v+=lado*k.x*k.z*uGrosso*uEsc; vV=v; vD=length(pos(a,b)-uOndaP); vL=k.x; vS=k.y; vF=k.w; gl_Position=proj(v); }`;
  const F_FIO = FRAG + `varying float vL,vS,vF; varying vec3 vV; uniform vec3 uCor,uBorda,uPulso; uniform float uVel,uPonta;
    void main(){ float h=sqrt(max(0.,1.-vL*vL)); vec3 N=vec3(vL*.8,.35,h); float d=max(dot(normalize(N),normalize(vec3(-.45,.6,.65))),0.);
      vec3 c=uCor*(.28+d*.85)+uBorda*pow(1.-h,2.)*.6; float q=fract(vS-uFluxo*uVel+vF); c+=uPulso*exp(-pow((q-.5)*9.,2.))*.95+onda();
      float a=smoothstep(0.,.35,h)*mix(1.,smoothstep(0.,.1,vS)*smoothstep(1.,.9,vS),uPonta); gl_FragColor=vec4(fim(c,vV.z),a*uA); }`;

  // brilhos e poeira
  const V_LUZ = COMUM + `attribute vec3 p; attribute vec2 k; attribute vec2 u; uniform float uVento; varying vec2 vU; varying float vK;
    void main(){ vec3 q=p; q+=uVento*vec3(sin(uT*.13+k.y),sin(uT*.1+k.y*2.)*.8,cos(uT*.12+k.y)); vec3 v=cam(q); v.xy+=u*k.x*mix(1.,uEsc,step(.2,k.x)); vU=u; vK=k.y; vD=0.; gl_Position=proj(v); }`;
  const F_LUZ = FRAG + `varying vec2 vU; varying float vK; uniform vec3 uCor; void main(){ float r=dot(vU,vU); if(r>1.) discard; float f=pow(1.-r,2.4); gl_FragColor=vec4(uCor,f*uA); }`;

  // imagem em relevo: mesma malha pra ida e volta, que se misturam com a calma
  const V_FOTO = COMUM + `attribute vec3 p; attribute vec2 u; varying vec2 vU; varying vec3 vV; void main(){ vec3 q=p; q.z+=uSopro*.16*(1.-min(1.,length(p.xy)));
    vD=length(p.xy-uOndaP.xy); vU=u; vec3 v=cam(q); vV=v; gl_Position=proj(v); }`;
  const F_FOTO = FRAG + `varying vec2 vU; varying vec3 vV; uniform sampler2D uIda,uVolta; uniform float uTemVolta,uSolta,uGiroFoto,uRaio,uAchata,uRespira,uPerna,uPena,uPenaY,uVoz,uMar,uDedoF,uEmpurra; uniform vec2 uFoco,uDedo;
    void main(){ vec2 k=vec2(1.778,1.), d=(vU-uFoco)*k; float R=length(d);
      vec2 solto=(d*(1.-uSopro*.07*exp(-R*R*7.)-uRespira*.014))/k+uFoco;
      vec2 dd=(vU-uDedo)*k; float perto=exp(-dot(dd,dd)*16.)*uDedoF; solto-=(dd*.16+vec2(-dd.y,dd.x)*.1)*perto*uEmpurra/k;      // os fios abrem espaço pro dedo ou o mouse
      solto.y+=uMar*.007*sin(vU.x*9.+vU.y*5.+uFluxo*.9)*smoothstep(.02,.3,R); vec2 q=solto;
      vec2 e2=d*vec2(1.,uAchata); float R2=length(e2), g=uGiroFoto*(1.-smoothstep(uRaio*.12,uRaio,R2)); e2=mat2(cos(g),sin(g),-sin(g),cos(g))*e2; q+=(e2/vec2(1.,uAchata)-d)/k;   // só o redemoinho gira
      float y=1.-vU.y, pe=smoothstep(.23,.29,vU.x)*(1.-smoothstep(.4,.5,vU.x))*smoothstep(.5,.58,y)*(1.-smoothstep(.76,.93,y)); q.y-=uPerna*pe*.016;                                     // a perna que balança
      vec3 a=texture2D(uIda,q).rgb; float hot=clamp((a.r-max(a.g*.95,a.b))*3.,0.,1.);
      vec3 cl=pow(a,vec3(.8))*vec3(.96,1.1,1.05)+vec3(.035,.1,.095); cl=mix(cl,vec3(a.r*1.08,a.r*.84+a.g*.12,a.r*.6),hot*.85);      // calma sem imagem B: clareia e troca coral por dourado
      vec3 b=mix(cl,texture2D(uVolta,solto).rgb,uTemVolta); a=mix(a,cl,uVoz*.7);
      float abre=uC*1.75, c_=1.-smoothstep(abre-.5,abre,R); vec3 c=mix(a,b,c_);                                                   // a volta nasce no núcleo e se espalha
      c+=vec3(1.,.8,.52)*exp(-pow((R-abre+.25)*6.,2.))*uC*(1.-uC)*(.15+dot(c,vec3(.333)))*.9;
      float quente=clamp((c.r-max(c.g*.9,c.b))*2.4,0.,1.), l=dot(c,vec3(.333));
      c+=c*quente*uPulsa+vec3(1.,.7,.45)*quente*uPulsa*.1; c*=1.+.5*l*pow(max(0.,sin(R*15.+uFluxo*2.)),6.)*(1.-uC*.7);      // brilho que corre pelos fios até o centro
      c+=c*perto*.55*(.3+l*1.6); c+=onda()*(.14+l)*.6;
      vec2 p=abs(vU-.5)*2.; float m=mix(1.-smoothstep(.3,.97,length((vU-.5)*2.)),(1.-smoothstep(uPena,1.,p.x))*(1.-smoothstep(uPenaY,1.,p.y)),uSolta);
      gl_FragColor=vec4(c,m*uA); }`;
  const RELEVO = [                                       // a forma de cada cena quando não há mapa de profundidade
    (x, y, l) => .42 * Math.exp(-(x * x / .4 + y * y / .75)) + l * .05,
    (x, y, l) => .4 * suave(.1, 1.3, Math.hypot(x, y)) - .75 * Math.exp(-(x * x + y * y) * 3.5) + l * .1,
    (x, y, l) => .34 * Math.exp(-(x * x / .22 + y * y / .9)) + l * .07,
    (x, y, l) => -y * .34 - .4 * Math.exp(-(x * x * 3 + y * y * 7)) + l * .08,
    (x, y, l) => .3 * Math.exp(-(x * x * 14 + y * y * 20)) + .55 * suave(.25, 1.5, Math.hypot(x, y)) + l * .14,
  ];
  const NOMES = ['cabeca', 'pensamentos', 'corpo', 'ciclo', 'alarme'];

  /* ================= geometria ================= */
  const perfilPts = (() => {          // o contorno do rosto, o mesmo do desenho plano
    const b = [[-215, 640], [-190, 545, -62, 520, -58, 430], [-56, 385, -62, 350, -88, 322], [-130, 312, -176, 322, -212, 312], [-250, 300, -258, 262, -250, 226], [-246, 208, -250, 200, -256, 190], [-274, 180, -278, 160, -262, 146], [-256, 141, -256, 137, -264, 133], [-284, 122, -284, 104, -268, 88], [-262, 78, -266, 70, -278, 66], [-306, 62, -328, 48, -320, 26], [-306, -8, -272, -46, -258, -88], [-250, -112, -264, -128, -266, -156], [-268, -300, -150, -440, 50, -444], [250, -444, 368, -300, 362, -128], [358, 0, 292, 78, 262, 160], [236, 236, 236, 330, 268, 410], [300, 480, 420, 520, 470, 640]];
    const pts = [], partes = []; let [x, y] = b[0];
    for (const [i, c] of b.slice(1).entries()) {
      for (let k = 0; k < 24; k++) { const t = k / 24, s = 1 - t; pts.push([s * s * s * x + 3 * s * s * t * c[0] + 3 * s * t * t * c[2] + t * t * t * c[4], s * s * s * y + 3 * s * s * t * c[1] + 3 * s * t * t * c[3] + t * t * t * c[5]]); partes.push(i <= 12 ? 0 : 1); }
      [x, y] = c.slice(4);
    }
    return { frente: pts.filter((_, i) => !partes[i]), costas: pts.filter((_, i) => partes[i]) };
  })();
  const corte = (pts, y, menor) => {
    let r = null;
    for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) { const x = mix(a[0], b[0], (y - a[1]) / (b[1] - a[1])); r = r === null ? x : menor ? Math.min(r, x) : Math.max(r, x); } }
    return r ?? 50;
  };
  const curva = (tab, y) => {          // passa macio pelos pontos da tabela
    const n = tab.length - 1; let i = 1; while (i < n && y > tab[i][0]) i++;
    const inc = (j) => (j <= 0 || j >= n ? 0 : (tab[j + 1][1] - tab[j - 1][1]) / (tab[j + 1][0] - tab[j - 1][0])), [x0, a] = tab[i - 1], [x1, b] = tab[i], h = x1 - x0, t = lim((y - x0) / h), q = t * t, c = q * t;
    return (2 * c - 3 * q + 1) * a + (c - 2 * q + t) * h * inc(i - 1) + (3 * q - 2 * c) * b + (c - q) * h * inc(i);
  };
  const curvo = (pts, m = 8) => { const o = [], n = pts.length; for (let i = 0; i < n - 1; i++) for (let k = 0; k < m; k++) { const [a, b, d, e] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n - 1, i + 2)]], t = k / m; o.push(b.map((v, q) => .5 * (2 * v + (d[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * d[q] - e[q]) * t * t + (3 * v - a[q] - 3 * d[q] + e[q]) * t * t * t))); } o.push(pts[n - 1]); return o; };
  const LARG = [[-200, 211], [-160, 211], [-60, 206], [60, 186], [150, 160], [240, 132], [310, 104], [370, 92], [430, 98], [480, 170], [540, 300], [640, 400]];
  const BASE = [[-88, -258], [0, -252], [90, -248], [200, -240], [262, -236], [310, -205]];
  function pontoCabeca(y, th) {       // th = 0 na nuca, PI no rosto
    const f = corte(perfilPts.frente, y, true), c = corte(perfilPts.costas, y, false);
    const rosto = y > -88 && y < 305, base = rosto ? Math.max(curva(BASE, y), f) : f, lw = y < -160 ? 211 * Math.sqrt(Math.max(0, 1 - ((y + 160) / 284) ** 2)) : curva(LARG, y);
    const cx = (base + c) / 2, rx = (c - base) / 2, cs = Math.cos(th), sn = Math.sin(th), fr = Math.max(0, -cs);
    let x = cx + rx * Math.sign(cs) * Math.abs(cs) ** .94, z = lw * Math.sign(sn) * Math.abs(sn) ** .88 * (1 - .24 * fr * suave(-120, 120, y) * (1 - suave(320, 380, y)));
    if (rosto) { const s = y < 75 ? mix(24, 44, suave(-60, 50, y)) : 62; x += (f - base) * Math.exp(-((z / s) ** 2)) * (cs < 0 ? 1 : 0); }
    for (const [ex, ey, ez, e, r] of [[-205, -42, 92, 13, 34], [-215, -100, 70, 9, 42], [-190, 62, 110, 9, 60]]) {   // pálpebra, sobrancelha, maçã
      const d = Math.exp(-(((x - ex) / r) ** 2 + ((y - ey) / (r * .7)) ** 2 + ((Math.abs(z) - ez) / r) ** 2)); x -= e * d * .75; z += Math.sign(z) * e * d * .6;
    }
    const cova = Math.exp(-(((y + 66) / 22) ** 2) - (((Math.abs(z) - 74) / 40) ** 2)) * (cs < 0 ? 1 : 0); x += cova * 12;
    y -= Math.exp(-(((y - 322) / 105) ** 2)) * 230 * suave(-260, 200, x) * .27;   // o maxilar sobe em direção à orelha
    return [x * U, -y * U, z * U];
  }
  function malhaGrade(f, nu, nv, fecha) {
    const p = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(f(i / nu, j / nv));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const n = p.map(() => [0, 0, 0]);
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [p[idx[i]], p[idx[i + 1]], p[idx[i + 2]]], u = soma(b, a, -1), v = soma(c, a, -1), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (let k = 0; k < 3; k++) n[idx[i + k]] = soma(n[idx[i + k]], m);
    }
    if (fecha) for (let i = 0; i <= nu; i++) { const a = i * (nv + 1), b = a + nv, s = soma(n[a], n[b]); n[a] = n[b] = s; }
    return { p, n: n.map((v) => { const l = tam(v) || 1; return v.map((q) => q / l); }), idx };
  }
  const esfera = (rx, ry, rz, nu = 28, nv = 40, furo = (v) => v) => malhaGrade((u, v) => { const a = u * Math.PI, b = v * TAU; return furo([rx * Math.sin(a) * Math.cos(b), ry * Math.cos(a), rz * Math.sin(a) * Math.sin(b)]); }, nu, nv, true);
  const cilindro = (r, h, m = .02) => { const l = [[0, h], [r - m, h], [r, h - m], [r, -h + m], [r - m, -h], [0, -h]]; return malhaGrade((u, v) => { const i = Math.min(4, Math.floor(u * 5)), q = u * 5 - i, a = v * TAU, R = mix(l[i][0], l[i + 1][0], q); return [R * Math.cos(a), mix(l[i][1], l[i + 1][1], q), R * Math.sin(a)]; }, 15, 40, true); };

  // transforma uma fórmula de volume em malha (surface nets)
  function malhaVolume(f, lo, hi, passo) {
    const n = lo.map((v, i) => Math.ceil((hi[i] - v) / passo) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
    const em = (i, j, k) => i + nx * (j + ny * k), P = (i, j, k) => [lo[0] + i * passo, lo[1] + j * passo, lo[2] + k * passo];
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[em(i, j, k)] = f(...P(i, j, k));
    const p = [], idx = [];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let s = [0, 0, 0], q = 0; const v = (a) => val[em(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2 & 1))];
      for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const x = v(a), y = v(a | b); if (x < 0 !== y < 0) { const t = x / (x - y); s[0] += (a & 1) + (b === 1 ? t : 0); s[1] += (a >> 1 & 1) + (b === 2 ? t : 0); s[2] += (a >> 2 & 1) + (b === 4 ? t : 0); q++; } }
      if (q) { id[em(i, j, k)] = p.length; p.push([lo[0] + (i + s[0] / q) * passo, lo[1] + (j + s[1] / q) * passo, lo[2] + (k + s[2] / q) * passo]); }
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = val[em(i, j, k)] < 0;
      for (const [viz, q] of [[em(i + 1, j, k), [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]]], [em(i, j + 1, k), [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]]], [em(i, j, k + 1), [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]]])
        if (a !== val[viz] < 0) { const [A, B, C, D] = q.map(([x, y, z]) => id[em(i - x, j - y, k - z)]); if (Math.min(A, B, C, D) >= 0) idx.push(A, B, C, A, C, D); }
    }
    const e = passo * .5, nrm = p.map(([x, y, z]) => { const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = tam(g) || 1; return g.map((v) => v / l); });
    return { p, n: nrm, idx };
  }
  const capsula = (a, b, ra, rb = ra) => (x, y, z) => { const d = soma(b, a, -1), q = [x - a[0], y - a[1], z - a[2]], t = lim((q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)); return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) - mix(ra, rb, t); };
  const junta = (fs, k) => (x, y, z) => { let r = 9; for (const f of fs) { const d = f(x, y, z), h = lim(.5 + .5 * (r - d) / k); r = mix(r, d, h) - k * h * (1 - h); } return r; };
  const c = (x, y, z) => [x * U, -y * U, z * U];
  const pernaSDF = (z) => junta([capsula(c(52, 158, z * .85), c(-196, 132, z), .17, .125), capsula(c(-196, 132, z), c(-178, 392, z), .118, .07), capsula(c(-172, 412, z), c(-272, 424, z), .062, .046)], .07);

  function figura() {
    const s = (z) => [capsula(c(28, -196, z * .55), c(26, -186, z), .1, .098), capsula(c(26, -186, z), c(12, 22, z * 1.1), .088, .066), capsula(c(12, 22, z * 1.1), c(-146, 74, z * .28), .064, .046), capsula(c(-146, 74, z * .28), c(-178, 88, z * .12), .056, .044)];
    const f = junta([capsula(c(-22, -340, 0), c(-10, -318, 0), .15, .142), capsula(c(-46, -296, 0), c(-54, -288, 0), .07), capsula(c(12, -270, 0), c(24, -200, 0), .075, .09), capsula(c(20, -150, 0), c(30, -20, 0), .2, .175), capsula(c(30, -20, 0), c(56, 128, 0), .17, .2), ...s(128), ...s(-128)], .075);
    return malhaVolume(f, [-.5, -.42, -.42], [.42, 1.1, .42], .03);
  }
  function fios(lista) {               // cada fio: {a:[pontos], b:[pontos], w, fase}
    const d = [], idx = []; let n = 0;
    for (const { a, b = a, w, fase = 0, afina = 1 } of lista) {
      const m = a.length;
      for (let i = 0; i < m; i++) {
        const j = Math.min(i, m - 2), s = i / (m - 1), prox = (l) => (i === j ? l[i + 1] : soma(l[i], soma(l[i], l[i - 1], -1)));
        for (const l of [-1, 1]) d.push(...a[i], ...prox(a), ...b[i], ...prox(b), l, s, w * mix(1, afina, s), fase);
        if (i) { const q = n + i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); }
      }
      n += m * 2;
    }
    return { d, idx };
  }
  const aro = (f, n = 90) => Array.from({ length: n + 1 }, (_, i) => f(i / n * TAU));

  /* ================= montagem ================= */
  function criar(canvas, gl0) {
    const gl = gl0 || canvas.getContext('webgl', { antialias: true, alpha: false });
    if (!gl) return null;
    if (!gl.getExtension('OES_element_index_uint')) return null;
    const programa = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
      return { p, u };
    };
    const PM = programa(V_MALHA, F_MALHA), PF = programa(V_FIO, F_FIO), PL = programa(V_LUZ, F_LUZ), PI = programa(V_FOTO, F_FOTO);
    const buf = (tipo, dados) => { const b = gl.createBuffer(); gl.bindBuffer(tipo, b); gl.bufferData(tipo, dados, gl.STATIC_DRAW); return b; };
    const pacote = (pg, plano, atr, idx) => ({ pg, v: buf(gl.ARRAY_BUFFER, new Float32Array(plano)), i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx)), n: idx.length, atr, passo: atr.reduce((s, a) => s + a[1], 0) * 4 });
    const malha = (m) => pacote(PM, m.p.flatMap((p, i) => [...p, ...m.n[i]]), [['p', 3], ['n', 3]], m.idx);
    const linha = (l) => { const { d, idx } = fios(l); return pacote(PF, d, [['a', 3], ['a2', 3], ['b', 3], ['b2', 3], ['k', 4]], idx); };
    const luzes = (l) => { const d = [], idx = []; l.forEach(([p, r, f], i) => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) d.push(...p, r, f, x, y); const q = i * 4; idx.push(q, q + 1, q + 2, q, q + 2, q + 3); }); return pacote(PL, d, [['p', 3], ['k', 2], ['u', 2]], idx); };
    const M = {};                                // peças prontas

    const FAZ = [
      () => {                                    // cena 0
        M.cabeca = malha(malhaGrade((u, v) => { const y = u < .3 ? -443.5 + 443 * (1 - Math.cos(u / .3 * Math.PI / 2)) * .62 : mix(-168.8, 640, (u - .3) / .7); return pontoCabeca(y, v * TAU); }, 190, 108, true));
        const zNa = (x, y) => { let m = 0, bz = 0, bd = 9; for (let i = 0; i <= 80; i++) { const q = pontoCabeca(y, i / 80 * Math.PI), d = Math.abs(q[0] - x * U); if (d < bd) { bd = d; bz = q[2]; } } return bz + m; };
        const sobre = (l, e = .006) => l.map(([x, y]) => [x * U, -y * U, zNa(x, y) + e]);
        M.borda = linha([{ a: aro((t) => sobre([[42 + 204 * Math.cos(t), -150 + 176 * Math.sin(t)]], .002)[0], 140), w: .017 }]);
        const olho = Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [mix(-226, -160, t), -40 + Math.sin(t * Math.PI) * 13]; });
        const cil = [.25, .42, .6, .78].map((t) => { const x = mix(-226, -160, t), y = -40 + Math.sin(t * Math.PI) * 13; return { a: sobre([[x, y], [x - 5, y + 9], [x - 9, y + 15]], .02), w: .006, afina: .3 }; });
        M.olho = linha([{ a: sobre(olho, .012), w: .0085 }, ...cil]);
        const orl = (l, e) => sobre(curvo(l.map(([x, y]) => [x, y + 42]), 10), e);
        M.orelha = linha([{ a: orl([[112, 112], [98, 72], [90, 32], [100, -4], [126, -22], [158, -14], [174, 18], [166, 54], [148, 82], [136, 108], [120, 124], [110, 112]], .034), w: .018 }, { a: orl([[108, 62], [116, 34], [138, 24], [150, 42], [138, 72], [128, 96]], .026), w: .012, afina: .5 }]);
        const s = sorteio(5), novelo = [];
        for (let i = 0; i < 34; i++) {           // o novelo dentro do crânio, que se abre em ondas
          const e1 = [s() - .5, s() - .5, s() - .5], l1 = tam(e1), u = e1.map((v) => v / l1), w = [u[1], -u[0], .2], l2 = tam(w), v2 = w.map((v) => v / l2), r = .1 + s() * .24, f = s() * TAU, m = 2 + Math.floor(s() * 3), y0 = .27 - .3 + i / 34 * .16;
          novelo.push({ a: Array.from({ length: 130 }, (_, k) => { const t = k / 129 * TAU * 1.5, R = r * (1 + .3 * Math.sin(t * m + f)); return soma([.09, .27, 0], soma(u.map((q) => q * Math.cos(t) * R), v2, Math.sin(t) * R)).map((q, z) => (z === 2 ? q * .8 : q)); }),
            b: Array.from({ length: 130 }, (_, k) => { const x = k / 129; return [.09 + (x - .5) * .74, y0 + Math.sin(x * 7 + i * .5) * .018, .2 - i * .012]; }), w: .0045 + s() * .0035, fase: s() });
        }
        M.novelo = linha(novelo);
        M.tigela = malha(esfera(.515, .455, .36));
        const monte = (z, h, f, k) => malhaGrade((u, v) => { const x = -.45 + u * 1.08; return [x, mix(-.3, h + Math.sin(x * f + k) * .045 + Math.sin(x * f * 2.3 + k) * .014, v), z + (1 - v) * .06 + Math.cos(x * f + k) * .02]; }, 50, 8);
        M.montes = [monte(-.12, .23, 6, 1), monte(-.02, .16, 7, 3), monte(.08, .08, 5, .3), monte(.17, 0, 8, 2)].map(malha);
        M.sol = malha(esfera(.1, .1, .1, 18, 24));
        M.haloCabeca = luzes([[[.09, .27, 0], .42, 0]]); M.haloSol = luzes([[[.09, .3, -.15], .55, 0]]);
        M.haloFundo = luzes([[[.05, .1, -1.2], 2.6, 0]]);
        const q = sorteio(31); M.poeira = luzes(Array.from({ length: 170 }, () => [[(q() - .5) * 5, (q() - .5) * 3.4, (q() - .5) * 3.2], .004 + q() * .011, q() * 20]));
      },
      () => {                                    // cena 1: redemoinho em túnel
        const s = sorteio(12), l = [];
        for (let i = 0; i < 66; i++) {
          const f = s() * TAU, r0 = .22 + s() * 1.05, z0 = 1.5 - s() * 1.6, v = 1.2 + s() * 1.6, y0 = -1 + (i / 65) * 2, zb = -.9 + s() * 1.5, n = 84;
          l.push({ a: Array.from({ length: n }, (_, k) => { const t = k / (n - 1), z = z0 - t * 3.4, R = mix(r0, .07, suave(0, 1, t)) * (1 + .16 * Math.sin(t * 9 + f * 3)); return [Math.cos(f + t * v * 4) * R * 1.15, Math.sin(f + t * v * 4) * R, z]; }),
            b: Array.from({ length: n }, (_, k) => { const t = k / (n - 1); return [mix(-2.6, 2.6, t), y0 + Math.sin(t * 5 + i * .16) * .13, zb + Math.sin(t * 3 + i * .1) * .2]; }), w: .004 + s() * .008, fase: s() });
        }
        M.redemoinho = linha(l); M.bolha = malha(esfera(1, 1, 1, 26, 36)); M.haloFim = luzes([[[0, 0, -.6], .95, 0]]);
      },
      () => {                                    // cena 2: a pessoa sentada
        M.figura = malha(figura());
        const lados = [[-.52, -1.0, 0], [.26, .06, 0]];
        M.pernaA = malha(malhaVolume(pernaSDF(62), [-.7, -.98, -.08], [.36, -.02, .36], .028)); M.pernaB = malha(malhaVolume(pernaSDF(-62), [-.7, -.98, -.36], [.36, -.02, .08], .028));
        M.banco = malha(cilindro(.34, .03)); M.pes = linha([[.13, .16], [.13, -.16], [-.17, .16], [-.17, -.16]].map(([x, z]) => ({ a: [[x + .1, -.52, z], [x * 1.35 + .1, -.95, z * 1.35]], w: .022 })));
        M.coracao = malha(malhaVolume((x, y, z) => { const X = x / .115, Y = (y + .012) / .115, Z = z / .1; const q = X * X + 2.25 * Z * Z + Y * Y - 1; return (q * q * q - X * X * Y * Y * Y - .1125 * Z * Z * Y * Y * Y) * .05; }, [-.17, -.17, -.11], [.17, .17, .11], .0125));
        const r = (pts) => pts.map(([x, y, z]) => c(x, y, z));
        const nv = []; for (const z of [1, -1]) {
          nv.push([[-10, -330, 0], [20, -240, 8 * z], [30, -196, 90 * z], [26, -186, 128 * z], [16, -60, 138 * z], [12, 22, 140 * z], [-80, 52, 90 * z], [-160, 80, 30 * z]], [[20, -240, 0], [62, -100, 14 * z], [66, 40, 14 * z], [50, 150, 50 * z], [-90, 146, 60 * z], [-196, 132, 62 * z], [-186, 270, 62 * z], [-178, 392, 62 * z], [-250, 420, 62 * z]]);
          for (let i = 0; i < 6; i++) nv.push([[64, -150 + i * 34, 0], [40, -152 + i * 34, 70 * z], [-20, -138 + i * 34, 84 * z], [-66, -126 + i * 34, 36 * z]]);
        }
        M.nervos = linha(nv.map((l, i) => ({ a: curvo(r(l)), w: i % 8 < 2 ? .0095 : .0065, fase: i * .37 })));
        M.anel = linha([{ a: aro((t) => [Math.cos(t), Math.sin(t), 0]), w: .008 }]); M.haloPeito = luzes([[[-.02, .2, 0], .62, 0]]);
      },
      () => {                                    // cena 3: a pista
        M.pista = malha(malhaGrade((u, v) => { const a = u * TAU, t = v * TAU, R = .82 + Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** .6 * .14; return [Math.cos(a) * R, Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** .6 * .04, Math.sin(a) * R]; }, 110, 24, true));
        M.poste = malha(cilindro(.2, .07)); M.poco = malha(malhaGrade((u, v) => { const a = v * TAU, R = mix(.6, .3, u ** .5); return [Math.cos(a) * R, -.06 - u * 1.9, Math.sin(a) * R]; }, 24, 60, true));
        M.boneco = malha(malhaVolume(junta([capsula([0, .27, 0], [0, .275, 0], .06), capsula([0, .1, 0], [0, .17, 0], .055, .05), capsula([.02, .1, 0], [.045, 0, 0], .028), capsula([-.02, .1, 0], [-.045, 0, 0], .028)], .02), [-.13, -.05, -.1], [.13, .37, .1], .017));
        M.degrau = malha(malhaGrade((u, v) => { const a = u * Math.PI, t = v * TAU, e = (q, k) => Math.sign(q) * Math.abs(q) ** k; return [.17 * e(Math.sin(a), .35) * e(Math.cos(t), .35), .035 * e(Math.cos(a), .35), .2 * e(Math.sin(a), .35) * e(Math.sin(t), .35)]; }, 24, 40, true));
        M.haloPoco = luzes([[[0, -1.3, 0], .4, 0]]); M.haloSaida = luzes([[[.85, .85, -.4], .95, 0]]);
      },
      () => {                                    // cena 4: a câmara do alarme
        const s = sorteio(23), l = [];
        const cresce = (p, d, len, w, n, f) => {
          const pts = [p]; let q = p, v = d;
          for (let k = 0; k < 8; k++) { v = soma(v, [s() - .5, s() - .5, s() - .5], .42); const m = tam(v); v = v.map((x) => x / m); q = soma(q, v, len / 8); pts.push(q); }
          l.push({ a: pts, w, afina: .62, fase: f });
          if (n) for (let i = 0; i < 2; i++) { const e = soma(v, [s() - .5, s() - .5, s() - .5], 1.3), m = tam(e); cresce(q, e.map((x) => x / m), len * .74, w * .6, n - 1, f + .2); }
        };
        for (let i = 0; i < 22; i++) { const y = 1 - (i + .5) / 11, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = [Math.cos(a) * r, y, Math.sin(a) * r]; cresce(d.map((v, k) => v * [.3, .22, .22][k]), d, .42, .034, 3, s()); }
        M.ramos = linha(l); M.nucleo = malha(esfera(.3, .19, .2, 40, 56, ([x, y, z]) => [x, y * (1 - .28 * x / .3) + .05 * Math.cos(x * 5), z * (1 - .2 * x / .3)]));
        M.haloNucleo = luzes([[[0, 0, 0], .95, 0]]); M.fioLuz = linha([{ a: Array.from({ length: 30 }, (_, i) => [Math.sin(i * .3) * .03, 1.5 - i * .045, .05]), w: .012 }]); M.haloAlto = luzes([[[0, 1.25, 0], .6, 0]]);
      },
    ];
    /* imagens: img tem width, height e lum(x, y) de 0 a 1; tex sobe os pixels */
    const FOTO = [];
    const calma = (m) => [m[0] ** .8 * .96 + .035, m[1] ** .8 * 1.1 + .1, m[2] ** .8 * 1.05 + .095];
    const noPlano = ([x, y]) => [(x - .5) * 3.556, (.5 - y) * 2];
    const textura = (im) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); im.tex(gl); return t; };
    function relevo(k, img, prof, fr, pontos) {        // a malha de um lado, com o foco e os pontos das legendas
      const foco = noPlano(fr), nx = 128, ny = 72, d = [], idx = [], rel = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - .5) * 3.556, y = (.5 - j / ny) * 2; rel.push(prof ? (prof.lum(i / nx, j / ny) - .5) * .9 : RELEVO[k](x - foco[0], y - foco[1], img.lum(i / nx, j / ny) - .5)); }
      const L = nx + 1, em = (i, j) => rel[lim(j, 0, ny) * L + lim(i, 0, nx)], z = (q) => em(Math.round(q[0] * nx), Math.round(q[1] * ny));
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { let z = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) z += em(i + a, j + b) / 25; d.push((i / nx - .5) * 3.556, (.5 - j / ny) * 2, z, i / nx, 1 - j / ny); if (i && j) { const q = j * L + i; idx.push(q - L - 1, q - 1, q - L, q - L, q - 1, q); } }
      return { m: pacote(PI, d, [['p', 3], ['u', 2]], idx), uv: [fr[0], 1 - fr[1]], foco: [...foco, z(fr)], pontos: pontos && pontos.map((q) => [...noPlano(q), z(q)]) };
    }
    /* a descida entra primeiro; a volta chega depois, com poeVolta */
    function porImagem(k, { ida, prof, foco = [.5, .5], celular = [.6, .5], gira = .3, perna = 0, pontos = null, largo }) {
      const A = relevo(k, ida, prof, foco, pontos);
      FOTO[k] = { ida: textura(ida), volta: null, lado: [A, A], fundo: [ida.borda.map((v) => v * .62), calma(ida.borda.map((v) => v * .8))], celular, gira, perna, largo };
    }
    function poeVolta(k, { volta, profVolta, foco = [.5, .5], focoVolta = foco, pontos = null, pontosVolta = pontos }) {
      const F = FOTO[k]; F.volta = textura(volta); F.fundo[1] = volta.borda; if (profVolta) F.lado[1] = relevo(k, volta, profVolta, focoVolta, pontosVolta);
    }
    async function carregarImagens(lista, pronto) {     // baixa como arquivo, pra valer também dentro de um quadro isolado
      const abre = async (url) => {
        const b = await (await fetch(url)).blob(), im = new Image(); im.src = URL.createObjectURL(b); await im.decode();
        const e = Math.min(1, Math.min(2560, gl.getParameter(gl.MAX_TEXTURE_SIZE)) / im.naturalWidth), cv = document.createElement('canvas'); cv.width = im.naturalWidth * e; cv.height = im.naturalHeight * e;
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(im.src);
        const m = document.createElement('canvas'); m.width = 256; m.height = 144; const x = m.getContext('2d'); x.drawImage(cv, 0, 0, 256, 144); const px = x.getImageData(0, 0, 256, 144).data;
        const borda = [0, 0, 0]; let n = 0; for (let j = 0; j < 144; j++) for (const i of [4, 10, 245, 251]) { for (let q = 0; q < 3; q++) borda[q] += px[(j * 256 + i) * 4 + q] / 255; n++; }
        return { borda: borda.map((v) => v / n), lum: (u, v) => { const i = (Math.min(143, v * 143 | 0) * 256 + Math.min(255, u * 255 | 0)) * 4; return (px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11) / 255; },
          tex: (gl) => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); } };
      };
      const abreSe = (u) => u && abre(u);
      for (const [k, n] of NOMES.entries()) if (lista[n]?.ida) try {      // na ordem da viagem: 1A até 5A, depois 5B até 1B
        const v = lista[n], [ida, prof] = await Promise.all([abre(v.ida), abreSe(v.profundidade)]); porImagem(k, { ...v, ida, prof }); pronto();
      } catch (e) { console.warn('Imagem de ' + n + ' não abriu, fica o 3D', e); }
      for (const [k, n] of [...NOMES.entries()].reverse()) if (FOTO[k] && lista[n].volta) try {
        const v = lista[n], [volta, profVolta] = await Promise.all([abre(v.volta), abreSe(v.profundidadeVolta)]); poeVolta(k, { ...v, volta, profVolta }); pronto();
      } catch (e) { console.warn('Imagem da volta de ' + n + ' não abriu', e); }
    }
    let prontas = 0; const preparar = (ate) => { while (prontas <= ate && prontas < FAZ.length) FAZ[prontas++](); return prontas; };

    /* ---------- desenho ---------- */
    let S = null;                                // estado da cena em curso
    function poe(pk, u) {
      const { p, u: U_ } = pk.pg; gl.useProgram(p);
      const tudo = { uGira: S.gira, uDesl: S.desl, uEsc: S.esc, uLente: S.lente, uT: S.t, uC: S.c, uFundo: S.fundo, uFluxo: S.f.fluxo, uOnda: S.onda, uOndaF: S.ondaF, uOndaC: S.ondaC, uOndaP: S.ondaP, ...u, uA: (u.uA ?? 1) * S.a };
      for (const n in U_) { const v = tudo[n], l = U_[n]; if (n === 'uIda' || n === 'uVolta') { const i = n === 'uIda' ? 0 : 1; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, i); } else if (v === undefined) gl.uniform1f(l, 0); else if (n === 'uGira') gl.uniformMatrix3fv(l, false, v); else if (v.length === 2) gl.uniform2fv(l, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 4) gl.uniform4fv(l, v); else gl.uniform1f(l, v); }
      gl.bindBuffer(gl.ARRAY_BUFFER, pk.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pk.i);
      let o = 0; for (const [n, q] of pk.atr) { const l = gl.getAttribLocation(p, n); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, q, gl.FLOAT, false, pk.passo, o); } o += q * 4; }
      gl.drawElements(gl.TRIANGLES, pk.n, gl.UNSIGNED_INT, 0);
    }
    const cam = (p) => { const q = p.map((v, i) => (v - S.desl[i]) * S.esc), m = S.gira; return [m[0] * q[0] + m[3] * q[1] + m[6] * q[2], m[1] * q[0] + m[4] * q[1] + m[7] * q[2], m[2] * q[0] + m[5] * q[1] + m[8] * q[2] - DIST]; };
    const solido = (pk, u) => { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); poe(pk, { uTam: 1, uPos: [0, 0, 0], uLuz: S.luz, uLuzCor: S.luzCor, uForca: 1, uAlcance: S.alcance, uBorda: S.borda, uFuro: [0, 0, 0, 0], ...u }); };
    const vidro = (pk, u) => { gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); poe(pk, { uTam: 1, uPos: [0, 0, 0], uLuz: S.luz, uLuzCor: S.luzCor, uForca: 1, uAlcance: S.alcance, uBorda: S.borda, uFuro: [0, 0, 0, 0], uVidro: 1, ...u }); gl.depthMask(true); };
    const fio = (pk, u) => { gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); poe(pk, { uGrosso: 1, uBorda: S.borda, uPulso: [0, 0, 0], uVel: .1, ...u }); };
    const luz = (pk, u, atras) => { gl.depthMask(false); gl[atras ? 'disable' : 'enable'](gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); poe(pk, u); gl.depthMask(true); };
    const ilumina = (p, k, f, alcance) => { S.luz = cam(p); S.luzCor = k.map((v) => v * f); S.alcance = alcance / (S.esc * S.esc); };

    const DESENHA = [
      (c, t, v) => {
        ilumina([.09, .27, .1], mixV(ALERTA, SOL, c), mix(.75, 1.15, c) + S.f.alta * .7, 3.2); S.borda = mixV([.42, .78, .78], [1, .78, .6], c);
        luz(M.haloFundo, { uCor: mixV([.16, .42, .46], [1, .66, .46], c), uA: mix(.5, .42, c) }, true);
        const pele = mixV(cor(74, 134, 142), cor(214, 176, 158), c * .85), furo = [.084, .3, .408, .352];
        solido(M.tigela, { uCor: mixV(cor(10, 32, 42), cor(238, 150, 122), c), uBorda: [0, 0, 0], uBrilho: c * .55, uTam: .9, uPos: [.084, .29, 0], uFuro: [0, 0, 9, 9] });
        if (c > .02) {
          const s = S.a; S.a = s * suave(.05, .7, c);
          luz(M.haloSol, { uCor: [1, .8, .52], uA: .8 }); solido(M.sol, { uCor: [1, .93, .76], uBrilho: 1, uPos: [.07, mix(.12, .33, c), -.2] });
          M.montes.forEach((m, i) => solido(m, { uCor: [[.62, .74, .68], [.36, .6, .58], [.2, .46, .48], [.1, .32, .36]][i], uBorda: [0, 0, 0], uForca: .5, uRecorte: 1 })); S.a = s;
        }
        if (c < .98) { luz(M.haloCabeca, { uCor: mixV(ALERTA, SOL, S.f.alta * .7), uA: (1 - c) * (.95 + S.f.alta * .9) }); fio(M.novelo, { uCor: mixV([.78, .9, .9], SOL, c), uPulso: ALERTA, uVel: .16, uMexe: .018 + S.f.pausa * .05, uSopro: S.f.pausa * .28 + S.f.alta * .2, uA: 1 - suave(.45, .95, c) }); }
        solido(M.cabeca, { uCor: pele, uFuro: furo }); fio(M.borda, { uCor: mixV([.66, .88, .86], [1, .86, .7], c) });
        fio(M.orelha, { uCor: pele.map((q) => q * 1.12) }); fio(M.olho, { uCor: mixV(cor(18, 48, 58), cor(92, 62, 56), c) });
      },
      (c, t, v) => {
        ilumina([0, 0, -.5], mixV(ALERTA, SOL, c), 1.2, .9); S.borda = mixV([.5, .82, .84], [1, .86, .7], c);
        luz(M.haloFim, { uCor: mixV(ALERTA, SOL, c), uA: mix(1, .7, c) }, true);
        fio(M.redemoinho, { uCor: mixV([.3, .56, .6], [.6, .8, .74], c), uPulso: mixV(ALERTA, SOL, c).map((q) => q * .7), uVel: .3, uMexe: .03 * (1 - S.f.pausa), uGiraFio: S.f.giro, uPonta: 1, uSopro: S.f.alta * 1.3 });
        for (const b of bolhas(c, t, S.f)) vidro(M.bolha, { uPos: b.p, uTam: b.r * (1 + S.f.pausa * .5), uA: 1 - S.f.pausa * (1 - c), uCor: mixV(b.quente ? [.6, .22, .2] : [.14, .38, .44], [.4, .62, .58], c), uForca: .55 });
      },
      (c, t, v) => {
        const hx = FOCO[2], b = S.f.coracao % 1, bate = Math.exp(-b * 6) * mix(.2, .09, c), ar = Math.sin(t * mix(2.2, .628, c)) * .5 + .5, k = mixV(ALERTA, SOL, c);
        ilumina(hx, k, 1.1 + bate * 2, 9); S.borda = mixV([.5, .74, .86], [.86, .94, .84], c);
        luz(M.haloFundo, { uCor: mixV([.2, .26, .42], [.6, .7, .56], c), uA: .4 }, true);
        fio(M.pes, { uCor: mixV([.2, .28, .36], [.3, .5, .5], c) }); solido(M.banco, { uCor: mixV([.2, .28, .36], [.3, .5, .5], c), uPos: [.1, -.5, 0], uForca: .4 });
        const solto = (1 - c) * (1 - S.f.pausa), sobe = solto * Math.abs(Math.sin(t * 8)) * .085, corpo = mixV(cor(96, 132, 158), cor(150, 200, 188), c);
        fio(M.nervos, { uCor: k.map((q) => q * .8), uPulso: TINTA, uVel: .5, uMexe: (1 - c) * (1 - S.f.pausa) * .004 });
        solido(M.coracao, { uCor: k, uBrilho: .72, uPos: hx, uTam: 1.12 + bate, uForca: .2, uBorda: [1, .7, .6] });
        luz(M.haloPeito, { uCor: k, uA: .55 + bate });
        vidro(M.pernaB, { uCor: corpo }); vidro(M.figura, { uCor: corpo, uTam: 1 });
        if (c < .9) for (const e of [.09, .05]) vidro(M.pernaA, { uCor: ALERTA, uBorda: ALERTA, uSobe: e, uA: .3 * solto });
        vidro(M.pernaA, { uCor: corpo, uSobe: sobe });
        for (let i = 0; i < 3; i++) { const q = (S.f.fluxo * .5 + i / 3) % 1, s = S.esc, d = S.desl, r = .16 + q * (.75 + S.f.alta * .9); S.esc = s * r; S.desl = d.map((x, j) => (x - hx[j]) / r); fio(M.anel, { uCor: k.map((x) => x * 1.1), uGrosso: 1 / r, uA: (1 - q) * (.6 + S.f.alta * .4) }); S.esc = s; S.desl = d; }
      },
      (c0, t, v) => {
        const c = Math.max(c0, S.f.alta * .72);
        ilumina([0, -1.1, 0], ALERTA, mix(1.6, .35, c), 2.2); S.borda = mixV([.62, .5, .66], [.94, .86, .74], c); const vd = mixV(cor(70, 58, 84), cor(78, 130, 130), c);
        if (c > 0) luz(M.haloSaida, { uCor: SOL, uA: c * .75 }, true);
        solido(M.poco, { uCor: mixV([.07, .04, .08], [.08, .2, .22], c), uBorda: [0, 0, 0], uForca: .8 }); luz(M.haloPoco, { uCor: ALERTA, uA: mix(1, .2, c) });
        solido(M.pista, { uCor: vd, uListra: 1, uForca: .55 });
        const s = S.a; for (let i = 0; i < 4; i++) { const p = estacao(i); S.a = s * (1 - suave(.1, .7, c) * .75); solido(M.poste, { uPos: p, uCor: mixV(mixV([.3, .32, .42], [.86, .36, .3], i / 3), vd, c), uForca: .5 }); } S.a = s;
        if (c > .02) for (let i = 0; i < 4; i++) { S.a = s * suave(.15 + i * .15, .4 + i * .15, c); solido(M.degrau, { uPos: degrau(i), uTam: 1.25, uCor: mixV([.5, .7, .66], SOL, i / 3), uForca: .2 }); } S.a = s;
        const an = S.f.roda, anda = (a) => [Math.cos(a) * .82, .05, Math.sin(a) * .82];
        if (c < .98) for (let i = 4; i >= 0; i--) (i ? vidro : solido)(M.boneco, { uPos: soma(anda(an - i * .2 * (1 - S.f.pausa)), [0, Math.abs(Math.sin(t * 4)) * .012 * (1 - S.f.pausa), 0]), uTam: 1.05, uCor: [.86, .94, .92], uA: (1 - suave(.1, .5, c)) * (i ? .75 - i * .14 : 1) });
        if (c > .1) { const q = (t * .22) % 4, n = Math.min(3, Math.floor(q)), m = suave(.45, 1, q - n), p = mixV(degrau(n), degrau(Math.min(3, n + 1)), n < 3 ? m : 0); solido(M.boneco, { uPos: soma(p, [0, .05 + Math.sin(m * Math.PI) * .07 * (n < 3 ? 1 : 0), 0]), uTam: 1.15, uCor: [.96, .97, .92], uA: suave(.4, .8, c) }); }
      },
      (c, t, v, ar) => {
        const k = mixV(ALERTA, SOL, c), pulsa = mix(1 + Math.sin(t * 3.2) * .05 + S.f.alta * .3 + S.f.pausa * .12, .78 + ar * .5, c);
        ilumina([0, 0, 0], k, mix(1.7 + Math.sin(t * 3.2) * .3, 1.1 + ar * .7, c), 1.1); S.borda = mixV([.7, .36, .42], [.6, .9, .82], c);
        luz(M.haloNucleo, { uCor: k, uA: .85 }, true);
        if (c > 0) { luz(M.haloAlto, { uCor: PAZ, uA: c * .5 }, true); fio(M.fioLuz, { uCor: [1, .94, .82], uA: c, uPulso: SOL, uVel: .2 }); }
        fio(M.ramos, { uCor: mixV([.62, .32, .38], [.42, .72, .68], c), uPulso: mixV([1, .72, .6], [1, .9, .7], c), uVel: .5 });
        solido(M.nucleo, { uCor: mixV([1, .42, .34], [1, .78, .52], c), uTam: pulsa, uBrilho: .6, uForca: .1, uBorda: [1, .86, .74] });
        for (let i = 0; i < 3; i++) { const q = c < .5 ? (S.f.fluxo * .45 + i / 3) % 1 : (i + 1) / 3.4 * (.5 + ar * .5); vidro(M.bolha, { uTam: .3 + q * (.85 + S.f.alta * .7), uCor: k.map((x) => x * .5), uBorda: k, uA: (1 - q) * .4, uForca: 0 }); }
      },
    ];
    const estacao = (i) => { const a = -.45 + i * TAU / 4; return [Math.cos(a) * .82, .0, Math.sin(a) * .82]; };
    const degrau = (i) => [-.66 + i * .42, .1 + i * .2, .5 - i * .24];
    function bolhas(c, t, f) {
      return [[-.62, .8, .1], [.5, .64, -.2], [-.72, .33, .35], [.62, .2, .3], [-.5, -.12, -.1], [.42, -.3, .45], [-.62, -.58, .3], [.56, -.76, 0]].map(([x, y, z], i) => {
        const a = Math.sin(t * .4 + i * 1.7) * .12 * (1 - c), p = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a) + Math.sin(t * .5 + i) * .025, z + Math.sin(t * .35 + i * 2) * .1 * (1 - c)];
        return { p: mixV(p.map((q) => q * (1 + f.alta * .45)), [(i % 2 ? 1 : -1) * (.98 + i * .03), y * 1.06, z - .5], suave(0, 1, c)), r: [.2, .16, .22, .15, .18, .2, .24, .15][i] * mix(1, .6, c), quente: i % 3 === 0 };
      });
    }

    /* a imagem em relevo, com vida por cima: brilho que pulsa, anéis, esferas, bolhas e poeira */
    function foto(c, t, k, ar) {               // cv: quanto da volta a rolagem já mostrou; c: soma também a voz
      const F = FOTO[k], cv = S.cv, Q = F.lado[cv > .5 ? 1 : 0], fl = S.f, vida = S.vida, s = S.esc, d = S.desl, k_ = mixV(ALERTA, SOL, c), r = Math.log(s) / Math.log(ZOOM), cb = S.cobre;
      const bat = k === 2 ? Math.exp(-(fl.coracao % 1) * 6) : .5 + .5 * Math.sin(t * mix(3.2, .9, c));
      S.borda = mixV([.5, .8, .82], [1, .86, .7], c); ilumina(Q.foco.map((v) => v * cb), k_, .8, 1);
      S.esc = s * cb; S.desl = d.map((v) => v / cb); const op = S.ondaP; S.ondaP = Q.foco; S.onda /= cb; S.c = cv;
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      const dedo = [0, 1].map((i) => (((i ? 1 - S.dedo[1] * 2 : S.dedo[0] * 2 - 1) - S.lente[2 + i]) * DIST / S.lente[i] / S.esc + S.desl[i]) / (i ? 2 : 3.556) + .5);
      poe(Q.m, { uIda: F.ida, uVolta: F.volta || F.ida, uTemVolta: F.volta ? 1 : 0, uVoz: Math.max(0, c - cv), uSolta: suave(-.28, -.02, r), uPulsa: (mix(.28, .14, c) * bat + fl.alta * .55) * vida, uSopro: fl.alta + fl.pausa * .35, uFoco: Q.uv, uRaio: F.gira, uAchata: k === 3 ? 2 : 1,
        uGiroFoto: Math.sin(fl.giro * 1.1) * [.55, .3, .5, .5, .5][k] * (1 - c * .7) * vida, uPerna: F.perna * Math.abs(Math.sin(t * 8)) * (1 - c) * (1 - fl.pausa) * vida, uPena: S.pena, uPenaY: mix(.5, S.pena > .8 && !F.largo ? .975 : .7, suave(-.2, 0, r)), uRespira: k === 4 ? mix(bat * .5, ar, c) : 0,
        uMar: [0, 1, 0, 0, 0][k] * cv * vida, uDedo: dedo, uDedoF: S.dedoF * suave(.9, .3, Math.abs(r)), uEmpurra: [0, 1, 0, .25, .5][k] });
      S.esc = s; S.desl = d; S.ondaP = op; S.onda *= cb; S.c = c;
      const fo = Q.foco.map((v) => v * cb);
      if (k === 1) for (const b of bolhas(c, t, fl)) vidro(M.bolha, { uPos: b.p, uTam: b.r * (1 + fl.pausa * .5), uA: .55 * (1 - fl.pausa * (1 - c)), uCor: mixV([.2, .4, .46], [.4, .62, .58], c), uForca: .5 });
      if (k === 2) for (let i = 0; i < 3; i++) { const q = (fl.fluxo * .5 + i / 3) % 1, e = S.esc, g = S.desl, R = .2 + q * (.9 + fl.alta * .9); S.esc = e * R; S.desl = g.map((x, j) => (x - fo[j]) / R); fio(M.anel, { uCor: k_, uGrosso: 1 / R, uA: (1 - q) * .5 }); S.esc = e; S.desl = g; }
      const saida = Math.max(c, fl.alta * .8);
      if (k === 3 && !F.volta && saida > .02) {
        gl.clear(gl.DEPTH_BUFFER_BIT); const a0 = S.a, g0 = S.gira; S.gira = S.tomba; ilumina([.2, .1, .3], SOL, .9, 1.2);
        for (let i = 0; i < 4; i++) { S.a = a0 * suave(.15 + i * .15, .4 + i * .15, saida); const co = mixV([.3, .55, .56], [.95, .74, .5], i / 3); solido(M.degrau, { uPos: degrau(i), uTam: 1.05, uCor: co, uA: .62 }); vidro(M.degrau, { uPos: degrau(i), uTam: 1.05, uCor: co, uBorda: SOL }); }
        S.a = a0 * suave(.5, .9, saida); const q = (t * .22) % 4, n = Math.min(3, Math.floor(q)), m = suave(.45, 1, q - n), p = mixV(degrau(n), degrau(Math.min(3, n + 1)), n < 3 ? m : 0);
        const pb = soma(p, [0, .05 + Math.sin(m * Math.PI) * .07 * (n < 3 ? 1 : 0), 0]);
        solido(M.boneco, { uPos: pb, uTam: .8, uCor: [.8, .82, .78], uA: .7 }); vidro(M.boneco, { uPos: pb, uTam: .8, uCor: [.8, .8, .76], uBorda: [1, .92, .8] }); S.a = a0; S.gira = g0;
      }
      if (k === 4) for (let i = 0; i < 3; i++) { const q = c < .5 ? (fl.fluxo * .45 + i / 3) % 1 : (i + 1) / 3.4 * (.5 + ar * .5); vidro(M.bolha, { uPos: fo, uTam: .3 + q * (.85 + fl.alta * .7), uCor: k_.map((x) => x * .4), uBorda: k_, uA: (1 - q) * .3, uForca: 0 }); }
    }

    const PLANOS = { ida: Cena.FUNDO_IDA, volta: Cena.FUNDO_VOLTA };
    /* estado igual ao de cena.js, mais olhar: [x, y] de -1 a 1 (mouse) */
    function desenhar(w, h, { z, calma: c, rolada: cv = c, t, ar = 0, semZoom = false, olhar = [0, 0], dedo = [.5, .5], dedoF = 0, forca = 1, rotulos = false, f = {} }) {
      f = { fluxo: t, giro: t * .35, coracao: t * 1.5, roda: t * .28, pausa: 0, alta: 0, desdePalma: 99, ...f };
      if (semZoom) z = Math.round(z);
      const L = Cena.lugar(w, h), u = L.u * 500, k0 = Math.min(3, Math.floor(z)), q = z - k0;   // u: pixels por unidade no plano central
      // cada cena tem o seu enquadramento; entre duas cenas ele muda junto com a câmera
      const quadro = (k) => {
        const F = FOTO[k]; if (!F) return { cx: L.cx, cy: L.cy, cobre: 1 };
        if (L.largo) return { cx: L.cx, cy: L.cy, cobre: Math.max((L.cx - .17) * w / (1.778 * u), Math.max(L.cy, 1 - L.cy) * h / u) * 1.07 * (F.largo || 1) };
        const [vis, xc] = F.celular, lar = w / vis, alt = lar / 1.778; return { cx: .5 + (.5 - xc) / vis, cy: alt > h * .36 ? (alt * .48 + 34) / h : .29, cobre: lar / (3.556 * u) };
      };
      const Q = [0, 1, 2, 3, 4].map(quadro), cx = mix(Q[k0].cx, Q[k0 + 1].cx, q), cy = mix(Q[k0].cy, Q[k0 + 1].cy, q);
      const focoDe = (k) => (FOTO[k] ? FOTO[k].lado[cv > .5 ? 1 : 0].foco.map((v) => v * Q[k].cobre) : FOCO[k]), fundoDe = (k, l) => (FOTO[k] ? FOTO[k].fundo[l] : (l ? PLANOS.volta : PLANOS.ida)[k].map((v) => v / 255));
      const vida = forca * mix(mix(.6, 1, z / 4), mix(.35, .6, z / 4), cv);      // cresce aos poucos na descida e diminui na volta
      const escurece = mix(1, .6, cv);                       // o texto claro precisa de fundo escuro também na volta
      const fundo = mixV(mixV(fundoDe(k0, 0), fundoDe(k0 + 1, 0), q), mixV(fundoDe(k0, 1), fundoDe(k0 + 1, 1), q), cv).map((v) => v * (FOTO[k0] ? escurece : 1));
      gl.clearColor(...fundo, 1); gl.enable(gl.BLEND); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const lente = [2 * u * DIST / w, 2 * u * DIST / h, 2 * cx - 1, 1 - 2 * cy], marcas = [];
      for (let k = 0; k < 5; k++) {
        const r = z - k; if (r < -1 || r > 1) continue;
        const a = r < 0 ? suave(-.8, -.25, r) : 1 - suave(.7, .99, r); if (a <= .004) continue;
        preparar(k);
        const e = ZOOM ** r; let desl = [0, 0, 0];
        if (r > 0) desl = focoDe(k).map((f) => f * (1 - ZOOM ** -r) / (1 - 1 / ZOOM));
        else if (r < 0) { const m = (1 - ZOOM ** -(1 + r)) / (1 - 1 / ZOOM); desl = focoDe(k - 1).map((f) => -f * (1 - m) * ZOOM ** (1 + r) / e); }
        const [g0, i0] = FOTO[k] ? [0, 0] : INCLINA[k], fr = FOTO[k] ? .55 : 1, yaw = g0 + (olhar[0] * .38 + (semZoom ? 0 : Math.sin(t * .23) * .07)) * fr, pit = i0 + (olhar[1] * .2 + (semZoom ? 0 : Math.sin(t * .17) * .03)) * fr;
        const [cy_, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pit), Math.sin(pit)];
        const pt = pit + .5, tomba = [cy_, Math.sin(pt) * sy, -Math.cos(pt) * sy, 0, Math.cos(pt), Math.sin(pt), sy, -Math.sin(pt) * cy_, Math.cos(pt) * cy_];
        S = { cv, vida, dedo, dedoF, tomba, gira: [cy_, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy_, cp * cy_], desl, esc: e, lente, t, c, a, fundo, cobre: Q[k].cobre, pena: L.largo ? .88 : .7, borda: PAZ, luz: [0, 0, 0], luzCor: [0, 0, 0], alcance: 1, f, ondaP: focoDe(k), onda: f.desdePalma * 1.25, ondaF: Math.exp(-f.desdePalma * .9) * suave(0, .25, f.desdePalma), ondaC: mixV([1, .86, .72], [1, .93, .8], c) };
        gl.clear(gl.DEPTH_BUFFER_BIT); (FOTO[k] ? foto : DESENHA[k])(c, t, k, ar);
        if (rotulos && a > .05 && Math.abs(r) < .55) {
          const St = S, na = (p, tb) => { const g = S; S = tb ? { ...St, gira: St.tomba } : St; const v = cam(p); S = g; return v[2] > -.3 ? null : [(cx + v[0] * u * DIST / -v[2] / w) * w, (cy - v[1] * u * DIST / -v[2] / h) * h, DIST / -v[2] * u / 500]; };
          marcas.push({ k, a: 1 - suave(.08, .34, Math.abs(r)), na, bolhas: k === 1 ? bolhas(c, t, f) : null, pausa: f.pausa, alta: f.alta, foto: FOTO[k] && { volta: !!FOTO[k].volta, pontos: FOTO[k].lado[cv > .5 ? 1 : 0].pontos?.map((p) => p.map((v) => v * Q[k].cobre)) }, estacao, degrau });
        }
      }
      // poeira por cima de tudo, parada no espaço da câmera
      S = { gira: [1, 0, 0, 0, 1, 0, 0, 0, 1], desl: [0, 0, 0], esc: 1, lente, t, c, a: 1, fundo, f, ondaP: [0, 0, 0], onda: 0, ondaF: 0, ondaC: [0, 0, 0] }; preparar(0);
      luz(M.poeira, { uCor: mixV([.6, .85, .88], SOL, c), uA: .5, uVento: .3 }, true);
      return { fundo: fundo.map((v) => v * 255), marcas, u: u / 500 };
    }
    return { desenhar, preparar, porImagem, poeVolta, carregarImagens, gl };
  }

  /* Texto e véu por cima do 3D, num canvas comum: assim as três línguas ficam nítidas. */
  function sobrepor(g, w, h, { fundo, marcas, u }, c, txt, topo = h * .6) {
    const rgba = (k, a) => `rgba(${k.map(Math.round).join(',')},${lim(a).toFixed(3)})`, tinta = [236, 244, 239];
    g.clearRect(0, 0, w, h); const largo = Cena.ehLargo(w, h);
    const v = largo ? g.createLinearGradient(w * .1, 0, w * .5, 0) : g.createLinearGradient(0, topo - 90, 0, topo + 6);
    v.addColorStop(largo ? 0 : 1, rgba(fundo, .92)); v.addColorStop(largo ? 1 : 0, rgba(fundo, 0)); g.fillStyle = v; g.fillRect(0, 0, w, h);
    const ida = 1 - suave(.1, .45, c), volta = suave(.55, .9, c); g.textAlign = 'center'; g.textBaseline = 'middle';
    const etiqueta = (linhas, x, y, px, a, pilula) => {
      if (a <= .01) return; px = Math.max(largo ? 14 : 13, px); g.font = `600 ${px.toFixed(1)}px Figtree, "Helvetica Neue", Arial, sans-serif`;
      const lw = Math.max(...linhas.map((l) => g.measureText(l).width)) + px * 1.2, lh = linhas.length * px * 1.2 + px * .7;
      x = lim(x, lw / 2 + 6, w - lw / 2 - 6); y = Math.max(y, lh / 2 + (largo ? 12 : 66));
      if (pilula) { g.fillStyle = rgba(pilula, .86 * a); g.beginPath(); g.roundRect(x - lw / 2, y - lh / 2, lw, lh, Math.min(lh / 2, 20)); g.fill(); }
      g.fillStyle = rgba(tinta, a); linhas.forEach((l, i) => g.fillText(l, x, y + (i - (linhas.length - 1) / 2) * px * 1.2 + px * .05));
    };
    const escuro = fundo.map((x) => x * .45);
    for (const m of marcas) {
      const em = (p, linhas, px, a, dy = 0, pil = escuro, tb = false) => { const q = m.na(p, tb); if (q) etiqueta(linhas, q[0], q[1] + dy * u, px * q[2], a * m.a, pil); };
      const desce = m.k === 1 && m.foto && !largo ? 30 / u : 0;
      if (m.k === 1) { m.bolhas.forEach((b, i) => { if (txt.frases[i]) em(b.p, [txt.frases[i]], 40, ida * (1 - m.pausa), desce, i % 3 ? escuro : [112, 40, 40]); });
        txt.calmas.forEach((f, i) => em([0, .72 - i * .36, .2], [f], 44, volta, desce, escuro)); }
      if (m.k === 2) [[[.1, .46, .3], 150, -40], [[-.02, .2, .1], -190, 10], [[.06, .02, .25], 210, 30], [[-.39, -.3, .12], -120, -70]].forEach(([p, dx, dy], i) => {
        if (m.foto) p = m.foto.pontos[i]; const q = m.na(p); if (!q) return; const x = q[0] + dx * u * 1.25, y = q[1] + dy * u;
        for (const [l, a] of [[txt.corpo[i], ida], [txt.corpoCalmo[i], volta]]) if (a > .01) { g.strokeStyle = rgba(tinta, .55 * a * m.a); g.lineWidth = 1.5; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(x, y); g.stroke(); etiqueta(l, x, y, 30 * q[2], a * m.a, escuro); } });
      if (m.k === 3) { const sai = suave(.2, .7, m.alta); txt.ciclo.forEach((l, i) => em(m.foto ? m.foto.pontos[i] : soma(m.estacao(i), [0, .07, 0]), l, 36, ida * (1 - sai))); if (m.foto?.volta) txt.degraus.forEach((l, i) => em(m.foto.pontos[i], l, 32, volta, i === 3 ? 0 : [34, -46, -44][i])); else txt.degraus.forEach((l, i) => em(soma(m.degrau(i), [.02, -.05, .25]), l, 32, Math.max(volta, sai), 34, escuro, !!m.foto)); }
      if (m.k === 4) em([0, m.foto ? -.5 : -.36, .2], c < .5 ? txt.alarme : txt.alarmeCalmo, 34, Math.max(ida, volta), 0);
    }
  }
  const formas = { pontoCabeca, malhaGrade, malhaVolume, capsula, junta, curvo, sorteio, suave, mix, lim };   // peças que mundo.js também usa
  return { criar, sobrepor, formas };
})();
if (typeof module !== 'undefined') module.exports = Cena3D;
