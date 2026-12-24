/* base, árvore e cartão da pessoa */
const $ = s => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};

/* ---------- lados e ramos ---------- */
const RAMOS = { rui: '#b09a55', mantonieta: '#7385ad' };
const ramo = {};
const marcar = (id, r) => { if (!id || !P[id] || ramo[id]) return; ramo[id] = r; marcar(P[id].p, r); marcar(P[id].m, r); };
Object.keys(RAMOS).forEach(r => marcar(r, r));
const traco = id => ramo[id] === 'ambos' ? DOS_DOIS : RAMOS[ramo[id]] || '#9d978a';
const antepassados = (id, set = new Set()) => { if (id && P[id] && !set.has(id)) { set.add(id); antepassados(P[id].p, set); antepassados(P[id].m, set); } return set; };
const LADO = { pai: antepassados('carlos'), mae: new Set() };
/* quem é antepassado do vô Rui e também da vó Maria Antonieta ganha uma cor própria */
const DOS_DOIS = '#5f9474', daVo = antepassados('mantonieta');
for (const id of antepassados('rui')) if (daVo.has(id)) ramo[id] = 'ambos';
let lado = 'todos';
const noLado = id => lado === 'todos' || LADO[lado].has(id) || id === 'rafael' || id === 'paula';
const aoMudarLado = [];

/* ---------- nomes, datas, lugares ---------- */
const ano = s => (s || '').match(/\d{4}/)?.[0] || '';
const anos = p => p.d ? `${ano(p.b) || '?'} – ${ano(p.d)}` : p.b ? `n. ${ano(p.b)}` : '';
const iniciais = n => { const w = n.split(' ').filter(x => x.length > 2); return (w[0]?.[0] || '') + (w.length > 1 ? w.at(-1)[0] : ''); };
const lugar = l => L[l]?.[0] || l;
const cidade = l => l ? lugar(l).split(',')[0] : '';
const pais = l => {
  if (!l) return '';
  if (['gorgo', 'conegliano', 'bassano', 'trieste'].includes(l) || /It[aá]l/i.test(l)) return '🇮🇹';
  if (l === 'portugal' || /Portugal|A[çz]ores/i.test(l)) return '🇵🇹';
  if (/Espanha|Spain/i.test(l)) return '🇪🇸';
  if (/Fran[cç]a|France/i.test(l)) return '🇫🇷';
  return L[l] || /Bra[sz]il|São Paulo|Minas Gerais|Rio de Janeiro|Colônia|Colonial/i.test(l) ? '🇧🇷' : '';
};
const filhos = id => Object.keys(P).filter(k => P[k].p === id || P[k].m === id);
const geracao = (() => { const g = { rafael: 0, paula: 0 }; let fila = ['rafael'];
  while (fila.length) { const k = fila.shift(); for (const x of [P[k].p, P[k].m]) if (x && g[x] == null) { g[x] = g[k] + 1; fila.push(x); } } return g; })();
const parentesco = id => {
  const g = geracao[id], f = P[id].g === 'F';
  if (g == null) { /* tios e primos */
    const pai = P[id].p || P[id].m;
    if (geracao[pai] === 2) return f ? 'tia' : 'tio';
    if (geracao[P[pai]?.p] === 2) return f ? 'prima' : 'primo';
  }
  if (!g) return '';
  if (g > 7) return `antepassad${f ? 'a' : 'o'} (${g}ª geração)`;
  return ['', f ? 'mãe' : 'pai', f ? 'avó' : 'avô', f ? 'bisavó' : 'bisavô', f ? 'trisavó' : 'trisavô', f ? 'tetravó' : 'tetravô', f ? 'pentavó' : 'pentavô', f ? 'hexavó' : 'hexavô'][g];
};
const casamentos = { 'giobatta|renco': 1904, 'armando|rosalina': 1918, 'marcolino|pimentel': 1849, 'pacifico|benoni': 1893, 'josepairui|neuza': 1937 };
const casou = (a, b) => casamentos[a + '|' + b] || P[a]?.cas?.[b] || P[b]?.cas?.[a];

/* ---------- árvore: casais lado a lado, como num quadro de família ----------
   Você embaixo; cada casal é uma dupla do mesmo tamanho; um fio fino desce do coração até o filho. */
let raiz = null, view = { x: 0, y: 0, k: 1 };
const AV = 34, CASAL = 156, FOLGA = 34, ALT = 228;
const mundo = $('#mundo'), stage = $('#stage'), tip = $('#tip'), tree = $('#tree');
const quebrar = (s, n) => s.split(' ').reduce((l, w) => { const u = l.at(-1); if (u && (u + ' ' + w).length <= n) l[l.length - 1] = u + ' ' + w; else l.push(w); return l; }, []);
let posicoes = {}, rodape = {};
let desenhados = []; /* cada cartão e cada fio, com o retângulo que ocupa */
const guardar = (e, x0, y0, x1, y1) => desenhados.push({ e, x0, y0, x1, y1 });

