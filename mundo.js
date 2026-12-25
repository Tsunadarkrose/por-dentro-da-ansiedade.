/* Um mundo só, em 3D de verdade, em WebGL puro e sem biblioteca. A câmera anda por um caminho no espaço:
   a rolagem dá a posição u (0 a 9, um número por nível) e tudo o mais é geometria parada no mundo.
   Medidas: a abertura da cabeça fica na origem, no plano z = 0. Fora é z > 0, dentro é z < 0. */
const Mundo = (() => {
  const { sorteio, suave, mix, lim } = Cena3D.formas;
  const TAU = Math.PI * 2, R = 1.6;                              // R: raio da abertura
  const soma = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), tam = (a) => Math.hypot(...a), un = (a) => { const l = tam(a) || 1; return a.map((v) => v / l); };
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const mixV = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const CORAL = [1, .36, .27], SOL = [1, .62, .36];

  /* ---------- o caminho ---------- */
  const eixo = (z) => { const k = suave(-1.5, -9, z); return [Math.sin(z * .17) * 1.1 * k, Math.sin(z * .13 + 1) * .7 * k, z]; };   // o túnel faz curva
  function camera(u, plano) {                                           // curva suave que passa por todas as chaves
    let k = 1; while (k < plano.length - 1 && u > plano[k][0]) k++;
    const a = plano[k - 1], b = plano[k], h = b[0] - a[0], t = lim((u - a[0]) / h), t2 = t * t, t3 = t2 * t;
    const inc = (j, c) => { if (j <= 0 || j >= plano.length - 1) return 0; const [p, q, r] = [plano[j - 1], plano[j], plano[j + 1]], d1 = (q[c] - p[c]) / (q[0] - p[0]), d2 = (r[c] - q[c]) / (r[0] - q[0]); return d1 * d2 <= 0 ? 0 : 2 * d1 * d2 / (d1 + d2); };   // nunca passa do ponto
    const v = [1, 2, 3, 4, 5, 6].map((c) => (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * inc(k - 1, c) + (3 * t2 - 2 * t3) * b[c] + (t3 - t2) * h * inc(k, c));
    return { p: v.slice(0, 3), giro: v[3], incl: v[4], foco: v[5] };
  }

  /* ---------- programas ---------- */
  const COMUM = `precision highp float; uniform mat3 uV,uG; uniform vec3 uO,uP,uOndaP; uniform vec4 uLente; uniform float uT,uC,uOnda,uOndaF,uAlta,uAspecto,uDedoF,uVida; uniform vec2 uDedo;
    vec4 proj(vec3 v){ float n=.03,f=160.; return vec4(v.x*uLente.x-v.z*uLente.z, v.y*uLente.y-v.z*uLente.w, -(f+n)/(f-n)*v.z-2.*f*n/(f-n), -v.z); }
    vec3 cam(vec3 w){ return uV*(w-uO); }
    float onda(vec3 w){ float d=(length(w-uOndaP)-uOnda)*.55; return uOndaF*exp(-d*d); }`;
  const RUIDO = `float hs(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float rd(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }
    const mat3 GR=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6); float fbm(vec3 p){ p=GR*p; float a=rd(p)*.52; p=GR*p*2.03+3.; a+=rd(p)*.28; p=GR*p*2.05+7.; return a+rd(p)*.2; }`;
  // a abertura da cabeça é a única passagem entre fora e dentro: cada pixel só aparece se o olhar passar por ela
  const PORTAL = `uniform float uLado; uniform vec3 uO,uBocaN; uniform vec4 uBoca;
    bool passa(vec3 w){ if(uBoca.w<=0.) return true; float a=dot(uO-uBoca.xyz,uBocaN), b=dot(w-uBoca.xyz,uBocaN); if(a>=0.) return b>-.6; if(b<=0.) return false; vec3 h=mix(uO,w,-a/(b-a))-uBoca.xyz; return dot(h,h)<uBoca.w*uBoca.w; }
    bool cruza(vec3 w){ if(w.z*uO.z>=0.) return false; float t=uO.z/(uO.z-w.z); vec2 h=mix(uO,w,t).xy*vec2(1.,1.042); return dot(h,h)<${(R * R * 1.045).toFixed(3)}; }
    void portal(vec3 w){ if(!passa(w)) discard; bool c=cruza(w), dentro=uO.z<0.; if(uLado<.5){ if(!(dentro ? (w.z<0.) : c)) discard; } else if(uLado<1.5){ if(dentro ? !c : c) discard; } }`;
  const CEU = `uniform vec3 uFarol,uFarolCor; uniform float uC,uT,uFim;
    vec3 fora(vec3 d){ float n=fbm(d*3.1+vec3(uT*.012,0.,uT*.008)), v=smoothstep(.5,.9,1.-abs(fbm(d*vec3(3.,4.6,3.)+n*2.6+vec3(0.,uT*.01,0.))-.5)*3.2);
      float raio=pow(max(0.,dot(normalize(d.xy+vec2(.0,-1.6)),vec2(.0,-1.)))*1.,1.)*smoothstep(.0,.9,d.y+.25)*(.6+.4*sin(atan(d.x+.35,1.7-d.y)*46.));
      vec3 a=vec3(.008,.042,.055)+vec3(.012,.1,.115)*n*n+vec3(.03,.2,.21)*v*n*.75+vec3(.05,.24,.25)*max(0.,raio)*.5;
      float o=pow(max(0.,dot(d,normalize(vec3(.12,.02,1.)))),6.);
      float ho=exp(-abs(d.y+.06)*5.)*smoothstep(-.3,.8,d.z); vec3 b=mix(vec3(.03,.17,.19),vec3(.09,.32,.33),n)+vec3(.05,.11,.105)*v*n+vec3(1.,.5,.3)*(o*.3+ho*.3)+vec3(1.,.8,.55)*pow(max(0.,dot(d,normalize(vec3(.12,.05,1.)))),420.)*.9+vec3(.3,.32,.24)*max(0.,raio)*.35; return mix(a,b,uC); }
    vec3 dentro(vec3 d){ float n=fbm(d*2.6+vec3(0.,0.,uT*.012)), m=max(0.,dot(d,uFarol));
      vec3 a=vec3(.008,.022,.036)+vec3(.02,.075,.11)*n*n+vec3(.05,.03,.07)*pow(m,3.)*n+vec3(.018,.12,.135)*smoothstep(.45,.95,1.-abs(fbm(d*vec3(2.4,3.6,2.4)+n*2.2+vec3(uT*.008,0.,0.))-.5)*3.)*(.35+n)*.7, b=vec3(.022,.115,.13)+vec3(.04,.17,.18)*n+vec3(.5,.26,.15)*exp(-abs(d.y)*6.)*pow(m,4.)*.5;
      if(uFim>.5){ float y=d.y*9.; vec3 ce=mix(vec3(.98,.56,.36),vec3(.36,.5,.62),smoothstep(-.1,1.1,y)); ce=mix(ce,vec3(.16,.33,.47),smoothstep(.7,1.9,y)); float nu=fbm(vec3(d.x*22.+d.y*14.,d.y*70.,uT*.02)); return ce*.8+vec3(1.,.5,.35)*smoothstep(.5,.8,nu)*.35*smoothstep(-.1,.5,y)+vec3(1.,.72,.42)*exp(-length((d.xy-uFarol.xy)*vec2(1.,1.2))*16.)*.6; }
      return mix(a,b,uC)+uFarolCor*(pow(m,14.)*.09+pow(m,90.)*.12); }`;

  const V_FUNDO = `attribute vec2 p; varying vec2 vP; void main(){ vP=p; gl_Position=vec4(p,.99999,1.); }`;
  const F_FUNDO = `precision highp float; varying vec2 vP; uniform mat3 uV; uniform vec4 uLente; ${RUIDO}${PORTAL}${CEU}
    void main(){ vec3 r=vec3((vP.x-uLente.z)/uLente.x,(vP.y-uLente.w)/uLente.y,-1.); vec3 d=normalize(vec3(dot(uV[0],r),dot(uV[1],r),dot(uV[2],r)));
      bool c=cruza(uO+d*300.), i=uO.z<0.; vec3 k=(c==i)?fora(d):dentro(d); if(i&&c){ float s=uO.z*.03; k=mix(dentro(d),k,exp(-s*s)); } k+=(hs(vec3(gl_FragCoord.xy,uT))-.5)*.008; gl_FragColor=vec4(k,1.); }`;
  const V_FIO = COMUM + `attribute vec3 a,a2,b,b2; attribute vec4 k; attribute vec2 k2; uniform float uMorf,uMexe,uGrosso,uTorce,uAbre,uNo,uTensa; uniform vec3 uCentro;
    varying float vL,vS,vF,vC,vG,vO,vA; varying vec3 vW;
    vec3 lugar(vec3 p,vec3 q){ if(uTorce!=0.){ vec2 r=p.xy-uCentro.xy; float g=uTorce*(.25+1.2/(.6+length(r))); float c=cos(g),s=sin(g); p.xy=uCentro.xy+mat2(c,s,-s,c)*r; }
      vec3 w; if(uNo>.5){ float u=smoothstep(0.,1.,clamp(uMorf*1.45-k.w*.45,0.,1.)); vec3 c=p-uCentro, m=mix(uCentro+c*(1.+1.15*exp(-dot(c,c)*.9)),q,.3); w=mix(mix(p,m,u),mix(m,q,u),u); if(uTensa>0.){ vec3 e=w-uCentro; w=uCentro+e*vec3(1.-.1*uTensa,1.-.24*uTensa,1.-.2*uTensa)+uTensa*.16*vec3(0.,sin(e.x*2.6+k.w*21.),cos(e.x*2.1+k.w*17.)); } } else w=mix(p,q,uMorf); w+=uMexe*vec3(sin(uT*.55+k.w*40.+w.z*.45),cos(uT*.47+k.w*63.+w.z*.38),sin(uT*.4+k.w*20.+w.x*.5)*.6);
      return uG*w+uP; }
    void main(){ vec3 w=lugar(a,b), w2=lugar(a2,b2); float o=onda(w); vec3 v=cam(w), v2=cam(w2); vec3 ab=vec3(v.xy,0.)*(uAlta*.13+o*.1)*uAbre; v+=ab; v2+=vec3(v2.xy,0.)*(uAlta*.13+o*.1)*uAbre;
      vec4 P=proj(v); vec2 d=(P.xy/max(.05,P.w)-uDedo)*vec2(uAspecto,1.); float pt=exp(-dot(d,d)*9.)*uDedoF*step(0.,P.w)*exp(P.w*-.05); vec2 em=d/(length(d)+.08)*pt*min(P.w*.09,.8); v.xy+=em; v2.xy+=em;
      vec3 l=normalize(cross(v2-v+vec3(1e-6),v)); float dist=-v.z, larg=max(k.z*uGrosso,dist*.0016); v+=l*k.x*larg; vL=k.x; vS=k.y; vF=k.w; vC=k2.x; vG=k2.y; vW=w; vO=o+pt*.8; vA=min(1.,k.z*uGrosso/(dist*.0016)); gl_Position=proj(v); }`;
  const F_FIO = `precision highp float; varying float vL,vS,vF,vC,vG,vO,vA; varying vec3 vW; uniform vec3 uCorA,uCorB; uniform float uA,uNevoa,uFluxo,uPonta; ${PORTAL}
    void main(){ portal(vW); float dist=length(vW-uO), h=1.-vL*vL; vec3 c=mix(uCorA,uCorB,vC);
      float tubo=.10*h+.55*smoothstep(.55,.93,abs(vL))*(1.-smoothstep(.93,1.,abs(vL)))+.16*exp(-vL*vL*30.), luz=exp(-vL*vL*22.)*1.05+exp(-vL*vL*4.)*.22*h;
      float q=fract(vS*2.-uFluxo*.1+vF*7.), conta=exp(-pow((q-.5)*34.,2.)); float i=mix(luz,tubo,vG); c=c*i+(c*.6+vec3(.5,.45,.4))*conta*exp(-vL*vL*9.)*1.1; c*=1.+vO*.85;
      float f=exp(-pow(dist*uNevoa,1.7))*smoothstep(.12,1.1,dist)*mix(1.,smoothstep(0.,.08,vS)*smoothstep(1.,.9,vS),uPonta); gl_FragColor=vec4(c*uA*f*vA,1.); }`;

  // poeira de luz
  const V_PO = COMUM + `attribute vec3 p; attribute vec2 k; uniform float uPixel; varying float vA,vK; varying vec3 vW; void main(){ vec3 w=p+uVida*.5*vec3(sin(uT*.21+k.y*9.),sin(uT*.17+k.y*17.),cos(uT*.19+k.y*5.)); float o=onda(w); vec3 v=cam(w); vW=w; vK=k.y; gl_Position=proj(v);
      vec2 d=(gl_Position.xy/max(.05,gl_Position.w)-uDedo)*vec2(uAspecto,1.); gl_Position.xy+=d*exp(-dot(d,d)*9.)*uDedoF*.35*gl_Position.w; float s=k.x*uPixel/max(.05,-v.z); gl_PointSize=clamp(s,1.6,uPixel*.05); vA=min(1.,s/1.6)*(1.+o*3.)*smoothstep(.2,1.4,-v.z); }`;
  const F_PO = `precision highp float; varying float vA,vK; varying vec3 vW; uniform vec3 uCorA,uCorB; uniform float uA,uNevoa; ${PORTAL} void main(){ if(uLado>-.5) portal(vW); vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; gl_FragColor=vec4(mix(uCorA,uCorB,step(.6,fract(vK*7.)))*pow(1.-r,2.5)*vA*uA*exp(-pow(length(vW-uO)*uNevoa,1.7)),1.); }`;

  // placas viradas pra câmera: clarões e bolhas de vidro
  const V_TELA = `attribute vec2 p; varying vec2 vU; uniform vec2 uParte; void main(){ vU=(p*.5+.5)*(uParte.x>0.?uParte:vec2(1.)); gl_Position=vec4(p,0.,1.); }`;
  const F_BORRA = `precision highp float; varying vec2 vU; uniform sampler2D uTex; uniform vec2 uPasso; uniform float uCorte; void main(){ vec3 s=vec3(0.); for(int i=-5;i<=5;i++){ float f=float(i); vec3 c=texture2D(uTex,vU+uPasso*f).rgb; s+=max(c-uCorte,0.)*exp(-f*f*.1); } gl_FragColor=vec4(s*.183,1.); }`;
  const F_SOMA = `precision highp float; varying vec2 vU; uniform sampler2D uTex; uniform float uA; void main(){ gl_FragColor=vec4(texture2D(uTex,vU).rgb*uA,1.); }`;

  // celular: a cena é desenhada fora da tela, no tamanho que o aparelho aguenta, e aqui vai pra tela já com o brilho, numa passada só
  const V_FIM = `attribute vec2 p; varying vec2 vU,vB; uniform vec2 uParte; void main(){ vB=p*.5+.5; vU=vB*uParte; gl_Position=vec4(p,0.,1.); }`;
  const F_FIM = `precision highp float; varying vec2 vU,vB; uniform sampler2D uTex,uImg2,uBase2; uniform vec2 uTeto,uPasso; uniform float uA,uCorte; vec3 l(vec2 d){ return texture2D(uTex,clamp(vU+d*uPasso,vec2(0.),uTeto)).rgb; }
    void main(){ vec3 c=l(vec2(0.)), n=l(vec2(0.,1.)), s=l(vec2(0.,-1.)), e=l(vec2(1.,0.)), o=l(vec2(-1.,0.)), mi=min(c,min(min(n,s),min(e,o))), ma=max(c,max(max(n,s),max(e,o)));      // realce que respeita o contraste em volta: não cria halo nem estoura a luz
      vec3 k=-sqrt(clamp(min(mi,1.-ma)/max(ma,vec3(.004)),0.,1.))*uCorte; c=clamp((c+(n+s+e+o)*k)/(1.+4.*k),mi*.9,ma*1.08); if(uA>0.) c+=(texture2D(uImg2,vB).rgb+texture2D(uBase2,vB).rgb)*uA; gl_FragColor=vec4(c,1.); }`;

  /* ---------- formas ---------- */
  function fios(lista) {
    let nv = 0, ni = 0; for (const { a } of lista) { nv += a.length * 2; ni += (a.length - 1) * 6; }
    const d = new Float32Array(nv * 18), idx = new Uint32Array(ni); let o = 0, q = 0, base = 0;
    for (const { a, b = a, w, f = 0, c = 0, g = 0 } of lista) {
      const m = a.length, prox = (l, i) => (i < m - 1 ? l[i + 1] : soma(l[i], soma(l[i], l[i - 1], -1)));
      for (let i = 0; i < m; i++) {
        const a2 = prox(a, i), b2 = b === a ? a2 : prox(b, i), s = i / (m - 1);
        for (const l of [-1, 1]) { for (const p of [a[i], a2, b[i], b2]) { d[o++] = p[0]; d[o++] = p[1]; d[o++] = p[2]; } d[o++] = l; d[o++] = s; d[o++] = w; d[o++] = f; d[o++] = c; d[o++] = g; }
        if (i) { const e = base + i * 2; idx.set([e - 2, e - 1, e, e - 1, e + 1, e], q); q += 6; }
      }
      base += m * 2;
    }
    return { d, idx };
  }
  const passeio = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

  /* feixes: poucos cordões grossos, cada um com vários fios trançados. É o que dá o desenho das imagens */
  function tunel() {                                             // da abertura até a sala dos pensamentos
    const s = sorteio(41), l = [];
    for (let b = 0; b < 19; b++) {
      const f0 = b / 19 * TAU + s() * .3, r1 = 1.75 + s() * 1.9, r2 = 4.5 + s() * 4, tw = 1.5 + s() * 1.3, fase = s(), on = .15 + s() * .45, z0 = -.25 - (b % 3 ? s() * 1.2 : s() * 6), z1 = -14 - s() * 8, quente = s() < .5, n = 7 + Math.floor(s() * 6);
      for (let i = 0; i < n; i++) {
        const o = i / n * TAU, esp = .1 + s() * .34, tr = (s() - .5) * 9, ff = s(), vidro = i === 0;
        l.push({ a: passeio(56, (t) => { const z = mix(z0, z1, t), k = suave(-.2, -5, z), abre = .35 + .9 * Math.abs(Math.sin(t * 4.2 + fase * 7)) + t * .8, r = mix(mix(1.78, r1, k), r2, suave(-8, -20, z)) + Math.sin(z * .55 + fase * 30) * on * k, a = f0 + tw * t + Math.sin(z * .3 + fase * 9) * .3, e = eixo(z), g = o + tr * t, d = vidro ? 0 : esp * abre;
          return [e[0] + Math.cos(a) * r + Math.cos(g) * d, e[1] + Math.sin(a) * r + Math.sin(g) * d, z + Math.sin(g * 1.3) * d]; }), w: vidro ? .16 + s() * .2 : .018 + s() * .032, f: ff, c: quente ? .6 + s() * .4 : s() * .3, g: vidro ? 1 : 0 });
      }
    }
    for (let b = 0; b < 22; b++) {                               // ramos que saem da parede em curva e se abrem pros lados
      const z = -1.6 - s() * 15, f0 = s() * TAU, e = eixo(z), r = 1.9 + s() * 1.4, len = 3 + s() * 5, c1 = 1 + s() * 1.6, c2 = -2 - s() * 5, fase = s(), quente = s() < .4;
      for (let i = 0; i < 4; i++) { const da = (i - 1.5) * .22, dl = 1 + (s() - .5) * .5; l.push({ a: passeio(26, (t) => { const a = f0 + c1 * t ** 1.5 + da * t * t * 2, q = r + len * dl * t ** 1.6 + Math.sin(t * 5 + fase * 9) * .2; return [e[0] + Math.cos(a) * q, e[1] + Math.sin(a) * q, z + c2 * t + da * 3 * t + Math.sin(t * 6 + fase * 9) * .3]; }), w: i ? .016 + s() * .03 : .1 + s() * .1, f: s(), c: quente ? .8 : s() * .3, g: i ? 0 : 1 }); }
    }
    return l;
  }
  /* os nós dos pensamentos: cada fio tem dois desenhos com os mesmos pontos, um embolado e um solto, e a voz leva de um pro outro */
  const NOS = [[.425, .2, 6.4, .5, .95], [.62, .33, 8.2, -.7, 1.05], [.42, .7, 7.4, -.35, 1], [.605, .77, 6, .6, .85]];      // onde fica na imagem, a que distância, inclinação e tamanho
  const centroNo = ([u, v, d]) => soma(FOTOS[2].p, [(u - .5) * ASP / FOTOS[2].g * d, (.5 - v) / FOTOS[2].g * d, -d]);
  function no([, , , gira, raio_], c, semente) {
    const s = sorteio(semente), l = [], cg = Math.cos(gira), sg = Math.sin(gira), poe = (x, y, z) => [c[0] + x * cg - y * sg, c[1] + x * sg + y * cg, c[2] + z], n = 12, cima = NOS[Math.round((semente - 11) / 3)][1] < .45 ? 1 : -1, g2 = gira * .22, c2 = Math.cos(g2), s2 = Math.sin(g2), voltas = 2 + semente % 2;
    for (let i = 0; i < n; i++) {
      const f = s(), o = i / n * TAU, grosso = i < 2, d1 = (s() - .5) * .34, d2 = (s() - .5) * .34, r1 = raio_ * (.62 + s() * .5), fase = s() * .7, alto_ = (i - (n - 1) / 2) * .17 * raio_, on = s() * TAU, L = 3.1 + s() * .8, quente = i % 3 !== 1, torce = s() < .5 ? 1 : -1;
      const a = passeio(110, (t) => { const x = mix(-L, L, t), k = suave(.2, .36, t) * (1 - suave(.64, .8, t)), h = (t - .5) / .3, th = h * TAU * voltas * .5 * torce + fase, q = r1 * (.62 + .38 * Math.cos(th * 1.5 + o));
        const X = Math.cos(th) * q + d1, Y = Math.sin(th) * q + d2, Z = r1 * .55 * Math.sin(th * 1.5 + o); return poe(mix(x, X, k), mix(alto_ * .35 + Math.sin(x * 1.1 + on) * .12, Y, k), mix(d1, Z, k)); });
      const b = passeio(110, (t) => { const x = mix(-L, L, t); const y = alto_ * 1.25 + cima * (.75 - x * x * .13) + Math.sin(x * .9 + .6 + i * .05) * .16, z = Math.sin(x * .6 + on) * .3; return [c[0] + x * c2 - y * s2, c[1] + x * s2 + y * c2, c[2] + z]; });
      l.push({ a, b, w: grosso ? .13 + s() * .05 : .022 + s() * .03, f, c: quente ? .85 + s() * .15 : s() * .3, g: grosso ? 1 : 0 });
    }
    return l;
  }

  /* ---------- as imagens como superfície do mundo ----------
     Cada imagem é projetada, do ponto de onde foi "fotografada", sobre camadas em profundidades diferentes.
     Parada nesse ponto, a câmera vê a imagem original. Quando anda, as camadas se separam de verdade.
     camadas de fio: base escura + fios quentes + fios frios + o resto. Somadas, dão a imagem de volta. */
  const ASP = 1672 / 941, PXU = 173.75, FOTO1 = [(836 - 869) / PXU, (349 - 470.5) / PXU], ZF1 = 941 / PXU * 1.2;       // g = 1.2
  const FOTOS = {
    1: { p: [...FOTO1, ZF1], giro: 0, g: 1.2, foco: [.5205, .4], celular: [.56, .465] },
    2: { p: [.35, .1, -15], giro: 0, g: .98, foco: [.511, .457], celular: [.36, .512, .55] },
    3: { p: null, giro: 0, g: 1, foco: [.52, .352], celular: [.44, .475], lugar: [.63, 1.03] },
    4: { p: null, giro: 0, g: 1, foco: [.4995, .551], celular: [.75, .5], lugar: [.67, .92] },
    5: { p: null, giro: 0, g: 1, foco: [.5012, .475], celular: [.4, .5], lugar: [.61, 1.06] },
  };
  /* um caminho só: a câmera segue o raio da luz central de uma cena até a luz central da próxima. raio(k): direção dessa luz */
  const raio = (k) => { const F = FOTOS[k]; return [(F.foco[0] - .5) * 1672 / 941 / F.g, (.5 - F.foco[1]) / F.g, -1]; }, IDA = { 2: [25, 5], 3: [23, 5], 4: [33, 5] }, BOCA = { 2: [11, .15], 3: [8.45, .064], 4: [19, .06] };      // BOCA: a que distância fica a entrada do túnel, e o raio dela na imagem
  for (const k of [2, 3, 4]) { const [a, b] = IDA[k]; FOTOS[k + 1].p = soma(soma(FOTOS[k].p, raio(k), a), raio(k + 1), b); }
  /* de 3A pra 3B a postura muda de verdade: cada ponto do corpo sabe onde está nas duas imagens (em pixels) */
  const POSTURA = [[810,18,803,18],[735,62,728,62],[707,97,708,95],[703,152,706,157],[750,168,750,168],[888,90,885,90],[847,160,846,165],[905,174,912,224],[1010,270,952,268],[1050,370,966,352],[1080,450,970,432],[1093,520,1006,522],[1060,600,985,600],[740,228,752,256],[737,265,740,300],[770,330,744,350],[785,420,742,420],[800,225,790,226],[870,330,832,332],[875,400,812,436],[885,420,905,420],[915,492,945,470],[800,455,850,456],[705,455,758,478],[612,470,556,486],[640,424,590,462],[650,515,648,506],[800,495,800,506],[635,535,617,535],[700,585,690,583],[850,606,850,606],[1106,618,1106,618],[850,628,850,628],[610,700,602,700],[670,760,664,760],[585,780,582,780],[455,868,455,868],[626,872,626,872],[885,880,885,880],[1108,874,1108,874],[1060,848,1060,848],[400,0,400,0],[1200,0,1200,0],[400,940,400,940],[1200,940,1200,940],[400,470,400,470],[1200,470,1200,470]];
  function dobra(pares) {                                    // interpolação suave (placa fina) dos pares acima
    const n = pares.length, P = pares.map((p) => p.map((v) => v / 1000)), U = (d2) => (d2 < 1e-12 ? 0 : d2 * Math.log(d2)), A = Array.from({ length: n + 3 }, () => new Float64Array(n + 5));
    for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] = U((P[i][0] - P[j][0]) ** 2 + (P[i][1] - P[j][1]) ** 2) + (i === j ? 2e-5 : 0); A[i][n] = A[n][i] = 1; A[i][n + 1] = A[n + 1][i] = P[i][0]; A[i][n + 2] = A[n + 2][i] = P[i][1]; A[i][n + 3] = P[i][2] - P[i][0]; A[i][n + 4] = P[i][3] - P[i][1]; }
    const m = n + 3; for (let c = 0; c < m; c++) { let q = c; for (let i = c + 1; i < m; i++) if (Math.abs(A[i][c]) > Math.abs(A[q][c])) q = i; [A[c], A[q]] = [A[q], A[c]]; for (let i = 0; i < m; i++) if (i !== c) { const f = A[i][c] / A[c][c]; if (f) for (let j = c; j < m + 2; j++) A[i][j] -= f * A[c][j]; } }
    const X = A.map((l, i) => [l[m] / l[i], l[m + 1] / l[i]]); return (x, y) => { x /= 1000; y /= 1000; const r = [0, 1].map((k) => X[n][k] + X[n + 1][k] * x + X[n + 2][k] * y + P.reduce((s, p, i) => s + X[i][k] * U((p[0] - x) ** 2 + (p[1] - y) ** 2), 0)); return [(x + r[0]) * 1000, (y + r[1]) * 1000]; };
  }
  /* a pista em perspectiva e o poço no meio dela, medidos na imagem */
  /* o caminho entre a cena k e a próxima: reto até a boca, uma curva dentro do túnel, reto na chegada. d: distância percorrida */
  const TUBO = 14.8, percurso = (k, d) => { const [x, y] = IDA[k], n = x + y, p = d < x ? soma(FOTOS[k].p, raio(k), d) : soma(FOTOS[k + 1].p, raio(k + 1), d - n), c = Math.sin(Math.PI * lim((d - BOCA[k][0]) / TUBO)) ** 2, l = k === 3 ? -1 : 1; return [p[0] + 2.3 * c * l, p[1] - .7 * c, p[2]]; };
  const distPista = (v) => 1 / mix(.087, .139, lim((v - .09) / .6));
  const poco4 = (u, v) => { const x = u * 1672 - 835, y = v * 941 - 518, a = 520, b = 212, gx = 2, gy = 157, d = distPista(v), A = (x / a) ** 2 + (y / b) ** 2, B = 2 * (gx * x / a / a + gy * y / b / b), C = (gx / a) ** 2 + (gy / b) ** 2 - 1; if (A < 1e-7) return 26; const q = 2 * A / (-B + Math.sqrt(B * B - 4 * A * C)); return q < 1 ? mix(26, d, q ** .6) : d; };
  const fund4 = (u, v) => mix(19, poco4(u, v), suave(.068, .17, Math.hypot((u - .4995) * 1672 / 941, v - .551)));
  const fund6 = (u, v) => mix(fund4(u, v), mix(9, 18, lim((.4 - v) / .4)), suave(.9, .935, u) * suave(.42, .34, v));
  const fund5 = (u, v) => { const R = Math.hypot((u - .5) * 1.7768, v - .475), d = mix(20, 6.5, suave(.35, .95, R)); return v > .745 ? Math.min(d, Math.max(3.4, 1.9 / (v - .72))) : d; };
  const TRILHA = [[1320, 536], [1440, 480], [1530, 425], [1600, 362], [1641, 290], [1634, 230], [1590, 168], [1546, 128], [1546, 90], [1582, 48], [1640, 0]];
  /* as quatro estações do ciclo na imagem, e o arco de uma até a seguinte: ângulo de saída, sentido e tamanho, no plano da pista */
  const ESTACOES = [[.437, .69], [.86, .325], [.5, .093], [.125, .325]], angulo = ([u, v]) => { const x = [u * 1672 - 835, v * 941 - 518], r = [520, 212], c = [-2, -157], p = (a, b) => a[0] * b[0] / r[0] ** 2 + a[1] * b[1] / r[1] ** 2, A = p(x, x), B = -2 * p(c, x), C = p(c, c) - 1, q = 2 * A / (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))); return Math.atan2((x[1] - c[1] * q) / r[1], (x[0] - c[0] * q) / r[0]); };
  const arco = (i, avanco = 1) => { const a = angulo(ESTACOES[i]), d = angulo(ESTACOES[(i + 1) % 4]) - a, w = Math.atan2(Math.sin(d), Math.cos(d)); return [a, Math.sign(w), Math.abs(w) * avanco]; };
  const TRILHA_ = (t) => rede(TRILHA)(t), ondeAnda = (th) => [835 + 640 * Math.cos(th), 378 + 270 * Math.sin(th)], ANDA0 = .996;
  const BOLHAS_IMG = {"2A": [[0.1447, 0.1594, 0.0496], [0.2542, 0.1158, 0.0102], [0.7949, 0.2136, 0.0185], [0.927, 0.4687, 0.0341], [0.8977, 0.0744, 0.0185], [0.2931, 0.4155, 0.0096], [0.7626, 0.1456, 0.0078], [0.1561, 0.7269, 0.0407], [0.2841, 0.7694, 0.0114], [0.747, 0.6174, 0.0144], [0.0227, 0.8661, 0.0191], [0.8911, 0.932, 0.1184]], "2B": [[0.1453, 0.1594, 0.0484], [0.2536, 0.1137, 0.0096], [0.7943, 0.2125, 0.0179], [0.9264, 0.4697, 0.0341], [0.7464, 0.6164, 0.015], [0.1567, 0.7269, 0.0401], [0.2835, 0.7683, 0.0114], [0.0227, 0.865, 0.0179], [0.9061, 0.9596, 0.1411]]};
  const V_FOTO = COMUM + `attribute vec3 k; uniform vec3 uPP; uniform vec2 uProj; uniform float uGiroP,uRaso,uRasoD; varying vec2 vU; varying vec3 vW;
    void main(){ vec3 r=vec3((k.x-.5)*uProj.x,(k.y-.5)*uProj.y,-1.)*mix(k.z,uRasoD+k.z*.1,uRaso); if(uGiroP>1.) r.xz=-r.xz; vec3 w=uPP+r; vU=k.xy; vW=w; gl_Position=proj(cam(w)); }`;
  const V_ANEL = COMUM + `attribute vec2 p; uniform vec3 uPP,uCirc,uVai; uniform vec2 uProj; uniform float uGiroP,uFund; varying vec2 vU; varying vec3 vW;
    void main(){ vec2 u=uCirc.xy+p*uCirc.z*1.1*vec2(1.,${(1672 / 941).toFixed(5)}); vec3 r=vec3((u.x-.5)*uProj.x,(u.y-.5)*uProj.y,-1.)*uFund; if(uGiroP>1.) r.xz=-r.xz; vec3 w=uPP+r+uVai; vU=u; vW=w; gl_Position=proj(cam(w)); }`;
  const F_FOTO = `precision highp float; varying vec2 vU; varying vec3 vW; uniform sampler2D uImg,uBase,uImg2,uBase2,uMasc; uniform float uModo,uMostra,uPena,uPenaY,uJanela,uMistura,uGiraF,uRaio,uFluxo,uPulsa,uOndaR,uOndaF,uDedoF,uEmpurra,uVoz,uAspecto,uVida,uT,uNear,uMar,uLabio,uAlta,uAneis,uIris,uRoda,uCorre,uLuzF,uExpande,uOndula,uAnsia,uFio,uBorda; uniform vec3 uBeira; uniform vec2 uFoco,uDedo,uTela; uniform vec3 uCirc; ${PORTAL}
    vec2 esp(vec2 u){ u=abs(u); return 1.-abs(1.-u); }                      // espelha pra fora das bordas
    vec3 doura(vec3 a){ float q=clamp((a.r-max(a.g*.95,a.b))*3.,0.,1.); return mix(a*vec3(.96,1.08,1.05),vec3(a.r*1.05,a.r*.8+a.g*.12,a.r*.52),q); }
    vec3 camada(vec3 im,vec3 ba,float m){ vec3 f=max(im-ba,0.); float lu=max(f.r,max(f.g,f.b)), q=smoothstep(-.02,.1,f.r-f.b), l=smoothstep(.05,.2,lu); return m<.5?ba+f*(1.-q)*(1.-l):f*(m<1.5?q:(1.-q)*l); }
    vec3 colhe(vec2 u,float R,float beira){ vec2 s=esp(u); vec3 c=camada(texture2D(uImg,s).rgb,texture2D(uBase,s).rgb,uModo); c=mix(c,doura(c),uVoz); if(uModo<.5) c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.55,1.05,1.15),(1.-beira)*.35);
      if(uMistura>0.){ float ab=uMistura*1.7; c=mix(c,camada(texture2D(uImg2,s).rgb,texture2D(uBase2,s).rgb,uModo),1.-smoothstep(ab-.55,ab,R)); } return c; }
    vec2 corre(vec2 u,float R,float p){ float g=uRoda*p*(1.-smoothstep(uRaio*.05,uRaio*1.5,R)); vec2 d=(u-uFoco)*vec2(${(1672 / 941).toFixed(5)},1.); d=mat2(cos(g),sin(g),-sin(g),cos(g))*d*(1.-uExpande*p*smoothstep(.62,.36,R)); return uFoco+d/vec2(${(1672 / 941).toFixed(5)},1.)-vec2(uCorre,uCorre*.18*sin(u.x*11.+uT*.3))*p*(uExpande>0.?smoothstep(.45,.65,R):smoothstep(.04,.3,R)); }
    void main(){ portal(vW); vec2 mp=abs(vU-.5)*2.; float mk=(1.-smoothstep(uPena,uPena+.38,mp.x))*(1.-smoothstep(uPenaY,uPenaY+.3,mp.y))*uMostra*smoothstep(uNear*.25,uNear,length(vW-uO)), mz=0.; if(uIris>0.){ mz=length((vU-uFoco)*vec2(${(1672 / 941).toFixed(5)},1.)); mk*=smoothstep(uIris-.006,uIris+.002,mz); } if(mk<.004) discard; vec2 k=vec2(${(1672 / 941).toFixed(5)},1.), u=vU, d=(u-uFoco)*k; float R=length(d);
      float g=uGiraF*(1.-smoothstep(uRaio*.1,uRaio,R)); vec2 q=mat2(cos(g),sin(g),-sin(g),cos(g))*d; u+=(q-d)/k; u-=d/k*uAlta*.085*exp(-R*R*5.); u.y+=uMar*.006*sin(u.x*9.+u.y*5.+uFluxo*.7)*smoothstep(.02,.3,R);
      vec2 t=gl_FragCoord.xy/uTela*2.-1., dd=(t-uDedo)*vec2(uAspecto,1.); float pt=exp(-dot(dd,dd)*9.)*uDedoF; u-=(dd*.045+vec2(-dd.y,dd.x)*.03)*pt*uEmpurra/k;
      float a=1.; if(uJanela>.5){ vec2 e=(u-vec2(.51974,.62912))*vec2(1672./279.,941./267.5); float z=length(e); if(z>uLabio){ if(z>1.7) discard; u=vec2(.51974,.62912)+e/z*(uLabio*2.-.01-z)/vec2(1672./279.,941./267.5); a=smoothstep(1.8,1.2,z); } }
      vec2 s=esp(u), fo=max(abs(u-.5)-.5,0.); float beira=1.-smoothstep(.02,uBorda,max(fo.x,fo.y)); vec3 c; if(uModo>.5&&uModo<2.5&&beira<.004) discard;
      if(uModo<3.5){
        if(uModo>.5&&uVida>0.){ u+=uVida*uOndula*.0075*vec2(sin(u.y*13.+uT*.7+uModo*2.),cos(u.x*11.-uT*.6+uModo*1.7))*smoothstep(.03,.25,R); if(abs(uRoda)+abs(uCorre)+uExpande>.001){ float f=fract(uT*.085), h=fract(f+.5); c=mix(colhe(corre(u,R,f-.5),R,beira),colhe(corre(u,R,h-.5),R,beira),abs(2.*f-1.)); } else c=colhe(u,R,beira);
          float v=sin(u.x*21.+sin(u.y*15.+uT*.8)*1.6-uT*1.5)*sin(u.y*17.+uT*.9+sin(u.x*9.)*1.3); c*=1.+uVida*.5*v; c*=beira; }
        else { c=colhe(u,R,beira); if(uModo>.5) c*=beira; } }
      else if(uModo<4.5) c=texture2D(uImg,s).rgb;                                                                // fundo ou paisagem inteira
      else if(uModo<5.5){ c=texture2D(uImg,s).rgb; { vec3 n=texture2D(uBase,s).rgb*2.-1.; n.z=sqrt(max(.04,1.-dot(n.xy,n.xy))); vec3 lz=normalize(vec3(uDedo-t,.8)), l0=normalize(vec3(.1,.5,.9)); c*=1.+uLuzF*.55*(dot(n,lz)-dot(n,l0)); c+=uLuzF*vec3(.75,.9,1.)*.16*pow(max(dot(reflect(-lz,n),vec3(0.,0.,1.)),0.),14.); } vec2 e=(vU-vec2(.51974,.62912))*vec2(1672./279.,941./267.5); a=texture2D(uMasc,s).r*smoothstep(1.,1.008,length(e))*(1.-uMistura*(1.-smoothstep(.02,.26,vU.y))); }                                    // a cabeça, com o recorte
      else { float z=length((u-uCirc.xy)*vec2(1.,1./${(1672 / 941).toFixed(5)}))/uCirc.z, w=uCirc.z*1672.>50.?.16:.24; a=clamp((z-(1.-w*1.6))/(w*.7),0.,1.)*clamp((1.05-z)/.035,0.,1.); c=mix(texture2D(uImg,s).rgb,texture2D(uImg2,s).rgb,uMistura); }
      if(uAnsia>0.){ float y=exp(-R*R*(uModo<4.5?2.6:9.)), an=pow(.5+.5*sin(R*17.-uT*3.4),5.)*smoothstep(1.15,.3,R); c+=vec3(1.,.27,.2)*uAnsia*(y*(uModo<4.5?.42:.3)+(uModo<4.5?an*.13:0.)); c=mix(c,vec3(dot(c,vec3(.4,.4,.2)))*vec3(1.1,.72,.74),uAnsia*.28*step(uModo,4.5)); } if(a<.004) discard; float hot=clamp((c.r-max(c.g*.9,c.b))*2.4,0.,1.), l=dot(c,vec3(.333)); c+=c*hot*uPulsa; c*=1.+.45*l*pow(max(0.,sin(R*15.-uFluxo*2.6)),6.)*1.5*uVida*(1.-uAneis)*step(uModo,3.5); c+=c*pt*.5; float o=(R-uOndaR)*6.; c+=(c*.8+vec3(.05,.04,.03))*uOndaF*exp(-o*o);
      if(uIris>0.){ float e=(mz-uIris)*uFio; c+=uBeira*exp(-e*e)*step(uModo,.5); } a*=mk;
      gl_FragColor=vec4(c*a,uModo>.5&&uModo<3.5?0.:a); }`;

  /* recortes (corpo, perna, pista, núcleo) e a pessoa que anda: a imagem A vira a B por mistura, por onda ou num ponto só */
  const V_FIG = COMUM + `attribute vec3 k; attribute vec3 k2; uniform vec3 uPP,uEixo; uniform vec2 uProj; uniform float uGiroP,uMove,uTreme,uPerna,uRaso,uRasoD,uResp,uGira,uSobe; varying vec2 vU,vU2,vI; varying vec3 vW;
    void main(){ vec3 z=mix(k,k2,uMove); vec2 p=z.xy, q=(k.xy-vec2(.389,.49))*vec2(1.777,1.); p.y+=uTreme*exp(-dot(q,q)*150.); p.y+=uPerna*(1.-smoothstep(.05,.105,abs(k.x-.335)))*smoothstep(.05,.16,k.y)*(1.-smoothstep(.46,.62,k.y));
      vec2 pe=(p-vec2(.53,.66))*vec2(1.777,1.); float pp=exp(-dot(pe,pe)*22.); p+=(p-vec2(.545,.6))*uResp*.045*pp; p.y+=uResp*(.0055*smoothstep(.55,.8,p.y)); p.x+=uResp*.003*smoothstep(.78,.95,p.y);
      vec3 r=vec3((p.x-.5)*uProj.x,(p.y-.5)*uProj.y,-1.)*mix(z.z-uResp*.12*pp,uRasoD+z.z*.1,uRaso); r.y+=uSobe; vec3 w=uPP+r; if(uGira!=0.){ vec3 c=uPP+uEixo; vec3 l=w-c; float g=uGira*(1.-uRaso); w=c+vec3(l.x*cos(g)+l.z*sin(g),l.y,l.z*cos(g)-l.x*sin(g)); } vU=k.xy; vU2=k2.xy; vI=p; vW=w; gl_Position=proj(cam(w)); }`;
  /* o túnel entre duas cenas: um tubo de verdade, forrado com os fios dos pensamentos */
  const V_TUBO = COMUM + `attribute vec3 p; attribute vec3 k; varying vec3 vW,vK; void main(){ vW=p; vK=k; gl_Position=proj(cam(p)); }`;
  const F_TUBO = `precision highp float; varying vec3 vW,vK; uniform sampler2D uImg,uBase,uImg2,uBase2; uniform float uT,uFim,uC,uVida,uAlta,uOndaF,uOnda,uClarao; uniform vec3 uFarolCor; ${PORTAL}
    float tri(float x){ return abs(fract(x)*2.-1.); }
    vec3 fio(vec2 u){ vec3 a=max(texture2D(uImg,u).rgb-texture2D(uBase,u).rgb,0.); if(uC>.01) a=mix(a,max(texture2D(uImg2,u).rgb-texture2D(uBase2,u).rgb*.92,0.)*1.1,uC); return a; }
    vec2 pol(float R,float t){ return vec2(.511,.543)+R*vec2(cos(t)*.5628,sin(t)); }
    void main(){ portal(vW); float L=vK.y, t=vK.x*6.28318, g=uT*uVida;
      vec3 f=fio(pol(.13+.3*tri(L*.055-g*.012),t+L*.2+g*.05))+.5*fio(pol(.17+.27*tri(L*.081+.37-g*.017),t+2.2+L*.13-g*.03));
      float d=length(vW-uO), fim=uFim-L, lu=max(f.r,max(f.g,f.b));
      vec3 c=mix(vec3(.022,.062,.085),vec3(.1,.26,.26),uC)*(1.+.5*sin(t*3.+L*.8)*sin(L*.5))+f*.95; c*=1.+f*2.*pow(.5+.5*sin(L*.9-uT*1.7),6.)*uVida;
      c*=.3+.7*exp(-d*.075); c+=uFarolCor*(.3*exp(-fim*.55)+.2*exp(-L*.9))*(.35+lu*1.6); c*=1.+uAlta*.5; float o=(d-uOnda)*.55; c+=(c+.04)*uOndaF*exp(-o*o);
      c=mix(c,uFarolCor*(.95+f*.6),uClarao); float a=smoothstep(0.,1.8,fim+lu*.5); gl_FragColor=vec4(c*a,a); }`;
  const V_ANDA = COMUM + `attribute vec2 p; uniform vec3 uPP; uniform vec4 uSpr; uniform vec2 uProj; uniform float uGiroP,uFund,uFlip; varying vec2 vU,vU2,vI; varying vec3 vW;
    void main(){ vec2 u=uSpr.xy+p*uSpr.zw; vec3 r=vec3((u.x-.5)*uProj.x,(u.y-.5)*uProj.y,-1.)*uFund; if(uGiroP>1.) r.xz=-r.xz; vec3 w=uPP+r; vU=p*.5+.5; if(uFlip>.5) vU.x=1.-vU.x; vU2=vU; vI=u; vW=w; gl_Position=proj(cam(w)); }`;
  const F_CORTE = `precision highp float; varying vec2 vU,vU2,vI; varying vec3 vW; uniform sampler2D uImg,uImg2,uRel,uRel2; uniform vec3 uTrecho; uniform float uTrechoF,uRotaF,uLuzF,uT,uRoda,uRaio,uPoco,uPasso,uTroca,uRaioT,uPontoF,uSoma,uMostra,uPena,uPenaY,uPulsa,uOndaR,uOndaF,uDedoF,uVoz,uAspecto,uNear,uClaro,uIris; uniform vec2 uFoco,uDedo,uTela; uniform vec3 uPonto,uBeira; uniform float uFio; ${PORTAL}
    vec2 roda(vec2 u,vec2 f,float g){ vec2 k=vec2(${(1672 / 941).toFixed(5)},1.), d=(u-f)*k; g*=1.-smoothstep(uRaio*.12,uRaio,length(d)); return f+mat2(cos(g),sin(g),-sin(g),cos(g))*d/k; }
    // o poço e a pista são elipses que encolhem até a luz do fundo: girar é andar por elas
    vec2 poco(vec2 u,float p,out float q,out float fi){ vec2 g=vec2(835.,518.), x=vec2(u.x*1672.,(1.-u.y)*941.)-g, r=vec2(520.,212.), c=vec2(-2.,-157.); float A=dot(x/r,x/r), B=-2.*dot(c/r,x/r), C=dot(c/r,c/r)-1.; q=2.*A/max(1e-5,-B+sqrt(max(0.,B*B-4.*A*C))); vec2 o=(x-c*q)/(r*max(q,.001)); fi=atan(o.y,o.x); float w=fi+p*(1.-smoothstep(.5,.93,q)); vec2 y=g+c*q+r*q*vec2(cos(w),sin(w)); return vec2(y.x/1672.,1.-y.y/941.); }
    vec4 pega(sampler2D t,vec2 u,vec2 f){ if(abs(uRoda)<.01) return texture2D(t,u); float a=fract(uT*.1), b=fract(a+.5), q, fi; if(uPoco>.5){ vec2 y=poco(u,(a-.5)*uRoda,q,fi); if(q>=.93) return texture2D(t,u); return mix(texture2D(t,y),texture2D(t,poco(u,(b-.5)*uRoda,q,fi)),abs(2.*a-1.)); } if(length((u-f)*vec2(${(1672 / 941).toFixed(5)},1.))>=uRaio) return texture2D(t,u); return mix(texture2D(t,roda(u,f,(a-.5)*uRoda)),texture2D(t,roda(u,f,(b-.5)*uRoda)),abs(2.*a-1.)); }
    void main(){ portal(vW); vec2 k=vec2(${(1672 / 941).toFixed(5)},1.); float R=length((vI-uFoco)*k), m=uTroca; m=max(m,step(.001,uRaioT)*(1.-smoothstep(uRaioT-.55,uRaioT,R))); m=max(m,uPontoF*(1.-smoothstep(uPonto.z*.45,uPonto.z,length((vI-uPonto.xy)*k))));
      vec2 A=vU, B2=vU2; if(uPasso>0.){ float s=mix(.22,1.,abs(cos(uPasso))), b=smoothstep(.5,.3,A.y); A.x=.49+(A.x-.49)/mix(1.,s,b); float o=smoothstep(.08,.16,abs(A.x-.5))*smoothstep(.4,.5,A.y)*smoothstep(.8,.7,A.y); A.y+=o*.03*sin(uPasso*2.)*sign(A.x-.5); B2=A; }
      vec4 a=pega(uImg,A,uFoco), b=m>0.?pega(uImg2,B2,uFoco):vec4(0.); vec2 f=step(vec2(0.),vU)*step(vU,vec2(1.)); a.a*=f.x*f.y; f=step(vec2(0.),vU2)*step(vU2,vec2(1.)); b.a*=f.x*f.y; vec4 c=mix(vec4(a.rgb*a.a,a.a),m>0.?vec4(b.rgb*b.a,b.a):vec4(0.),m);
      float hot=clamp((c.r-max(c.g*.9,c.b))*2.4,0.,1.); c.rgb+=c.rgb*hot*uPulsa; c.rgb*=mix(vec3(1.),vec3(1.12,1.02,.9),uVoz)*(1.+uClaro); if(uPoco>.5){ float q,fi; poco(vU,0.,q,fi); float na=smoothstep(1.02,1.1,q)*(1.-smoothstep(1.45,1.6,q)), pu=pow(.5+.5*sin(fi*5.+uT*2.2+sin(fi*3.)*.8),5.); c.rgb+=c.rgb*hot*na*pu*1.5*uPoco; c.rgb*=1.+(1.-na)*step(q,1.)*.14*sin(q*26.+uT*2.4)*step(.02,uT)*smoothstep(1.,.7,q); if(uTrechoF>0.){ float x=mod((fi-uTrecho.x)*uTrecho.y+.35,6.28318)-.35; c.rgb*=1.+uTrechoF*(smoothstep(.93,1.05,q)*(1.-smoothstep(1.5,1.75,q))*smoothstep(-.35,0.,x)*(1.-smoothstep(uTrecho.z,uTrecho.z+.35,x))*1.15-.16); } if(uRotaF>0.){ vec2 rr=(vI-vec2(.76,.45))*k; float along=clamp((vI.x-.52)/.4,0.,1.); c.rgb*=1.+.36*exp(-dot(rr,rr)*7.)*smoothstep(along-.02,along+.35,uRotaF*1.4); } } vec2 t=gl_FragCoord.xy/uTela*2.-1., dd=(t-uDedo)*vec2(uAspecto,1.); c.rgb+=c.rgb*exp(-dot(dd,dd)*9.)*uDedoF*.35; if(uLuzF>0.){ vec3 n=mix(texture2D(uRel,vU).rgb,texture2D(uRel2,vU2).rgb,uTroca)*2.-1.; n.z=sqrt(max(.04,1.-dot(n.xy,n.xy))); vec3 lz=normalize(vec3((uDedo-t)*vec2(1.,.8),.75)), l0=normalize(vec3(-.2,.45,.9)); c.rgb*=max(.35,1.+uLuzF*.6*(dot(n,lz)-dot(n,l0))); c.rgb+=c.a*uLuzF*(vec3(.7,.92,1.)*.3*pow(max(reflect(-lz,n).z,0.),12.)+vec3(.55,.85,.95)*.16*pow(1.-n.z,2.5)*max(0.,dot(n.xy,normalize(uDedo-t+.001)))); } float o=(R-uOndaR)*6.; c.rgb+=c.rgb*.7*uOndaF*exp(-o*o);
      if(uIris>0.){ float e=(length((vI-uFoco)*k)-uIris)*uFio; c.rgb+=c.a*uBeira*exp(-e*e); } vec2 p=abs(vI-.5)*2.; float q=(uIris>0.?smoothstep(uIris-.003,uIris+.001,length((vI-uFoco)*k)):1.)*(1.-smoothstep(uPena,uPena+.38,p.x))*(1.-smoothstep(uPenaY,uPenaY+.3,p.y))*uMostra*smoothstep(uNear*.25,uNear,length(vW-uO)); gl_FragColor=vec4(c.rgb,uSoma>.5?0.:c.a)*q; }`;

  const rede = (pts) => (t) => { const q = lim(t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(q)), f = q - i, g = (k) => pts[lim(k, 0, pts.length - 1)], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return b.map((v, k) => .5 * (2 * v + (c[k] - a[k]) * f + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * f * f + (3 * v - a[k] - 3 * c[k] + d[k]) * f ** 3)); };
  function guias(u0, u1, semente, n, plano) {
    const s = sorteio(semente), P0 = passeio(150, (t) => camera(mix(u0, u1, t), plano).p), P = P0.map((_, i) => { let v = [0, 0, 0], n = 0; for (let k = -16; k <= 16; k++) { v = soma(v, P0[lim(i + k, 0, 149)]); n++; } return v.map((x) => x / n); }), l = [];
    for (let b = 0; b < n; b++) { const a0 = s() * TAU, tw = (s() - .4) * 3, r0 = 2.9 + s() * 5.5, i0 = Math.floor(s() * 78), m = 58 + Math.floor(s() * 14), f = s(), q = s() < .42; for (let i = 0; i < 6; i++) { const o = i / 6 * TAU, e = i ? .12 + s() * .45 : 0, tr = (s() - .5) * 9; l.push({ a: passeio(46, (t) => { const k = i0 + t * (m - 1), j = Math.min(148, Math.floor(k)), p = mixV(P[j], P[j + 1], k - j), a = a0 + tw * t, r = r0 + Math.sin(t * 6 + f * 9) * .8 + 3 * (2 * t - 1) ** 6, g = o + tr * t; return [p[0] + Math.cos(a) * r + Math.cos(g) * e, p[1] + Math.sin(a) * r + Math.sin(g) * e, p[2] + Math.sin(g * 1.4) * e]; }), w: i ? .02 + s() * .035 : .16 + s() * .2, f: s(), c: q ? .7 + s() * .3 : s() * .3, g: i ? 0 : 1 }); } }
    return l;
  }
  function criar(canvas, gl0, { celular = false } = {}) {
    const gl = gl0 || canvas.getContext('webgl', { antialias: false, alpha: false, depth: !celular, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('OES_element_index_uint')) return null;
    /* primeiro manda compilar tudo, depois confere: a placa de vídeo trabalha em paralelo e a abertura não trava */
    const pedir = (v, f) => { const p = gl.createProgram(), o = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, c]) => { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); gl.attachShader(p, x); return x; }); gl.linkProgram(p); return { p, o }; };
    const conferir = ({ p, o }) => {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(o.map((x) => gl.getShaderInfoLog(x)).join(' ') + gl.getProgramInfoLog(p));
      const u = {}, at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i); u[name] = [gl.getUniformLocation(p, name), type]; }
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const { name } = gl.getActiveAttrib(p, i); at[name] = gl.getAttribLocation(p, name); }
      return { p, u, at };
    };
    const foto = (m) => F_FOTO.replace('uniform float uModo,', `\n#define uModo ${m}.\nuniform float `);      // um programa por tipo de camada: cada pixel só faz a conta que é dele
    const P = Object.fromEntries(Object.entries({ fundo: [V_FUNDO, F_FUNDO], foto0: [V_FOTO, foto(0)], foto1: [V_FOTO, foto(1)], foto2: [V_FOTO, foto(2)], foto4: [V_FOTO, foto(4)], foto5: [V_FOTO, foto(5)], anel: [V_ANEL, foto(6)], figura: [V_FIG, F_CORTE], anda: [V_ANDA, F_CORTE], tubo: [V_TUBO, F_TUBO], fio: [V_FIO, F_FIO], po: [V_PO, F_PO], borra: [V_TELA, F_BORRA], soma: [V_TELA, F_SOMA], ...(celular ? { fim: [V_FIM, F_FIM] } : {}) }).map(([n, [v, f]]) => [n, pedir(v, f)]).map(([n, q]) => [n, conferir(q)]));
    P.foto = { modos: true };
    const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    const pacote = (d, atr, idx) => ({ v: buf(gl.ARRAY_BUFFER, d), i: idx && buf(gl.ELEMENT_ARRAY_BUFFER, idx), n: idx ? idx.length : 0, atr, passo: atr.reduce((s, a) => s + a[1], 0) * 4 });
    const linha = (l) => { const { d, idx } = fios(l); return pacote(d, [['a', 3], ['a2', 3], ['b', 3], ['b2', 3], ['k', 4], ['k2', 2]], idx); };
    const poeira = (l) => ({ ...pacote(new Float32Array(l.flat(2)), [['p', 3], ['k', 2]]), pts: l.length });
    function tubo(eixo_, comeco, fim, raio_) {                       // eixo_(d): ponto do caminho a uma distância d
      const d = [], idx = [], N = 72, H = Math.ceil((fim - comeco) * 4); for (let j = 0; j <= H; j++) { const L = (fim - comeco) * j / H, c = eixo_(comeco + L), q = raio_(L, fim - comeco); for (let i = 0; i <= N; i++) { const a = i / N * TAU, w = q * (1 + .07 * Math.sin(a * 3 + L * .7) + .05 * Math.sin(a * 5 - L * .9)); d.push(c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w, c[2], i / N, L, 0); if (i && j) { const p = j * (N + 1) + i, M_ = N + 1; idx.push(p - M_ - 1, p - 1, p - M_, p - M_, p - 1, p); } } }
      return { ...pacote(new Float32Array(d), [['p', 3], ['k', 3]], new Uint32Array(idx)), fim: fim - comeco, eixo: (L) => eixo_(comeco + L), raio: (L) => raio_(L, fim - comeco) };
    }
    const TELA = pacote(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [['p', 2]], new Uint32Array([0, 1, 2, 1, 3, 2]));

    const s = sorteio(9), G = (y, i = 0) => { const [a, b, c, d] = [Math.cos(y), Math.sin(y), Math.cos(i), Math.sin(i)]; return [a, 0, -b, b * d, c, a * d, b * c, -d, a * c]; };   // gira em y depois de inclinar em x
    const M = {
      tunel: linha(tunel()), nos: NOS.map((n, i) => ({ c: centroNo(n), r: n[4], ...linha(no(n, centroNo(n), 11 + i * 3)) })), tubo1: tubo((d) => eixo(-d), .12, 13, (L, F) => 1.72 + .5 * suave(0, 3, L) + 1.1 * suave(F - 5, F, L)),
      ...Object.fromEntries([2, 3, 4].map((k) => { const [D, rm] = BOCA[k]; return ['tubo' + k, tubo((d) => percurso(k, d), D, D + TUBO, (L, F) => mix(rm * D / FOTOS[k].g * (k === 3 ? 1.42 : 1.04), 1.8, suave(0, 2.4, L)) + .9 * suave(F - 4, F, L))]; })),
      poPerto: poeira([2, 3, 4, 5].flatMap((k) => Array.from({ length: 170 }, () => [soma(FOTOS[k].p, [(s() - .5) * 9, (s() - .5) * 5.4, -1.8 - s() * 7]), [.012 + s() ** 3 * .05, s()]]))), poCabeca: poeira(Array.from({ length: 240 }, () => [soma(FOTOS[1].p, [(s() - .5) * 10, (s() - .5) * 6, -1.6 - s() * 7]), [.01 + s() ** 3 * .04, s()]])),
      poDentro: poeira(Array.from({ length: 1500 }, () => { const z = -.6 - s() * 46, e = eixo(Math.max(z, -31)), a = s() * TAU, r = .5 + s() ** .7 * (z > -9 ? 4 : 10); return [[e[0] + Math.cos(a) * r, e[1] + Math.sin(a) * r, z], [.009 + s() ** 3 * .05, s()]]; })),
    };

    /* desenho de uma peça: junta o estado da cena com o que é próprio dela */
    const UNID = { uBase: 1, uImg2: 2, uBase2: 3, uMasc: 4, uRel: 5, uRel2: 6 }, vazia = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, vazia); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    let S = null; const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    function poe(pg, pk, u = {}) {
      if (pg.modos) pg = P['foto' + u.uModo]; gl.useProgram(pg.p); for (const n in pg.u) { const [l, t] = pg.u[n], v = u[n] ?? S[n] ?? 0; if (t === gl.FLOAT) gl.uniform1f(l, v); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v || [0, 0]); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v || [0, 0, 0]); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(l, false, v || I3); else { const i = UNID[n] || 0; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, v || vazia); gl.uniform1i(l, i); } }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindBuffer(gl.ARRAY_BUFFER, pk.v); let o = 0, usados = 0; for (const [n, q] of pk.atr) { const l = pg.at[n]; if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, q, gl.FLOAT, false, pk.passo, o); usados |= 1 << l; } o += q * 4; }
      for (let i = 0; i < 8; i++) if (!(usados & 1 << i)) gl.disableVertexAttribArray(i);
      if (pk.pts) gl.drawArrays(gl.POINTS, 0, pk.pts); else { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pk.i); gl.drawElements(gl.TRIANGLES, pk.n, gl.UNSIGNED_INT, 0); }
    }
    const claro = (pg, pk, u) => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); poe(pg, pk, u); };
    const fio = (pk, u) => claro(P.fio, pk, { uGrosso: 1, uAbre: 1, uA: 1, ...u });

    /* imagens: tex[nome] com cada arquivo de CAMADAS; malhas com a profundidade de cada camada */
    const tex = {}, C = {}; let prontas = false;
    function poeTextura(nome, sobe) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); sobe(gl); tex[nome] = t; }
    function manto(fund, x0 = -.5, x1 = 1.5, y0 = -1, y1 = 2, nx = celular ? 80 : 130, ny = celular ? 80 : 130) {              // malha em coordenadas da imagem, com a distância até a câmera dela
      const d = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = mix(x0, x1, i / nx), v = mix(y0, y1, j / ny); d.push(u, 1 - v, fund(u, v)); if (i && j) { const q = j * (nx + 1) + i, L = nx + 1; idx.push(q - L - 1, q - 1, q - L, q - L, q - 1, q); } } return pacote(new Float32Array(d), [['k', 3]], new Uint32Array(idx));
    }
    const LOTES = [['3A-fundo', '3A-base', '3A-corpo', '3A-perna', '3A-rastro', '3B-corpo'], ['4A-fundo', '4A-base', '4A-pista', '4A-pessoa', '4B-pista', '4B-pessoa'], ['5A-fundo', '5A-base', '5A-nucleo', '5B-fundo', '5B-base', '5B-nucleo'], ['4B-fundo', '4B-base', '3B-fundo', '3B-base']];
    function montarFotos(relevo, vol = {}) {                         // vol: alturas dos recortes, em pixels da imagem
      const alto = (n, base, esc = 1) => (u, v) => base - (vol[n] ? (vol[n](u, v) * 255 - 10) / .9 * .00957 * esc : 0);                         // relevo(u, v): 0 a 1, com .5 no plano da abertura
      const R1 = (u, v) => Math.hypot((u - .5205) * ASP, v - .4), R2 = (u, v) => Math.hypot((u - .511) * ASP, v - .457), funil = (r, a, b, w) => mix(a, b, suave(0, w, r)), jan = (u, v) => Math.hypot((u * 1672 - 869) / 279, (v * 941 - 349) / 267.5);
      C.fundo1 = manto(() => 17); C.cabeca = manto((u, v) => ZF1 - (relevo(u, v) * 255 - 128) / 80, 0, 1, 0, 1, 209, 118);
      C.jan = [[7.5, .35], [6, .1], [6.8, .2], [7.2, .3]].map(([fundo, borda]) => manto((u, v) => ZF1 + mix(borda, fundo, suave(1.25, 0, jan(u, v)) ** 1.2), .28, .76, -.06, .82, 70, 60));
      C.lago = manto((u, v) => { const k = (v - .435) / .21; return ZF1 + (k <= 0 ? mix(26, 16, suave(0, -.35, v - .435)) : mix(26, .5, lim(k) ** .3)); }, .22, .82, -.12, .88, 70, 90);
      C.funil = [[11, 11.6], [10.9, 5.2], [10.95, 7.6]].map(([a, b]) => manto((u, v) => mix(a, b, suave(.13, .95, R2(u, v)))));
      const mar = (e) => (u, v) => { const k = v - .47; return (k > .02 ? e : mix(1, e, .5)) * (k > 0 ? Math.max(3.4, 40 / (1 + k * 21)) : mix(40, 24, suave(0, -.5, k))); }; C.mar = [1, .8, .88].map((e, i) => { const m = mar(e); return manto((u, v) => mix(11 - i * .05, m(u, v), suave(.14, 1, R2(u, v)))); });
      const cenaF = (f, e, piso) => manto((u, v) => f(u, v) * mix(e, 1, suave(piso - .02, piso + .04, v))), tres = [1, .8, .9, .95], fund3 = (u, v) => (v > .8646 ? Math.max(3.4, .9 / (v - .83)) : 26);
      C.c3 = tres.map((e) => cenaF(fund3, e, .84)); C.c4 = [1, .78, .88, .94].map((e) => manto(() => 30 * e, -.5, 1.5, -1.6, 2.6, 2, 2)); C.c5 = tres.map((e) => cenaF(fund5, e, .78)); C.nucleo = figura(alto('5', 10, .8), null, .4, .6, .2, .76, 40, 60);
      const D = dobra(POSTURA); C.corpo = figura(alto('3A', 9.4, .55), (u, v) => { const [x, y] = D(u * 1672, v * 941); return [x / 1672, y / 941]; }, .25, .7, 0, .96, 130, 130, alto('3B', 9.4, .55));
      C.perna = figura(alto('3P', 9.4, .55), (u, v) => { const x = u * 1672, y = v * 941, s = mix(1, lim((x - 455) / 95), suave(770, 850, y)); return [u - .0025 * s, v - .027 * s]; }, .24, .42, .5, .95, 24, 50); C.rastro = figura(() => 9.04, null, .26, .4, .5, .75, 2, 2);
      C.pista = figura(fund4, null, 0, 1, 0, 1, ...(celular ? [140, 100] : [250, 180])); C.aberta = figura(fund6, null, 0, 1, 0, 1, ...(celular ? [140, 100] : [250, 180]));
      prontas = true;
    }
    function figura(fund, alvo, x0, x1, y0, y1, nx, ny, fund2 = fund) {      // recorte: onde está na imagem A e onde vai parar na B
      const d = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = mix(x0, x1, i / nx), v = mix(y0, y1, j / ny), b = alvo ? alvo(u, v) : [u, v]; d.push(u, 1 - v, fund(u, v), b[0], 1 - b[1], fund2(b[0], b[1])); if (i && j) { const q = j * (nx + 1) + i, L = nx + 1; idx.push(q - L - 1, q - 1, q - L, q - L, q - 1, q); } } return pacote(new Float32Array(d), [['k', 3], ['k2', 3]], new Uint32Array(idx));
    }
    function rota() {                                      // fios e poeira do resto do caminho
      if (M.poRota) return; const s = sorteio(71);
      M.poRota = poeira(Array.from({ length: 1700 }, () => { const p = camera(1 + s() * 3.2, TRECHO).p, d = un([s() - .5, s() - .5, s() - .5]), r = 1.4 + s() ** .6 * 9; return [soma(p, d, r), [.012 + s() ** 3 * .055, s()]]; }));
    }
    async function carregarFotos(base = 'imagens/', pronto, enxuto = false) {          // enxuto: aparelho com pouca memória, com metade dela
      const abre = async (url, simples) => { const b = await (await fetch(url)).blob(); if (!simples && typeof createImageBitmap === 'function') try { return await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', ...(enxuto && !/recorte|relevo|base/.test(url) ? { resizeWidth: 1104, resizeHeight: 621, resizeQuality: 'high' } : {}) }); } catch {} const im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); return im; };
      const sobe = (nome, im) => poeTextura(nome, (gl) => { const c = /corpo|perna|pista|pessoa|nucleo/.test(nome) ? gl.RGBA : gl.RGB; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !im.close); gl.texImage2D(gl.TEXTURE_2D, 0, c, c, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); im.close?.(); });
      let fila = Promise.resolve(); const naFila = (n, im) => (fila = fila.then(() => new Promise((ok) => setTimeout(() => { sobe(n, im); ok(); }, 12))));
      const lote = (l) => Promise.all(l.map(async ([n, u]) => naFila(n, await abre(base + u)))), altura = async (n, canal) => { const im = await abre(`${base}camadas/${n}`, 1), c = document.createElement('canvas'); c.width = 418; c.height = 235; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 418, 235); const px = x.getImageData(0, 0, 418, 235).data; return [im, (u, v) => { const x = lim(u) * 416.99, y = lim(v) * 233.99, i = x | 0, j = y | 0, a = x - i, b = y - j, P = (m, n) => px[(n * 418 + m) * 4 + canal]; return mix(mix(P(i, j), P(i + 1, j), a), mix(P(i, j + 1), P(i + 1, j + 1), a), b) / 255; }]; };
      const rel = (await altura('cabeca-relevo.png', 0))[1], vol = {}; sobe('1-rel', await abre(base + 'camadas/1-relevo.webp'));
      await lote([['1A', '1A.webp'], ['1Af', 'camadas/1A-fundo.webp'], ['1Am', 'camadas/1A-recorte.png'], ['1Ab', 'camadas/1A-base.webp']]);
      await Promise.all(['3A', '3B', '3P', '5'].map(async (n) => { const [im, f] = await altura(n + '-relevo.webp', 2); vol[n] = f; sobe(n + '-rel', im); })); montarFotos(rel, vol); pronto?.();
      await lote([['2A', 'camadas/2A-fundo.webp'], ['2Ai', '2A.webp'], ['2Ab', 'camadas/2A-base.webp']]); pronto?.(); await lote([['2B', 'camadas/2B-fundo.webp'], ['2Bi', '2B.webp'], ['2Bb', 'camadas/2B-base.webp']]);
      for (const l of LOTES) await lote(l.map((n) => [n, `camadas/${n}.webp`])); await lote([['1B', '1B.webp'], ['1Bf', 'camadas/1B-fundo.webp'], ['1Bm', 'camadas/1B-recorte.png']]); pronto?.();
    }
    const camadaF = (pg, pk, u) => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); poe(pg, pk, u); };

    /* a viagem com as imagens. u: 0 a 9, na ordem 1A 2A 3A 4A 5A 5B 4B 3B 2B 1B. A volta é o mesmo caminho de trás pra frente.
       voz: a calma que a pessoa trouxe, de 0 a 1 */
    function viajar(w, h, { u = 0, voz = 0, t = 0, olhar = [0, 0], dedo = [.5, .5], dedoF = 0, forca = 1, leve = false, escala = 1, f = {} }) {
      f = { fluxo: t, giro: t * .4, pulso: t * 2.6, vira: 1, rota: 0, trecho: 0, trechoF: 0, avanco: 1, perna: 0, peito: 0, onda: 0, tensa: 0, soltos: null, nos: null, alta: 0, desdePalma: 99, pausa: 0, ar: .5, ...f }; if (u > 3.6 && u < 5.4) f.alta = 0;      // no alarme, a luz não segue o volume
      const s = u < 4 ? u : u < 5 ? 4 : 9 - u, volta = u >= 4.5 ? 1 : 0, virada = suave(4.1, 4.92, u) * Math.max(.2, f.vira, suave(5.03, 5.35, u)), L = volta ? 'B' : 'A', K = camera(s, TRECHO), W0 = gl.drawingBufferWidth, H0 = gl.drawingBufferHeight, W = celular ? Math.max(2, Math.round(W0 * escala)) : W0, H = celular ? Math.max(2, Math.round(H0 * escala)) : H0, quadroC = celular ? palco(W0, H0) : null, saida = quadroC ? quadroC.f : null, largo = Cena.ehLargo(w, h), baixo = largo && h <= 560;
      const longe = (k) => tam(soma(K.p, FOTOS[k].p, -1)), k0 = Math.round(s) + 1, rep = 1 - suave(.05, 4.2, longe(k0)), viaja = 1 - rep, Fo = FOTOS[k0], vozes = Array.isArray(voz) ? voz : [voz, voz, voz, voz, voz], v = volta ? 0 : vozes[k0 - 1] * rep, B2 = Math.max(virada, v), vz = (k) => (k === k0 ? v : 0);
      // enquadramento: parada, a imagem ocupa a tela; viajando, a lente abre
      const qd = (Q) => { if (baixo) return [Q === FOTOS[1] ? .68 : .5 + (.5 - Q.celular[1]) * .9, .5, 1.04 * Math.max(h, w / ASP) * Q.g]; if (largo && Q.lugar) return [Q.lugar[0], .5, Q.lugar[1] * Math.max(h, w / ASP) * Q.g]; if (largo) { const cabeca = Q === FOTOS[1], alt = (cabeca ? 1.02 : 1.12) * Math.max(h, w / ASP); return [cabeca ? .595 : .56, .5, alt * Q.g]; } const [vis, xc, yc = .44] = Q.celular, alt = w / vis / ASP; return [.5 + (.5 - xc) / vis, Q === FOTOS[1] ? (volta ? (h < 740 ? .35 : .4) : .45) : yc, alt * Q.g]; }, [qx, qy, qF] = qd(Fo);
      const cx = mix(largo ? .55 : .5, qx, rep), entra = largo ? 0 : suave(.3, .62, s) * (1 - suave(1.05, 1.5, s)),       // no celular em pé, a chegada aos pensamentos enche a tela e desce pro meio dela
        cy = mix(largo ? .5 : .4 + .13 * entra, qy, rep), F = Math.exp(mix(Math.log(K.foco * (1 + .45 * entra) * Math.min(Math.max(h, w / ASP), largo ? h * 2 : w * 1.5)), Math.log(qF), rep));
      const perto = s > 1 ? 1 : lim(Math.abs(K.p[2]) / 6, .06, 1), foco3 = mix(13, { 1: 7, 2: 17, 3: 9.5, 4: 11, 5: 10.5 }[k0], rep), alc = foco3 / 9.5 * perto * (k0 === 3 ? mix(1, .3, rep) : 1) * (s > 1 ? mix(.1, 1, Math.max(1 - suave(0, .22, s % 1), suave(.8, .98, s % 1))) : 1), amp = [(olhar[0] * 1.1 + Math.sin(t * .33) * .55 * forca) * alc, (-olhar[1] * .75 + Math.sin(t * .26 + 1) * .24 * forca) * alc];   // a câmera gira em volta do que está no centro
      const giro = K.giro + Math.atan(amp[0] / foco3) * .94, incl = K.incl - Math.atan(amp[1] / foco3) * .94, cg = Math.cos(giro), sg = Math.sin(giro), ci = Math.cos(incl), si = Math.sin(incl), frente = [-sg * ci, si, -cg * ci], dir = [cg, 0, -sg], cima = cruz(dir, frente), O = soma(soma(K.p, dir, amp[0]), cima, amp[1]), dentro = O[2] < 0;
      const quente = mixV(mixV(CORAL, [1, .62, .4], virada), SOL, Math.max(virada, v * .2)), onda = f.desdePalma < 6 ? Math.exp(-f.desdePalma * .8) * suave(0, .2, f.desdePalma) * forca : 0;
      S = { uV: [dir[0], cima[0], -frente[0], dir[1], cima[1], -frente[1], dir[2], cima[2], -frente[2]], uO: O, uLente: [2 * F / w, 2 * F / h, 2 * cx - 1, 1 - 2 * cy], uT: t, uC: virada, uG: I3, uP: [0, 0, 0], uAspecto: w / h, uDedo: [dedo[0] * 2 - 1, 1 - dedo[1] * 2], uDedoF: dedoF, uVida: forca, uPixel: F * H / h, uTela: [W, H], uOnda: f.desdePalma * 9, uOndaF: onda, uOndaP: dentro ? soma(O, frente, 3) : [0, 0, 0], uAlta: f.alta * forca, uFluxo: f.fluxo, uNevoa: .03, uLado: 0, uChave: 1, uBorda: largo ? .26 : 1.1, uFarol: un(soma([0, 0, -39], O, -1)), uFarolCor: quente, uBoca: [0, 0, 0, 0], uBocaN: [0, 0, -1] };
      const nev = nevoa(W0, H0); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindFramebuffer(gl.FRAMEBUFFER, nev.f); gl.viewport(0, 0, nev.w, nev.h); poe(P.fundo, TELA); gl.bindFramebuffer(gl.FRAMEBUFFER, saida);
      gl.viewport(0, 0, W, H); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); poe(P.soma, TELA, { uTex: nev.t, uA: 1 });
      const pena = 1.5, penaY = largo ? 1.5 : 2.9, proj_ = (Q) => ({ uPP: Q.p, uProj: [ASP / Q.g, 1 / Q.g], uGiroP: 0, uFoco: [Q.foco[0], 1 - Q.foco[1]] });
      const anda = { uPulsa: (Math.sin(f.pulso) * .5 + .5) * .16 * forca * (1 - v * .55) + f.alta * .4 + virada * (f.ar - .5) * .12, uOndaR: f.desdePalma * .75, uOndaF: onda, uEmpurra: 1, uVoz: 0, uGiraF: 0, uRoda: 0, uExpande: 0, uOndula: 1, uCorre: .035 * forca, uRaio: .5, uMostra: 1, uNear: .01, uPena: 1.5, uPenaY: 1.5, uAneis: virada };
      const luzP = [mix(Math.sin(t * .42) * .8, S.uDedo[0], dedoF), mix(.35 + Math.cos(t * .31) * .45, S.uDedo[1], dedoF)];       // a luz passeia sozinha e segue o cursor
      const cores = { uCorA: mixV([.12, .42, .5], [.3, .6, .57], virada), uCorB: mixV([1, .52, .36], [1, .64, .4], Math.max(virada, v * .15)), uPonta: 1 };
      /* o que toda cena k tem: abre do centro pra fora quando a câmera segue em frente, e chega rasa quando ainda está longe */
      const boca = (k) => { const [D, rm] = BOCA[k] || [0, 0], q = s - (k - 1), ab = rm ? suave(.02, .26, q) : 0, c = soma(FOTOS[k].p, raio(k), D), n = un(raio(k)); return { c, n, furo: rm * ab, r: rm * D / FOTOS[k].g * ab * (k === 3 ? 1.04 : 1.12), ab, passou: rm ? ponto(soma(O, c, -1), n) : -1 }; };
      const cena_ = (k) => { const d = longe(k), pt = k === k0 ? rep : 0, q = s - (k - 1); return { ...anda, uPerto: leve ? 0 : suave(.35, .9, pt), ...proj_(FOTOS[k]), uIris: BOCA[k] ? boca(k).furo : 0, uBeira: quente.map((c) => c * .42 * suave(.02, .1, q) * (BOCA[k] ? lim(-boca(k).passou / 3) : 0)), uFio: 85 / Math.max(.05, BOCA[k] ? -boca(k).passou / BOCA[k][0] : 1), uBorda: !largo && k === 2 ? .42 : S.uBorda, uRasoD: k === 2 ? 64 : 34, uRaso: q < 0 && (k > 2 || volta) ? suave(0, 3.6, d) * .95 : 0, uMostra: 1, uNear: .35, uPena: pena, uPenaY: penaY }; };
      const luz3 = (a, b, x = .62) => ({ uLuzF: x, uDedo: luzP, uDedoF: S.uDedoF * 0, uRel: tex[a], uRel2: tex[b || a] }), camadas = (m4, img, bas, q0, extra) => { const c = q0.uPerto, q = { ...q0, uRoda: q0.uRoda * c, uCorre: q0.uCorre * c, uExpande: q0.uExpande * c, uGiraF: leve && q0.uRoda ? Math.sin(t * .35) * .22 * forca : 0 }; m4.slice(0, 3).forEach((m, i) => camadaF(P.foto, m, { ...q, uModo: i, uImg: tex[img], uBase: tex[bas], ...(extra?.(i)) })); }, recorte = (m, img, q) => tex[img] && camadaF(P.figura, m, { ...q, uRoda: q.uRoda * q.uPerto, uImg: tex[img] }), inteiro = (q) => ({ ...q, uNear: .35, uPena: 2, uPenaY: largo ? 2 : q.uPenaY });
      const bolhas = (n, q, fund) => BOLHAS_IMG[n].forEach((b, i) => camadaF(P.anel, TELA, { ...q, uModo: 6, uGiraF: 0, uImg: tex[n + 'i'], uImg2: tex[n + 'i'], uMistura: 0, uCirc: [b[0], 1 - b[1], b[2]], uFund: fund[i], uVai: [Math.sin(t * .31 + i * 1.7) * .06 * forca + (b[0] - .511) * ASP * vz(2) * fund[i] * .16, Math.sin(t * .37 + i * 2.3) * .08 * forca + f.pausa * .1 + (.457 - b[1]) * vz(2) * fund[i] * .16, 0] }));
      const pessoa = (q, img, x, y, a, vira, dist, passo = 0) => { const e = distPista(.64) / dist; if (a > .01) camadaF(P.anda, TELA, { ...q, uImg: tex[img], uMostra: a, uFund: mix(dist, q.uRasoD + dist * .1, q.uRaso) * .995, uFlip: vira ? 1 : 0, uPasso: passo, uRoda: 0, uPoco: 0, uSpr: [(x + e * (vira ? -1 : 1)) / 1672, 1 - (y - 49 * e) / 941, 40 * e / 1672, 64 * e / 941] }); };
      const caminha = (q, a, fund) => { if (!tex['4B-pessoa']) return; const n = f.trilha || 0, p = n % 1, [x, y] = TRILHA_(p * .97); pessoa(q, '4B-pessoa', x, y + 5 - Math.abs(Math.sin(p * 70)) * 2, a * (1 - suave(.78, .98, p)) * (n > 1 ? suave(0, .05, p) : 1), 0, fund(x / 1672, y / 941), p * 70); };

      const nos = (a, solto = a) => M.nos.forEach((m, i) => { const q = volta ? (f.soltos ? f.soltos[i] : 1) : f.nos ? f.nos[i] : 0, luz = f.vivo ? f.vivo[i] : 0; fio(m, { ...cores, uCorB: mixV([1, .4, .26], [1, .5, .2], virada), uNo: 1, uTensa: f.tensa * forca, uMorf: q, uCentro: m.c, uMexe: .07 * forca, uNevoa: .03, uGrosso: (largo ? 1 : 1.3) + luz * .15, uA: mix(a * (largo ? 1 : 1.05), solto, q) * (1 + luz * (volta ? .3 : .55)), uLado: S.uLado }); });
      /* o que só se vê por um buraco (a abertura da cabeça, a boca do túnel, o fim dele) só é calculado dentro do retângulo desse buraco */
      const TUDO = [0, 0, W, H], folga = (dedoF > .01 || f.alta > .01 ? .05 : .004) * Math.max(W, H) + 2;
      const janela = (c, rx, ry = rx, n) => { const a = n ? un(cruz(n, Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0])) : [1, 0, 0], b = n ? cruz(a, n) : [0, 1, 0]; let q = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < 20; i++) { const g = i / 20 * TAU, e = soma(soma(soma(c, a, Math.cos(g) * rx * 1.02), b, Math.sin(g) * ry * 1.02), O, -1), z = ponto(e, frente); if (z < .06) return TUDO; const x = (cx * w + ponto(e, dir) * F / z) * W / w, y = H - (cy * h - ponto(e, cima) * F / z) * H / h; q = [Math.min(q[0], x), Math.min(q[1], y), Math.max(q[2], x), Math.max(q[3], y)]; }
        const x = lim(Math.floor(q[0] - folga), 0, W), y = lim(Math.floor(q[1] - folga), 0, H); return [x, y, lim(Math.ceil(q[2] + folga), 0, W) - x, lim(Math.ceil(q[3] + folga), 0, H) - y]; };
      const so = (r, faz) => { if (aquecendo || r === TUDO) return faz(); if (r[2] < 1 || r[3] < 1) return; gl.enable(gl.SCISSOR_TEST); gl.scissor(...r); faz(); gl.disable(gl.SCISSOR_TEST); };
      const fimDoTubo = (k) => { const T_ = M['tubo' + k]; if (!tex['2A'] || !tex['2Ab']) return TUDO; const l = T_.fim - 1.9, c = T_.eixo(l); return O[2] - c[2] < .3 ? TUDO : janela(c, T_.raio(l) * 1.14); };      // dali pra trás a parede do túnel é opaca
      const abertura = dentro ? TUDO : janela([0, 0, 0], R * 1.03, R * 1.03);
      const CENAS = {
        5(parte) {                                              // alarme: na virada, o dourado nasce no núcleo e se espalha
          if (parte === 1 || !tex['5A-fundo']) return; const q = cena_(5), mt = tex['5B-base'] ? virada : 0; camadas(C.c5, '5A-fundo', '5A-base', { ...q, uCorre: 0, uOndula: .4, uExpande: .16 * forca, uMistura: mt, uImg2: tex['5B-fundo'], uBase2: tex['5B-base'] });
          recorte(C.nucleo, '5A-nucleo', { ...q, uImg2: tex['5B-nucleo'], uRaioT: mt * 1.7, uPulsa: q.uPulsa * 1.6 + virada * f.ar * .22, uClaro: virada * (f.ar - .5) * .16, ...luz3('5-rel', '5-rel', .45), uRoda: mix(1.5, .8, virada) * forca, uRaio: .24, uEixo: [(FOTOS[5].foco[0] - .5) * ASP * 10, (.5 - FOTOS[5].foco[1]) * 10, -10], uGira: Math.sin(t * .5) * .42 * forca, uSobe: Math.sin(t * .8) * .09 * forca });
        },
        4(parte) {                                              // ciclo: a pessoa dá voltas na pista; com a voz, o caminho de saída acende
          const n = '4' + L; if (!tex[n + '-pista']) return; const q = cena_(4), c = vz(4); if (parte !== 1 && tex[n + '-fundo']) camadas(C.c4, n + '-fundo', n + '-base', { ...q, uIris: 0 }); if (parte === 0) return; const p = inteiro(q);
          recorte(volta ? C.aberta : C.pista, n + '-pista', { ...p, uImg2: tex['4B-pista'], uPonto: [.86, .62, .52], uTrecho: arco(f.trecho, f.avanco), uTrechoF: volta ? 0 : f.trechoF, uRotaF: volta ? f.rota : 0, uClaro: volta * f.alta * .15, uPoco: 1, uRoda: mix(1.1, .6, Math.max(volta, c)) * forca * (1 - f.pausa * .6) });
          const vis = 1; if (volta) return caminha({ ...p, uIris: 0 }, vis, fund6); if (!tex['4A-pessoa']) return;
          const sai = 0, roda = f.roda || 0, pes = Math.abs(Math.sin(roda * 26)) * 3; for (let i = 3; i >= 0; i--) { const a = ANDA0 - roda + i * .085, [x, y] = ondeAnda(a); pessoa({ ...p, uIris: 0 }, '4A-pessoa', x, y - pes * .6, vis * (i ? (roda ? .22 / i : 0) : 1) * (1 - sai), Math.sin(a) < 0, distPista(y / 941), roda * 26); }
        },
        3(parte) {                                              // corpo: a perna balança; com a voz ela para e a postura se solta
          const n = '3' + L, q = cena_(3), c = inteiro(q); if (parte !== 1 && tex[n + '-fundo']) camadas(C.c3, n + '-fundo', n + '-base', { ...q, uIris: 0, uVoz: 0, uExpande: volta ? 0 : .22 * forca }); if (parte === 0 || !tex[n + '-corpo']) return;
          if (volta) return recorte(C.corpo, '3B-corpo', { ...c, uPulsa: c.uPulsa * (1 + f.perna) + f.peito * .5, uPerna: Math.abs(Math.sin(t * mix(3.2, 5.4, f.perna))) * f.perna * .02 * forca, uMove: 1, uTroca: 1, uImg2: tex['3B-corpo'], uClaro: (f.ar - .5) * .08, ...luz3('3A-rel', '3B-rel', .4), uResp: (f.ar * 2 - 1) * .4 * forca, uRoda: .5 * forca, uRaio: .1 });
          const x = vz(3), solta = 0, frouxa = suave(.1, 1, x) * .16, nervo = (1 - suave(0, .92, x)) * forca, sobe = Math.abs(Math.sin(t * 7.2)) * nervo; c.uPulsa = c.uPulsa * mix(1.6, .7, x) + f.peito * .8;
          recorte(C.rastro, '3A-rastro', { ...c, uSoma: 1, uMostra: c.uMostra * (forca ? .35 + .65 * nervo : 1) * (1 - suave(.1, .9, x)) }); if (solta < 1) recorte(C.perna, '3A-perna', { ...c, uMove: sobe, uMostra: c.uMostra * (1 - solta), ...luz3('3P-rel', '3P-rel', .4) });
          recorte(C.corpo, '3A-corpo', { ...c, uTreme: sobe * .004, uMove: frouxa, uTroca: 0, uImg2: tex['3B-corpo'], ...luz3('3A-rel', '3B-rel', .4), uResp: Math.sin(t * 1.1) * .3 * forca, uRoda: mix(1.6, .5, x) * forca, uRaio: .12 });
        },
        2(parte) {                                              // pensamentos: o novelo na ida, as ondas na volta
          const n = '2' + L; if (parte === 0 || !tex[n]) return; const q = cena_(2); if (!dentro) q.uPenaY = 1.5;
          if (volta) { camadas(C.mar, n, n + 'b', { ...q, uMar: forca * 2.4, uCorre: .075 * forca, uRaio: .3 }); nos(.36, .22); return bolhas(n, q, [7, 11, 9, 7.5, 9.5, 7, 11, 8.5, 5]); }
          const c = vz(2); camadas(C.funil, n, n + 'b', { ...q, uCorre: 0, uRoda: 1.7 * forca * (1 - c * .75) * (1 - f.pausa * .8), uImg2: tex['2B'], uBase2: tex['2Bb'], uMistura: 0, uVoz: c * .1 }, (i) => ({ uRaio: .42 + i * .03, ...(!largo && i ? { uMostra: mix(1, .74, rep) } : {}) }));      // no celular os fios do fundo recuam um pouco, e os nós aparecem
          nos(.42); bolhas(n, q, [6.5, 11, 9, 7.5, 10, 13, 12, 6.8, 11, 9.5, 8.5, 5]);
        },
      };
      const forro = (k, luz = 0) => tex['2A'] && tex['2Ab'] && camadaF(P.tubo, M['tubo' + k], { uClarao: luz * .9, uFim: M['tubo' + k].fim, uImg: tex['2A'], uBase: tex['2Ab'], uImg2: tex['2B'], uBase2: tex['2Bb'], uC: tex['2B'] ? virada : 0, uOnda: f.desdePalma * 9, uLado: k > 1 ? 3 : 0 });
      const bate = Math.exp(-((t * 1.35) % 1) * 5) + .7 * Math.exp(-((t * 1.35 + .72) % 1) * 5), ansia = volta ? 0 : (.62 + .3 * bate * forca) * (1 - v * .85) * (1 - f.pausa * .5), n1 = '1' + L, q1 = { ...anda, ...proj_(FOTOS[1]), uVoz: vz(1) * .12, uOndula: 1 + f.onda * 1.6 }, labio = .965;       // o lábio de vidro da abertura fica com a cabeça, não com o fundo
      if (prontas && !dentro && tex[n1 + 'f']) {
        camadaF(P.foto, C.fundo1, { ...q1, uLado: 1, uModo: 4, uAnsia: ansia, uImg: tex[n1 + 'f'], uVoz: 0, uPulsa: 0, uEmpurra: .5, uPena: pena, uPenaY: penaY });
        const vao = .4 * suave(3.9, 1.1, K.p[2]), aro = { uIris: vao, uBeira: quente.map((c) => c * .4 * suave(0, .05, vao)), uFio: 60, uNear: .2 };                // chegando perto, o desenho de dentro se abre e mostra o túnel
        if (vao > 0) so(abertura, () => { CENAS[2](); forro(1, 1 - suave(.03, .2, vao)); }); so(abertura, () => { if (volta) camadaF(P.foto, C.lago, { ...q1, uModo: 4, uLabio: labio, uImg: tex['1B'], uJanela: 1, uVoz: 0, uEmpurra: .25, uOndaF: 0, ...aro, uRasoD: 7.2, uRaso: .95 * (1 - rep) });
        else C.jan.slice(0, 3).forEach((m, i) => camadaF(P.foto, m, { ...q1, uModo: i, uImg: tex['1A'], uBase: tex['1Ab'], uLabio: labio, uJanela: 1, uRaio: .3, uCorre: 0, uPulsa: q1.uPulsa + ansia * .5, uRoda: leve ? 0 : 2.5 * forca * (1 - v * .75) * (1 - f.pausa * .8), uGiraF: leve ? Math.sin(t * .35) * .22 * forca : 0, ...aro, uEmpurra: .7 })); });
      }
      if (prontas) {                                       // da mais longe pra mais perto; no máximo duas de cada vez
        const e = Math.floor(s), A = e + 1, B = A + 1; if (s > 1.02) rota();
        if (A >= 2) { const m = boca(A), abre_ = BOCA[A] && s - e > .02; if (m.passou < 0) CENAS[A](0); if (abre_) { S.uBoca = [...m.c, m.r]; S.uBocaN = m.n; so(m.passou < -.05 ? janela(m.c, m.r * 1.01, m.r * 1.01, m.n) : m.passou > .3 ? fimDoTubo(A) : TUDO, () => CENAS[B]()); so(m.passou < -.05 ? janela(m.c, m.r * 1.01, m.r * 1.01, m.n) : TUDO, () => forro(A, m.passou < 0 ? 1 - suave(.35, .95, m.ab) : 0)); S.uBoca = [0, 0, 0, 0]; } if (m.passou < (BOCA[A] ? -m.r * .62 : 0)) CENAS[A](1); }
        else if (dentro) { so(O[2] < -.4 ? fimDoTubo(1) : TUDO, () => CENAS[2]()); forro(1); }
        const lg = s < 1 ? suave(.6, 4.5, longe(2)) * (dentro ? 1 : 1 - suave(.3, 3.4, K.p[2])) : 0, po = { uCorA: [.55, .85, .9], uCorB: [1, .66, .45], uNevoa: .036 };
        if (lg > .01) so(abertura, () => { fio(M.tunel, { ...cores, uMexe: .11 * forca, uA: mix(.16, .06, virada) * lg, uNevoa: .036 }); claro(P.po, M.poDentro, { ...po, uA: lg }); });
        if (s > 1) { claro(P.po, M.poRota, { ...po, uCorB: mixV([1, .55, .38], SOL, virada), uA: .9, uNevoa: .05 }); }
        if (s < .5 && !dentro) claro(P.po, M.poCabeca, { ...po, uLado: 1, uCorB: mixV([1, .55, .38], SOL, virada), uA: .8 * rep, uNevoa: .02 }); if (s > .75) claro(P.po, M.poPerto, { ...po, uCorB: mixV([1, .55, .38], SOL, virada), uA: .8 * suave(.75, 1, s), uNevoa: .02 });
      }
      if (prontas && !dentro && tex[n1 + 'm']) camadaF(P.foto, C.cabeca, { ...q1, uLado: 2, uModo: 5, uAnsia: ansia, uImg: tex[n1], uMasc: tex[n1 + 'm'], uBase: tex['1-rel'], uLuzF: .75, uDedo: luzP, uDedoF: 0, uVoz: 0, uPulsa: 0, uEmpurra: 0, uPena: 2, uPenaY: largo ? 2 : .72, uOndaF: onda * .5, uNear: .5, uMistura: 1 - suave(.6, .97, rep) });
      const comBrilho = viaja > .02 && !leve; if (celular) finalizar(W0, H0, W, H, quadroC, comBrilho ? viaja * mix(.28, .16, virada) : 0, mix(.36, .66, virada));
      else if (comBrilho) brilhar(W, H, viaja * mix(.28, .16, virada), mix(.36, .66, virada));
      const na = (p) => { const e = soma(p, O, -1), z = ponto(e, frente); return z < .3 ? null : [cx * w + ponto(e, dir) * F / z, cy * h - ponto(e, cima) * F / z, z]; };
      const naFoto = (k, x, y, d) => { const Q = FOTOS[k]; return na(soma(Q.p, [(x - .5) * ASP / Q.g * d, (.5 - y) / Q.g * d, -d])); };
      return { na, naFoto, k: k0, u, volta, rep, solta: k0 === 3 ? suave(.5, 1, v) : 0, sai: k0 === 4 ? suave(.55, .85, v) : 0, nos: k0 === 2 ? M.nos.map((m) => { const p = na(m.c); return p && [p[0], p[1], m.r * F / p[2]]; }) : null, viaja, cx, cy, F, fundo: mixV([5, 20, 28], [30, 78, 80], virada), pausa: f.pausa, voz: v, marcas: f.marcas, t: forca ? t : 0 };
    }

    function quadroLivre(w, h, fb) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); let f = null; if (fb) { f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); } return { t, f, w, h }; }
    let palcoT = null; function palco(W, H) { if (palcoT && palcoT.w === W && palcoT.h === H) return palcoT; if (palcoT) { gl.deleteTexture(palcoT.t); gl.deleteFramebuffer(palcoT.f); } return palcoT = quadroLivre(W, H, 1); }
    function finalizar(W0, H0, W, H, cena, forca, corte) {
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); const parte = [W / W0, H / H0]; let a2, b2;
      if (forca) { const [, a, a_, b, b_] = telas(W0, H0).t; a2 = a_; b2 = b_; const passa = (de, para, px, py, corte = 0, uParte = [1, 1]) => { gl.bindFramebuffer(gl.FRAMEBUFFER, para.f); gl.viewport(0, 0, para.w, para.h); poe(P.borra, TELA, { uTex: de.t, uPasso: [px * uParte[0], py * uParte[1]], uCorte: corte, uParte }); };
        passa(cena, a, 1.2 / a.w, 0, corte, parte); passa(a, a2, 0, 1.2 / a.h); passa(a2, b, 1.3 / b.w, 0); passa(b, b2, 0, 1.3 / b.h); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W0, H0); poe(P.fim, TELA, { uTex: cena.t, uImg2: a2?.t, uBase2: b2?.t, uA: forca * .5, uParte: parte, uPasso: [1 / W0, 1 / H0], uCorte: .17, uTeto: [(W - .5) / W0, (H - .5) / H0] });
    }
    let nev = null; function nevoa(W, H) { const w = Math.max(1, W >> 2), h = Math.max(1, H >> 2); if (nev && nev.w === w && nev.h === h) return nev; if (nev) { gl.deleteTexture(nev.t); gl.deleteFramebuffer(nev.f); } return nev = quadroLivre(w, h, 1); }
    /* prepara tudo antes da viagem: desenha cada parada num ponto só, pra placa de vídeo não engasgar no caminho */
    let aquecendo = false; function aquecer(w, h, u) { rota(); aquecendo = true; gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); viajar(w, h, { u, voz: u % 1 ? 1 : 0 }); gl.disable(gl.SCISSOR_TEST); aquecendo = false; }

    /* texturas do brilho, do tamanho certo pra tela de agora */
    let brilho = null;
    function telas(W, H) {
      if (brilho && brilho.W === W && brilho.H === H) return brilho; if (brilho) { for (const t of brilho.t) gl.deleteTexture(t.t); for (const t of brilho.t) if (t.f) gl.deleteFramebuffer(t.f); }
      const nova = quadroLivre;
      const a = [W >> 2, H >> 2], b = [W >> 4, H >> 4].map((v) => Math.max(1, v)); brilho = { W, H, t: [celular ? { t: null } : nova(W, H), nova(...a, 1), nova(...a, 1), nova(...b, 1), nova(...b, 1)] }; return brilho;
    }
    function brilhar(W, H, forca, corte0 = .3) {
      const [cena, a, a2, b, b2] = telas(W, H).t; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cena.t); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H);
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
      const passa = (de, para, px, py, corte = 0) => { gl.bindFramebuffer(gl.FRAMEBUFFER, para.f); gl.viewport(0, 0, para.w, para.h); poe(P.borra, TELA, { uTex: de.t, uPasso: [px, py], uCorte: corte }); };
      passa(cena, a, 1.2 / a.w, 0, corte0); passa(a, a2, 0, 1.2 / a.h); passa(a2, b, 1.3 / b.w, 0); passa(b, b2, 0, 1.3 / b.h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); poe(P.soma, TELA, { uTex: a2.t, uA: .5 * forca }); poe(P.soma, TELA, { uTex: b2.t, uA: .5 * forca });
    }

    return { viajar, aquecer, carregarFotos, poeTextura, montarFotos, gl };
  }
  /* véu atrás do texto e legendas presas a pontos das imagens, num canvas comum por cima do 3D */
  const LUG = { rota: [[.55, .77], [.67, .735], [.71, .52], [.84, .42]] };
  function legendar(g, w, h, r, txt, topo = h * .6, veu) {
    const rgba = (k, a) => `rgba(${k.map(Math.round).join(',')},${lim(a).toFixed(3)})`, largo = Cena.ehLargo(w, h), baixo = largo && h <= 560, movel = Cena.ehMovel(w, h), px = movel ? 13 : 16, postas = [], o = suave(.8, 1, r.rep); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${px}px Figtree, "Helvetica Neue", Arial, sans-serif`;
    const v = largo ? g.createLinearGradient(w * .1, 0, w * .44, 0) : g.createLinearGradient(0, topo - 90, 0, topo + 10), f = suave(.3, 1, r.rep); if (movel) { if (veu) veu.style.opacity = 0; } else if (veu) { const cor = r.fundo.map((k) => Math.round(k / 3) * 3).join(','), chave = largo + baixo + cor + (largo ? 0 : Math.round(topo)); if (veu.chave !== chave) { veu.chave = chave; veu.style.background = largo ? `linear-gradient(90deg,rgba(${cor},.84) ${baixo ? 42 : 10}%,rgba(${cor},0) ${baixo ? 66 : 44}%)` : `linear-gradient(180deg,rgba(${cor},0) ${Math.round(topo) - 90}px,rgba(${cor},.84) ${Math.round(topo) + 10}px)`; } veu.style.opacity = f.toFixed(2); } else if (f > .01) { v.addColorStop(largo ? 0 : 1, rgba(r.fundo, .84 * f)); v.addColorStop(largo ? 1 : 0, rgba(r.fundo, 0)); g.fillStyle = v; g.fillRect(0, 0, w, h); }
    if (o < .01) return; const x0 = movel ? 6 : w * .3, y1 = movel ? h - 150 : h * .76;
    const etiqueta = (l, p, a, cor = r.fundo) => { if (!p || a < .02) return; const lw = Math.max(...l.map((t) => g.measureText(t).width)) + px * 1.3, lh = l.length * px * 1.2 + px * .7, x = lim(p[0], x0 + lw / 2, w - lw / 2 - 6), y0 = lim(p[1], lh / 2 + (movel ? 62 : 10), y1 - lh / 2), livre = (y) => y >= lh / 2 + (movel ? 58 : 6) && y <= y1 - lh / 2 + 1 && !postas.some((o) => Math.abs(o[0] - x) < (o[2] + lw) / 2 + 4 && Math.abs(o[1] - y) < (o[3] + lh) / 2 + 3), y = [0, 1, -1, 2, -2].map((k) => y0 + k * lh * 1.12).find(livre); if (y === undefined) return; postas.push([x, y, lw, lh]); g.fillStyle = rgba(cor.map((k) => k * .6), .76 * a); g.beginPath(); g.roundRect(x - lw / 2, y - lh / 2, lw, lh, Math.min(lh / 2, 18)); g.fill(); g.fillStyle = rgba([236, 244, 239], a); l.forEach((t, i) => g.fillText(t, x, y + (i - (l.length - 1) / 2) * px * 1.2 + 1)); return [x, y]; };
    // os nomes só aparecem quando a pessoa mexe: o nó tocado, um por vez, e o trecho do ciclo
    const m = r.marcas || {}; if (r.k === 2 && r.nos && !r.volta && !movel) { const i = (m.nos || []).reduce((q, a, k, l) => (a > (l[q] || 0) ? k : q), 0), a = m.nos?.[i] || 0; if (r.nos[i] && a > .02) etiqueta(txt.nos[i], r.nos[i], o * a); }
    if (r.k === 4 && !r.volta) txt.ciclo.forEach((l, i) => { const a = i === m.trecho ? m.trechoF : i === (m.trecho + 1) % 4 ? m.trechoF * m.avanco : 0; etiqueta(l, r.naFoto(4, ...ESTACOES[i], distPista(ESTACOES[i][1])), o * Math.max(movel ? 0 : .72, a || 0), a > .3 ? [150, 66, 44] : r.fundo); });
    if (r.k === 4 && r.volta && !movel) txt.degraus.forEach((l, i) => etiqueta(l, r.naFoto(4, ...LUG.rota[i], distPista(LUG.rota[i][1])), o * suave(.2 + i * .15, .45 + i * .15, m.rota || 0)));
  }
  /* o caminho, da cabeça (0) ao alarme (4). A volta passa pelos mesmos pontos */
  const TRECHO = (() => { const a = FOTOS[1].p, b = FOTOS[2].p, l = [
    [0, a, 0, 0, 1.2], [.16, [mix(a[0], 0, .35), a[1] * .6, 4.6], 0, 0, 1.12], [.32, [-.03, -.08, 2.3], 0, 0, 1.02], [.45, [0, 0, .5], 0, 0, .96], [.53, [0, 0, -1], 0, 0, .92], [.66, eixo(-4.5), 0, 0, .9], [.84, mixV(eixo(-10), b, .5).map((v, i) => (i === 2 ? -10.4 : v)), 0, 0, .9], [1, b, 0, 0, .92]];
    for (const k of [2, 3, 4]) { const n = IDA[k][0] + IDA[k][1]; for (let i = 1; i <= 16; i++) { const q = i / 16, d = n * mix(q, suave(0, 1, q), .8), a = percurso(k, Math.max(0, d - .5)), b = percurso(k, Math.min(n, d + .5)), e = raio(k), t = lim(Math.sin(Math.PI * q) * 2), z = Math.max(.2, a[2] - b[2]); l.push([k - 1 + q, percurso(k, d), -Math.atan(((b[0] - a[0]) / z - e[0]) * .85) * t, Math.atan(((b[1] - a[1]) / z - e[1]) * .85) * t, mix(.92, .86, t)]); } }
    return l.map(([u, p, g, i, f]) => [u, ...p, g, i, f]); })();
  return { criar, legendar, distPista, ESTACOES, FOTOS };
})();
if (typeof module !== 'undefined') module.exports = Mundo;