/* quando primos se casam, o mesmo antepassado chega por dois caminhos: ele é desenhado uma vez só */
let vistos = new Set();

/* duas versões: a essencial mostra todos até a 5ª geração acima e, dali para cima, só o caminho até
   quem tem história, retrato ou pelo menos três documentos; a completa mostra todo mundo */
const ATE = 5;
let completa = false, enxuta = true; /* a essencial é a principal: é sempre ela que abre */
const importante = id => id in HISTORIAS || id in RELATOS || id in FOTOS || D.filter(d => d.q.includes(id)).length >= 3;
const levaA = new Map();
function leva(id) {
  if (!id || !P[id]) return false;
  if (!levaA.has(id)) { levaA.set(id, false); levaA.set(id, importante(id) || leva(P[id].p) || leva(P[id].m)); }
  return levaA.get(id);
}
/* o lado do vô Rui é muito maior: nele, acima da 5ª geração, a essencial sobe só pelo caminho mais curto
   até estes nomes, para ficar do tamanho do lado da vó Maria Antonieta */
const ALVOS_RUI = ['G339-NVC', '9F39-64K', 'L85P-8CJ']; /* Amador Bueno e o Anhanguera já aparecem pelo lado dela */
let cortes = null;
function sobe(filho, id) {
  if (!cortes) {
    const trilha = new Set();
    /* quem tem história para ler também entra, com o caminho até ele */
    for (const alvo of [...ALVOS_RUI, ...Object.keys(HISTORIAS), ...Object.keys(RELATOS)]) {
      const fila = [['rui']], visto = new Set();
      while (fila.length) {
        const c = fila.shift(), k = c.at(-1);
        if (k === alvo) { c.forEach(x => trilha.add(x)); break; }
        if (visto.has(k) || !P[k]) continue;
        visto.add(k);
        for (const x of [P[k].p, P[k].m]) if (x) fila.push([...c, x]);
      }
    }
    cortes = { trilha, rui: antepassados('rui'), outro: antepassados('mantonieta') };
  }
  return cortes.rui.has(filho) && !cortes.outro.has(filho) ? cortes.trilha.has(id) : leva(id);
}
/* quem entra na versão essencial */
function essenciais(id, set = new Set()) {
  if (!id || !P[id] || set.has(id)) return set;
  set.add(id);
  if (geracao[id] < ATE || sobe(id, P[id].p) || sobe(id, P[id].m)) { essenciais(P[id].p, set); essenciais(P[id].m, set); }
  return set;
}
/* põe os itens de um andar o mais perto possível de onde cada um queria ficar, na ordem e sem encostar */
function assentar(itens) {
  let soma = 0;
  const blocos = [];
  itens.forEach((u, i) => {
    if (i) soma += itens[i - 1].meia + u.meia + FOLGA;
    u.desl = soma;
    let bloco = { total: u.quer - soma, n: 1 };
    while (blocos.length && blocos.at(-1).total / blocos.at(-1).n >= bloco.total / bloco.n) {
      const antes = blocos.pop();
      bloco = { total: antes.total + bloco.total, n: antes.n + bloco.n };
    }
    blocos.push(bloco);
  });
  let i = 0;
  for (const bl of blocos) for (let j = 0; j < bl.n; j++, i++) itens[i].x = bl.total / bl.n + itens[i].desl;
}
/* o casal de pais de alguém: inteiro na primeira vez, atalho nas outras */
function casalDe(filho) {
  const ids = [P[filho].p, P[filho].m].filter(Boolean);
  if (!ids.length) return null;
  /* na versão essencial, lá em cima só sobe por onde há alguém importante; o par aparece junto */
  if (enxuta && !(geracao[filho] < ATE) && !ids.some(id => sobe(filho, id))) return null;
  if (ids.every(id => vistos.has(id))) return { ja: ids, meia: 73 };
  ids.forEach(id => vistos.add(id));
  return { ids, dx: ids.length === 2 ? [-CASAL / 2, CASAL / 2] : [0], meia: ids.length === 2 ? CASAL / 2 + 73 : 73 };
}

/* quem tem as melhores histórias ganha anel dourado e estrela, para chamar o clique */
const DESTAQUES = new Set(['LD7B-Z88', 'KC23-JXL', 'LCZ9-PWP', 'LBYC-C84', 'LZ1L-QJW', 'G339-NVC', 'G339-1Q6', 'PMPK-F25', 'GSHQ-2Z5', '9F39-64K', 'MVVZ-BJV', 'LZLS-V66',
  'KN1K-VSB', 'LT9R-9D1', 'theodoro', 'jbloyola', 'armando', 'giobatta', 'renco', 'josepairui', 'neuza', 'chrisanto', 'ramoa']);

function cartao(id, x, y) {
  const p = P[id], g = el('g', { class: 'w', 'data-id': id, tabindex: 0, role: 'button', 'aria-label': p.n, transform: `translate(${x} ${y})` }, mundo);
  posicoes[id] ||= [x, y];
  guardar(g, x - 73, y - 44, x + 73, y + 120);
  el('rect', { class: 'area', x: -73, y: -44, width: 146, height: 160, rx: 16 }, g);
  const destaque = DESTAQUES.has(id) || id in HISTORIAS || id in RELATOS;
  if (destaque) { g.classList.add('destaque'); el('circle', { class: 'halo', r: AV + 9 }, g); }
  el('circle', { class: 'aro', r: AV + 4, stroke: traco(id) }, g);
  el('circle', { class: 'fundo', r: AV, fill: traco(id) }, g);
  el('text', { y: 7, class: 'ini', fill: traco(id) }, g).textContent = iniciais(p.n);
  if (id in FOTOS) el('image', { x: -AV, y: -AV, width: AV * 2, height: AV * 2, preserveAspectRatio: 'xMidYMid slice', href: `fotos/${FOTOS[id]}` }, g).style.clipPath = 'circle(50%)';
  if (destaque) {
    el('circle', { class: 'selo', cx: AV - 3, cy: -AV + 3, r: 11 }, g);
    el('text', { class: 'estrela', x: AV - 3, y: -AV + 7 }, g).textContent = '★';
    el('title', {}, g).textContent = `${p.n}: tem história para ler`;
  }
  let linhas = quebrar(p.n, 19);
  if (linhas.length > 3) linhas = [linhas[0], linhas[1], linhas.slice(2).join(' ').slice(0, 17) + '…'];
  let ty = AV + 23;
  linhas.forEach(l => { el('text', { y: ty, class: 'nome' }, g).textContent = l; ty += 15; });
  if (anos(p)) { el('text', { y: ty + 1, class: 'ano' }, g).textContent = anos(p); ty += 13; }
  const onde = cidade(p.bp);
  if (onde) el('text', { y: ty + 2, class: 'ano' }, g).textContent = `${pais(p.bp)} ${onde.length > 20 ? onde.slice(0, 19) + '…' : onde}`.trim();
  rodape[id] = ty - 4; /* onde o texto do cartão termina */
}

let fios = null;
const fio = (d, x1, y1, x2, y2) => guardar(el('path', { d, class: 'galho' }, fios), Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2));
/* desce, vira com canto arredondado, anda, vira de novo e chega */
function descer(x1, y1, x2, y2, meio) {
  const d = x2 - x1;
  if (Math.abs(d) < 1) return fio(`M${x1} ${y1}V${y2}`, x1, y1, x2, y2);
  const s = Math.sign(d), r = Math.min(18, Math.abs(d) / 2);
  fio(`M${x1} ${y1}V${meio - r}Q${x1} ${meio} ${x1 + s * r} ${meio}H${x2 - s * r}Q${x2} ${meio} ${x2} ${meio + r}V${y2}`, x1, y1, x2, y2);
}
/* linhas que andariam uma por cima da outra ganham alturas diferentes, sem se cruzar.
   Devolve quantas alturas o andar precisou */
const DEGRAU = 9;
function separar(ligas) {
  let maior = 0;
  for (const lado of [1, -1]) {
    const grupo = ligas.filter(l => Math.sign(l.de - l.ate) === -lado).sort((a, b) => lado * (b.de - a.de));
    const postas = [];
    for (const l of grupo) {
      const ini = Math.min(l.de, l.ate), fim = Math.max(l.de, l.ate);
      l.nivel = 0;
      for (let i = postas.length - 1; i >= 0; i--) {
        const o = postas[i];
        if (o.ini < fim + 12 && o.fim > ini - 12) l.nivel = Math.max(l.nivel, o.nivel + 1);
      }
      postas.push({ ini, fim, nivel: l.nivel });
      maior = Math.max(maior, l.nivel);
    }
  }
  return maior;
}

/* no segundo caminho fica só um atalho, que leva até onde a pessoa já está */
function atalho(ids, x, y) {
  const nomes = ids.map(i => primeiro(i)).join(' e ');
  const g = el('g', { class: 'w ja', 'data-id': ids[0], tabindex: 0, role: 'button', 'aria-label': `${ids.map(i => P[i].n).join(' e ')}: já aparece na árvore`, transform: `translate(${x} ${y})` }, mundo);
  guardar(g, x - 73, y - 30, x + 73, y + 70);
  el('rect', { class: 'area', x: -73, y: -30, width: 146, height: 100, rx: 16 }, g);
  el('circle', { class: 'aro', r: 18, stroke: traco(ids[0]) }, g);
  el('text', { y: 5, class: 'seta' }, g).textContent = '↗';
  el('text', { y: 37, class: 'nome' }, g).textContent = nomes;
  el('text', { y: 51, class: 'ano' }, g).textContent = ids.length > 1 ? 'já estão na árvore' : 'já está na árvore';
  return [x, y + 58];
}

/* os números da família, ao lado do botão da árvore */
function numeros() {
  const todos = [...antepassados(FAMILIAS[FAMILIA].de)].map(id => P[id]);
  const aqui = new Set([...mundo.querySelectorAll('.w:not(.ja)')].map(w => w.dataset.id).filter(id => geracao[id] > 0)).size;
  const anos_ = todos.map(p => +ano(p.b)).filter(Boolean);
  const itens = [
    [todos.length, 'antepassados'],
    ...(aqui < todos.length ? [[aqui, 'nesta árvore']] : []),
    [Math.max(...Object.values(geracao)), 'gerações'],
    [Math.min(...anos_), 'nascimento mais antigo'],
    [D.filter(d => !OCULTOS[d.f]).length, 'documentos'],
  ];
  $('#numeros').innerHTML = itens.map(([n, t]) => `<span><b>${typeof n === 'number' && t !== 'nascimento mais antigo' ? n.toLocaleString('pt-BR') : n}</b>${t}</span>`).join('') +
    '<span class="legenda"><i>★</i>história para ler</span>' +
    (todos.length && [...daVo].some(id => ramo[id] === 'ambos') ? `<span class="legenda"><i style="color:${DOS_DOIS}">●</i>dos dois avós</span>` : '');
}

/* desenha um andar (geração) por vez, de baixo para cima: cada casal fica em cima do filho e só se
   afasta o quanto os vizinhos do mesmo andar pedem, então os ramos altos não empurram os de baixo */
function desenhar() {
  mundo.textContent = ''; posicoes = {}; desenhados = [];
  fios = el('g', {}, mundo);
  vistos = new Set();
  /* ao partir de alguém que ficou fora da essencial, mostra tudo daquele ponto */
  enxuta = !completa && (!raiz || geracao[raiz] == null || essenciais('rafael').has(raiz));
  $('#completa').textContent = completa ? '← Árvore principal' : 'Árvore completa';
  document.querySelectorAll('#modoArv button').forEach(b => b.setAttribute('aria-pressed', completa === (b.dataset.completa === '1')));
  const base = raiz || 'rafael';
  const ramos = !raiz && FAMILIAS[FAMILIA].ramos;
  let andar = [], y = 0;
  if (ramos) {
    /* embaixo, os primos; um andar acima, os pais deles, todos ligados ao mesmo casal de avós */
    for (const [pai, x, filhos_] of ramos) {
      cartao(pai, x, -ALT);
      filhos_.forEach((id, i) => {
        const fx = x + (i - (filhos_.length - 1) / 2) * CASAL;
        cartao(id, fx, 0);
        descer(x, -ALT + rodape[pai], fx, -AV - 9, -AV - 34);
      });
      vistos.add(pai);
    }
    y = -ALT;
    andar = [Object.assign(casalDe('carlos'), { quer: 0, irmaos: true, pes: ramos.map(([, x]) => ({ x, y })) })];
  } else {
    const filhos_ = raiz ? [[raiz, 0]] : [['rafael', -CASAL / 2], ['paula', CASAL / 2]];
    for (const [id, x] of filhos_) cartao(id, x, 0);
    const primeiroCasal = casalDe(base);
    if (primeiroCasal) andar = [Object.assign(primeiroCasal, { quer: 0, pes: filhos_.map(([, x]) => ({ x, y: 0 })) })];
  }
  while (andar.length) {
    assentar(andar);
    const ligas = andar.flatMap(u => u.pes.map(p => ({ u, p, de: u.x, ate: p.x })));
    const niveis = separar(ligas.filter(l => !l.u.irmaos)); /* irmãos dividem a mesma linha */
    y -= ALT + niveis * DEGRAU;
    const acima = [];
    for (const u of andar) {
      let saida;
      if (u.ja) saida = atalho(u.ja, u.x, y);
      else {
        u.ids.forEach((id, i) => {
          const x = u.x + u.dx[i];
          cartao(id, x, y);
          const pais_ = casalDe(id);
          if (pais_) acima.push(Object.assign(pais_, { quer: x, pes: [{ x, y }] }));
        });
        if (u.ids.length === 2) {
          const [a, b] = u.ids;
          fio(`M${u.x - CASAL / 2 + AV + 9} ${y}H${u.x + CASAL / 2 - AV - 9}`, u.x - CASAL / 2, y, u.x + CASAL / 2, y);
          el('text', { x: u.x, y: y + 5, class: 'coracao' }, mundo).textContent = '♥';
          const m = casou(a, b);
          if (m) el('text', { x: u.x, y: y - 13, class: 'casou' }, mundo).textContent = `m. ${m}`;
          saida = [u.x, y + 9];
        } else saida = [u.x, y + rodape[u.ids[0]]];
      }
      u.saida = saida;
    }
    for (const { u, p, nivel = 0 } of ligas) descer(u.saida[0], u.saida[1], p.x, p.y - AV - 9, p.y - AV - 34 - (niveis - nivel) * DEGRAU);
    andar = acima;
  }
  $('#raiz').hidden = !raiz;
  numeros();
}

const aplicar = () => {
  mundo.setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.k})`);
  $('#zoom').textContent = Math.max(1, Math.round(view.k * 100)) + '%';
  recortar();
};
/* só o que está na tela (com uma folga em volta) é desenhado, e de longe cada pessoa vira um ponto:
   assim a árvore completa, com mais de dois mil cartões, continua leve */
function recortar() {
  const W = stage.clientWidth, H = stage.clientHeight, { x, y, k } = view;
  if (!W) return;
  const longe = completa && k < .28; /* a principal fica sempre com fotos e nomes */
  tree.classList.toggle('longe', longe);
  /* quanto mais longe, maior o ponto, para continuar aparecendo */
  if (longe) tree.style.setProperty('--ponto', `${Math.round(Math.min(76, Math.max(34, 1.8 / k)))}px`);
  const o = (-150 - x) / k, l = (W + 150 - x) / k, n = (-150 - y) / k, s = (H + 150 - y) / k;
  for (const d of desenhados) {
    const v = d.x1 >= o && d.x0 <= l && d.y1 >= n && d.y0 <= s;
    if (v !== d.v) { d.v = v; d.e.style.display = v ? '' : 'none'; }
  }
}
function enquadrar() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !desenhados.length) return;
  /* medido pelos retângulos guardados: o que está fora da tela não entra no getBBox */
  const b = desenhados.reduce((a, d) => ({ x: Math.min(a.x, d.x0), y: Math.min(a.y, d.y0), x1: Math.max(a.x1, d.x1), y1: Math.max(a.y1, d.y1) }), { x: 0, y: 0, x1: 0, y1: 0 });
  b.width = b.x1 - b.x; b.height = b.y1 - b.y;
  const k = Math.min((w - 48) / b.width, (h - 200) / b.height, 1);
  /* no celular a árvore completa é larga demais para caber: afasta só até onde ainda se enxerga, centrada em vocês */
  if (w <= 700 && k < .1) view = { k: .1, x: w / 2, y: h * .72 };
  else view = { k, x: w / 2 - (b.x + b.width / 2) * k, y: h / 2 - (b.y + b.height / 2) * k };
  aplicar();
}
function irPara(x, y, k = .9, meio = .5) { view = { k, x: stage.clientWidth / 2 - x * k, y: stage.clientHeight * meio - y * k }; aplicar(); }
/* a vista de chegada: perto o bastante para ler, com a família próxima */
/* na tela estreita não cabem os quatro filhos: começa em cima de vocês, e não no meio dos avós */
const meuX = () => stage.clientWidth <= 700 && posicoes.rafael && posicoes.paula ? (posicoes.rafael[0] + posicoes.paula[0]) / 2 : 0;
const inicio = () => irPara(meuX(), 0, .75, .72); /* sempre começa em vocês */
/* desliza a tela até (x, y); quando é longe, afasta um pouco no meio do caminho */
let passo = 0;
const parar = () => cancelAnimationFrame(passo);
function deslizar(x, y, k, meio = .5, aoChegar) {
  parar();
  const w = stage.clientWidth, h = stage.clientHeight, k0 = view.k;
  const x0 = (w / 2 - view.x) / k0, y0 = (h * meio - view.y) / k0;
  const longe_ = Math.hypot(x - x0, y - y0) * Math.min(k0, k) / w; /* distância em telas */
  const tempo = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.min(1300, 550 + 220 * longe_);
  const recuo = Math.min(1.2, Math.max(0, longe_ - .7) * .5), t0 = performance.now();
  const quadro_ = agora => {
    const t = tempo ? Math.min(1, Math.max(0, agora - t0) / tempo) : 1;
    const s = t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    irPara(x0 + (x - x0) * s, y0 + (y - y0) * s, k0 * (k / k0) ** s / (1 + recuo * Math.sin(Math.PI * s)), meio);
    if (t < 1) passo = requestAnimationFrame(quadro_); else aoChegar?.();
  };
  passo = requestAnimationFrame(quadro_);
}
const cartaoDe = id => mundo.querySelector(`.w[data-id="${id}"]:not(.ja)`);
function voar(id) {
  if (!posicoes[id]) return;
  const [x, y] = posicoes[id], k = .85;
  /* com a ficha aberta, a pessoa fica no meio do espaço que sobra */
  const ficha = $('#panel').classList.contains('on') ? $('#panel').offsetWidth + 12 : 0;
  const desvio = stage.clientWidth - ficha > 180 ? ficha / 2 : 0;
  if (ficha) cartaoDe(id)?.classList.add('sel');
  /* no celular a ficha cobre a metade de baixo: a pessoa sobe para o que sobra */
  const meio = ficha && matchMedia('(max-width:700px)').matches ? .22 : .5;
  deslizar(x + desvio / k, y + 40, k, meio);
}
function zoom(f, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
  parar();
  const k = Math.max(.02, Math.min(3, view.k * f));
  view.x = x - (x - view.x) * k / view.k; view.y = y - (y - view.y) * k / view.k; view.k = k; aplicar();
}
function subirPara(id) {
  raiz = id === 'rafael' || id === 'paula' ? null : id;
  desenhar(); inicio();
}

/* arrastar e ampliar: serve para a árvore e para o mapa */
function navegavel(alvo, mover, ampliar) {
  const dedos = new Map(), estado = { andou: 0 };
  alvo.addEventListener('wheel', e => { e.preventDefault(); ampliar(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });
  alvo.addEventListener('pointerdown', e => {
    e.preventDefault(); /* impede que o arrasto selecione os textos */
    getSelection()?.removeAllRanges();
    if (!dedos.size) estado.andou = 0;
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
  });
  addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId)) return;
    const [px, py] = dedos.get(e.pointerId), outro = [...dedos].find(([i]) => i !== e.pointerId)?.[1];
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    estado.andou += Math.abs(e.clientX - px) + Math.abs(e.clientY - py);
    if (outro) return ampliar(Math.hypot(e.clientX - outro[0], e.clientY - outro[1]) / (Math.hypot(px - outro[0], py - outro[1]) || 1), outro[0], outro[1]);
    alvo.classList.add('drag'); mover(e.clientX - px, e.clientY - py);
  });
  const soltar = e => { dedos.delete(e.pointerId); alvo.classList.remove('drag'); };
  addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  estado.ativo = () => dedos.size > 0;
  return estado;
}
stage.addEventListener('pointerdown', parar);
const gesto = navegavel(stage, (dx, dy) => { view.x += dx; view.y += dy; aplicar(); }, zoom);
stage.addEventListener('pointermove', e => {
  const w = e.target.closest('.w'), ver = w && !gesto.ativo() && view.k < .45;
  tip.style.opacity = ver ? 1 : 0;
  if (ver) { const p = P[w.dataset.id]; tip.textContent = [p.n, anos(p)].filter(Boolean).join(' · '); tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 14 + 'px'; }
});
stage.addEventListener('pointerleave', () => tip.style.opacity = 0);
stage.addEventListener('click', e => {
  if (gesto.andou > 8) return;
  const w = e.target.closest('.w');
  if (!w) return fechar();
  tip.style.opacity = 0;
  destacarNaArvore(w.dataset.id);
  if (view.k >= .45) abrir(w.dataset.id);
  voar(w.dataset.id);
});
stage.addEventListener('keydown', e => { const w = e.target.closest('.w'); if (w && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(w.dataset.id); voar(w.dataset.id); } });

$('#mais').onclick = () => zoom(1.4);
$('#menos').onclick = () => zoom(1 / 1.4);
$('#fit').onclick = enquadrar;
$('#eu').onclick = () => deslizar(meuX(), 0, .75, .72);
$('#raiz').onclick = () => subirPara('rafael');
/* no celular o cartão de números fica recolhido, para não cobrir a árvore */
const abrirNumeros = v => { $('.topo').classList.toggle('aberto', v); $('#vernumeros').setAttribute('aria-expanded', v); };
$('#vernumeros').onclick = () => abrirNumeros(!$('.topo').classList.contains('aberto'));
document.addEventListener('pointerdown', e => { if (!e.target.closest('#vernumeros, #numeros')) abrirNumeros(false); });
document.querySelectorAll('#modoArv button').forEach(b => b.onclick = () => { if (completa !== (b.dataset.completa === '1')) $('#completa').click(); });
$('#completa').onclick = () => { completa = !completa; raiz = null; fechar(); desenhar(); inicio(); destacarNaArvore('rafael');
  if (completa && stage.clientWidth <= 700) deslizar(meuX(), 0, .3, .72); /* no celular, afasta para dar para ver que abriu */ };

/* ---------- cartão da pessoa ---------- */
const chip = id => `<button data-p="${id}">${P[id].n}</button>`;
const fontes = { documento: 'Confirmado em documento', arvore: 'Árvore pública, a conferir', familia: 'Informado pela família', indice: 'Índice de registro civil do FamilySearch, a conferir na imagem' };
const avatar = id => `<span class="av" style="--c:${traco(id)}">${iniciais(P[id].n)}${id in FOTOS ? `<img src="fotos/${FOTOS[id]}" alt="">` : ''}</span>`;
/* os trechos citados na história, na ordem em que aparecem: o número do ponto é o número do recorte */
const citados = id => [...new Set((RELATOS[id] || []).flatMap(x => x[1]))];
const historia = id => {
  const h = HISTORIAS[id], r = RELATOS[id], ordem = citados(id);
  if (!h && !r) return '';
  const pontos = (r || []).map(([t, refs]) => `<p class="relato">${t}${refs.map(c => `<button class="ref" data-ref="${ordem.indexOf(c) + 1}" aria-label="Ver a fonte ${ordem.indexOf(c) + 1}">${ordem.indexOf(c) + 1}</button>`).join('')}</p>`).join('');
  const publico = !h ? '' : `${h.t.map(x => `<p class="relato">${x}</p>`).join('')}${h.d ? `<p class="aviso">${h.d}</p>` : ''}
    <p class="refs">Fontes públicas: ${h.f.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener"><u>${t}</u></a>`).join(' · ')}</p>`;
  return `<h3>História</h3>${pontos}${publico}`;
};
/* cada afirmação com o recorte do documento onde ela está escrita */
const provas = id => {
  const ordem = citados(id), num = x => ordem.indexOf(`${x.d.f}#${x.k}`) + 1;
  const itens = D.flatMap((d, i) => (MARCAS[d.f] || []).map((m, k) => ({ d, i, m, k }))).filter(x => x.m.q.includes(id) || num(x))
    .sort((a, b) => (num(a) || 999) - (num(b) || 999));
  return !itens.length ? '' : `<h3>Nas fontes<small>${itens.length}</small></h3><div class="provas">${itens.map(({ d, i, m, k }) => {
    const n = num({ d, k });
    const [x, y, w, h] = m.b, [W, H] = TAMANHOS[d.f];
    /* linhas compridas ganham contexto acima e abaixo, para o recorte não virar um risco */
    const cw = Math.min(100, w + 3), cx = Math.max(0, Math.min(100 - cw, x - 1.5));
    const ch = Math.min(100, Math.max(h + 3, cw * W / (3.2 * H))), cy = Math.max(0, Math.min(100 - ch, y + h / 2 - ch / 2));
    return `<button class="prova" data-doc="${i}" data-m="${k}"${n ? ` data-n="${n}"` : ''}><span class="recorte" style="aspect-ratio:${cw * W}/${ch * H}"><img src="docs/${d.f}" alt="" style="width:${1e4 / cw}%;left:${-cx / cw * 100}%;top:${-cy / ch * 100}%"><i style="left:${(x - cx) / cw * 100}%;top:${(y - cy) / ch * 100}%;width:${w / cw * 100}%;height:${h / ch * 100}%"></i></span><b>${n ? `<em>${n}</em>` : ''}${m.t}</b><small>${d.t}</small></button>`;
  }).join('')}</div>`;
};
function abrir(id) {
  const p = P[id], f = filhos(id), docs = D.filter(d => d.q.includes(id) && !OCULTOS[d.f]);
  const irm = Object.keys(P).filter(k => k !== id && ((p.p && P[k].p === p.p) || (p.m && P[k].m === p.m)));
  const onde = (data, l) => [data, l && `${pais(l)} ${lugar(l)}`].filter(Boolean).join(', ');
  const rel = id === 'rafael' || id === 'paula' ? '' : parentesco(id);
  const quem = '';
  const grupo = (t, ids) => ids.length ? `<h3>${t}</h3><div class="chips">${ids.map(chip).join('')}</div>` : '';
  $('#panel').innerHTML = `<button class="x" aria-label="Fechar">×</button>
    <div class="head">${avatar(id)}<div>${quem ? `<div class="sub">${quem}</div>` : ''}<h2>${p.n}</h2><div class="sub">${[rel && rel + ' de Rafael e Paula', anos(p)].filter(Boolean).join(' · ')}</div></div></div>
    <div class="acoes"><button class="act" data-centro="${id}">Ver árvore a partir daqui</button><button class="act claro" data-nomapa="${id}">Ver no mapa</button></div>
    <dl>${p.aniv ? `<dt>Aniversário</dt><dd>${p.aniv}</dd>` : ''}${p.b || p.bp ? `<dt>Nascimento</dt><dd>${onde(p.b, p.bp)}</dd>` : ''}${p.d || p.dp ? `<dt>Morte</dt><dd>${onde(p.d, p.dp)}</dd>` : ''}
    <dt>Fonte</dt><dd>${fontes[p.src]}${p.fs ? ` · <a href="https://ancestors.familysearch.org/pt/${p.fs}" target="_blank" rel="noopener"><u>FamilySearch</u></a>` : ''}</dd></dl>
    ${p.nota && !RELATOS[id] ? `<p class="nota">${p.nota}</p>` : ''}${p.aviso ? `<p class="aviso">${p.aviso}</p>` : ''}
    ${historia(id)}
    ${provas(id)}
    ${grupo('Irmãos', irm)}
    ${p.irm ? `<h3>${irm.length ? 'Outros irmãos' : 'Irmãos'}</h3><ul>${p.irm.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
    ${p.extras ? `<h3>Textos e arquivos</h3><ul>${p.extras.map(([f, t]) => `<li><a href="docs/${f}" target="_blank"><u>${t}</u></a></li>`).join('')}</ul>` : ''}
    ${docs.length ? `<h3>Documentos<small>${docs.length}</small></h3><div class="thumbs grandes">${docs.map(d => `<img src="docs/${d.f}" alt="${d.t}" title="${d.t}" data-doc="${D.indexOf(d)}" tabindex="0">`).join('')}</div>` : ''}`;
  $('#panel').classList.add('on'); $('#panel').scrollTop = 0;
  destacarNaArvore(id);
}
$('#panel').addEventListener('click', e => {
  const b = e.target.closest('.ref');
  const alvo = b && $('#panel').querySelector(`.prova[data-n="${b.dataset.ref}"]`);
  if (!alvo) return;
  alvo.scrollIntoView({ behavior: 'smooth', block: 'center' });
  alvo.classList.remove('acesa'); void alvo.offsetWidth; alvo.classList.add('acesa');
});
const fechar = () => { $('#panel').classList.remove('on'); document.querySelectorAll('#tree .sel').forEach(w => w.classList.remove('sel')); };

/* ---------- andar pela árvore: pai, mãe, cônjuge e filhos sempre à mão ---------- */
let atual = 'rafael';
const veio = {}; /* de qual filho se subiu, para ↓ voltar por onde veio */
const linha = new Set();
(function subir(id) { if (!id || linha.has(id)) return; linha.add(id); subir(P[id].p); subir(P[id].m); })('rafael');
const primeiro = id => P[id].n.split(' ').find(x => !/^(Capitão|Capitão-mor|Sargento|Sargento-Mor|Sargento-Mór|Comendador|Brigadeiro|Coronel|Alferes|Padre|Dona|Tenente|Tenente-General|de|da)$/i.test(x)) || P[id].n;
function parentes(id) {
  const p = P[id], f = filhos(id);
  const conj = f.map(k => P[k].p === id ? P[k].m : P[k].p).find(Boolean);
  const irm = Object.keys(P).filter(k => k !== id && ((p.p && P[k].p === p.p) || (p.m && P[k].m === p.m)));
  const filho = f.includes(veio[id]) ? veio[id] : f.find(k => k === 'rafael') || f.find(k => linha.has(k)) || f[0];
  return { pai: p.p, mae: p.m, conj, filho, irm };
}
function destacarNaArvore(id) {
  atual = id;
  document.querySelectorAll('#tree .w').forEach(w => w.classList.toggle('sel', w.dataset.id === id && !w.classList.contains('ja')));
}
function ir(id) {
  if (!id || !P[id]) return;
  if ([P[atual].p, P[atual].m].includes(id)) veio[id] = atual;
  const aberta = $('#panel').classList.contains('on');
  /* quem não está desenhado na árvore aparece pela ficha */
  if (aberta || !posicoes[id]) abrir(id);
  destacarNaArvore(id);
  voar(id);
  cartaoDe(id)?.classList.add('sel');
}
/* setas do teclado: ↑ pai (⇧↑ mãe), ↓ filhos, ← → cônjuge ou irmãos */
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  if (!['', '#arvore'].includes(location.hash) || document.querySelector('dialog[open]') || e.target.matches?.('input,textarea,select')) return;
  e.preventDefault();
  const r = parentes(atual);
  if (e.key === 'ArrowUp') ir(e.shiftKey ? r.mae : r.pai || r.mae);
  else if (e.key === 'ArrowDown') ir(r.filho);
  else if (r.conj) ir(r.conj);
  else if (r.irm.length) { const fila = [atual, ...r.irm].sort(); ir(fila[(fila.indexOf(atual) + (e.key === 'ArrowRight' ? 1 : fila.length - 1)) % fila.length]); }
});
destacarNaArvore('rafael');
