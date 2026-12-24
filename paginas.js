/* documentos, análise, mapa, linha do tempo, busca e rotas */

/* ---------- documentos ---------- */
const TIPOS = { foto: 'Fotos', registro: 'Certidões e registros', tumulo: 'Túmulos', jornal: 'Livros e jornais', imagem: 'Outras imagens' };
const infoDoc = d => {
  const x = INFO[d.f] || [];
  const tipo = x[0] || (/^(certidao|casamento|obito)/.test(d.f) ? 'registro' : /^(ficha|arvore)/.test(d.f) ? 'ficha' : /Túmulo/.test(d.t) ? 'tumulo' : 'imagem');
  const g = Math.min(...d.q.map(q => geracao[q] ?? 99));
  return { d, i: D.indexOf(d), marcas: MARCAS[d.f] || [], oculto: OCULTOS[d.f], tipo, titulo: x[1] || d.t, a: x[2] || +ano(d.a) || 0, resumo: x[3] || d.x, g };
};
const DOCS = D.map(infoDoc);
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const filtro = { aba: 'acervo', texto: '', tipo: '', pessoa: '', ordem: 'geracao', vista: 'grade', ocultos: false };
const geracaoNome = g => g >= 99 ? 'Sem ligação direta' : ['Vocês', 'Pais', 'Avós', 'Bisavós', 'Trisavós', 'Tetravós'][g] || `${g}ª geração`;

function montarDocs() {
  const pessoas = [...new Set(DOCS.flatMap(x => x.d.q))].filter(noLado).sort((a, b) => P[a].n.localeCompare(P[b].n));
  $('#documentos').innerHTML = `<h1>Documentos</h1><p class="lead">O acervo da nossa família e o que dá para ler nele.</p>
    <div class="abas"><button data-aba="acervo">Acervo</button><button data-aba="analise">Análise</button></div>
    <div id="acervo"><div class="barra">
      <label class="procura"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="M13 13l4 4"/></svg><input type="search" id="dq" placeholder="Buscar por título, texto ou nome" value="${filtro.texto}"></label>
      <select id="dp" aria-label="Pessoa"><option value="">Todas as pessoas</option>${pessoas.map(p => `<option value="${p}">${P[p].n}</option>`).join('')}</select>
      <select id="do" aria-label="Ordem"><option value="geracao">Geração mais próxima</option><option value="antiga">Geração mais antiga</option><option value="data">Ano do documento</option><option value="pessoa">Nome da pessoa</option><option value="titulo">Título</option></select>
      <select id="dv" aria-label="Vista"><option value="grade">Grade</option><option value="lista">Lista</option></select></div>
      <div class="filtros" id="dt"></div><div id="dres"></div></div>
    <div id="analise"></div>`;
  $('#dp').value = pessoas.includes(filtro.pessoa) ? filtro.pessoa : (filtro.pessoa = '');
  $('#do').value = filtro.ordem; $('#dv').value = filtro.vista;
  $('#dq').oninput = e => { filtro.texto = e.target.value; listarDocs(); };
  for (const [sel, k] of [['#dp', 'pessoa'], ['#do', 'ordem'], ['#dv', 'vista']]) { $(sel).onchange = e => { filtro[k] = e.target.value; listarDocs(); }; menu($(sel)); }
  $('#analise').innerHTML = ANALISE.filter(a => lado === 'todos' || a.lado === lado || a.lado === 'ambos').map(a => `<article class="achado">
    <div class="k"><span class="selo">${a.certeza}</span></div>
    <h2>${a.titulo}</h2><p>${a.texto}</p>
    ${a.trechos.map(([t, f]) => `<blockquote>“${t}”<cite>${f}</cite></blockquote>`).join('')}
    ${a.docs.length ? `<div class="thumbs">${a.docs.map(f => { const i = D.findIndex(d => d.f === f); return i < 0 || OCULTOS[f] ? '' : `<img src="docs/${f}" alt="${DOCS[i].titulo}" data-doc="${i}" tabindex="0">`; }).join('')}</div>` : ''}
    <div class="chips">${a.q.filter(q => P[q]).map(chip).join('')}</div>${a.falta ? `<p class="sub">Próximo passo: ${a.falta}</p>` : ''}</article>`).join('');
  trocarAba(); listarDocs();
}
function trocarAba() {
  $('#acervo').hidden = filtro.aba !== 'acervo'; $('#analise').hidden = filtro.aba !== 'analise';
  document.querySelectorAll('[data-aba]').forEach(b => b.classList.toggle('on', b.dataset.aba === filtro.aba));
}
function listarDocs() {
  const q = norm(filtro.texto);
  const base = DOCS.filter(x => (lado === 'todos' || x.d.q.some(i => LADO[lado].has(i)))
    && (!filtro.pessoa || x.d.q.includes(filtro.pessoa))
    && !!x.oculto === filtro.ocultos
    && (!q || norm([x.titulo, x.resumo, ...x.d.q.map(i => P[i].n)].join(' ')).includes(q)));
  $('#dt').innerHTML = [['', 'Tudo'], ...Object.entries(TIPOS)].map(([k, n]) => {
    const c = base.filter(x => !k || x.tipo === k).length;
    return c ? `<button data-tipo="${k}" class="${filtro.tipo === k ? 'on' : ''}">${n}<small>${c}</small></button>` : '';
  }).join('') + (DOCS.some(x => x.oculto) ? `<button class="escondidos" data-ocultos>${filtro.ocultos ? '← Voltar ao acervo' : `Ver ocultos<small>${DOCS.filter(x => x.oculto).length}</small>`}</button>` : '');
  const lista = base.filter(x => !filtro.tipo || x.tipo === filtro.tipo);
  const nome = x => P[x.d.q[0]].n, por = {
    geracao: (a, b) => a.g - b.g || nome(a).localeCompare(nome(b)), antiga: (a, b) => b.g - a.g || nome(a).localeCompare(nome(b)),
    data: (a, b) => (a.a || 9999) - (b.a || 9999), pessoa: (a, b) => nome(a).localeCompare(nome(b)), titulo: (a, b) => a.titulo.localeCompare(b.titulo)
  };
  lista.sort((a, b) => por[filtro.ordem](a, b) || b.marcas.length - a.marcas.length);
  const cab = x => filtro.ordem === 'geracao' || filtro.ordem === 'antiga' ? geracaoNome(x.g)
    : filtro.ordem === 'data' ? (x.a ? `Século ${['XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'][Math.floor((x.a - 1) / 100) - 15] || ''}` : 'Sem data')
    : filtro.ordem === 'pessoa' ? nome(x) : '';
  const grupos = new Map();
  lista.forEach(x => { const c = cab(x); (grupos.get(c) || grupos.set(c, []).get(c)).push(x); });
  $('#dres').innerHTML = `<p class="conta">${lista.length} ${lista.length === 1 ? 'item' : 'itens'}</p>` + [...grupos].map(([c, xs]) =>
    `${c ? `<h2 class="grupo">${c}</h2>` : ''}<div class="docs ${filtro.vista === 'lista' ? 'lista' : ''}">${xs.map(cartaoDoc).join('')}</div>`).join('');
}
const cartaoDoc = x => `<button class="doc" data-doc="${x.i}">
  <span class="img"><img src="docs/${x.d.f}" alt="" loading="lazy"></span>
  <b>${x.titulo}</b><small>${[x.a || '', ...x.d.q.filter(noLado).slice(0, 1).map(i => P[i].n)].filter(Boolean).join(' · ')}</small>${x.oculto ? `<em>${x.oculto}</em>` : ''}</button>`;
/* lista suspensa no estilo do site; o <select> continua guardando o valor */
const fecharMenus = menos => document.querySelectorAll('.menu.aberto').forEach(m => { if (m !== menos) { m.classList.remove('aberto'); m.firstElementChild.setAttribute('aria-expanded', false); } });
function menu(sel) {
  const caixa = document.createElement('div');
  caixa.className = 'menu';
  caixa.innerHTML = `<button type="button" aria-haspopup="listbox" aria-expanded="false" aria-label="${sel.getAttribute('aria-label')}"><span></span></button>
    <div class="opcoes"><strong>${sel.getAttribute('aria-label')}</strong><div role="listbox">${[...sel.options].map(o => `<button type="button" role="option" data-v="${o.value}">${o.textContent}</button>`).join('')}</div></div>`;
  const botao = caixa.firstElementChild;
  const pintar = () => {
    botao.firstElementChild.textContent = sel.selectedOptions[0]?.textContent || '';
    caixa.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-selected', b.dataset.v === sel.value));
  };
  caixa.addEventListener('click', e => {
    const o = e.target.closest('[data-v]');
    if (o) { sel.value = o.dataset.v; sel.onchange({ target: sel }); pintar(); fecharMenus(); botao.focus(); return; }
    /* o botão abre e fecha; tocar no fundo da folha fecha */
    const abre = e.target.closest('.menu > button') && !caixa.classList.contains('aberto');
    fecharMenus(); if (abre) { caixa.classList.add('aberto'); botao.setAttribute('aria-expanded', true); caixa.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' }); }
  });
  sel.hidden = true; sel.after(caixa); pintar();
}
document.addEventListener('click', e => { if (!e.target.closest('.menu')) fecharMenus(); });

/* ---------- visualizador: passa de um documento a outro dentro do grupo de onde foi aberto ---------- */
let fila = [], posicao = 0;
function abrirDoc(el) {
  const grupo = el.closest('#dres, .thumbs, .provas, .figs');
  /* na fila, número é documento; o que não é documento entra como a própria imagem */
  const item = x => x.dataset.doc === undefined ? x : +x.dataset.doc;
  fila = [...new Set([...(grupo || el.parentElement).querySelectorAll('[data-doc], [data-foto]')].map(item))];
  posicao = Math.max(0, fila.indexOf(item(el)));
  mostrarDoc(el.dataset.m === undefined ? -1 : +el.dataset.m);
}
function passar(n) {
  if (fila.length < 2) return;
  posicao = (posicao + n + fila.length) % fila.length;
  mostrarDoc(-1);
}
function mostrarDoc(marca) {
  const n = fila[posicao], foto = typeof n !== 'number', v = $('#visor'), varios = fila.length > 1;
  const x = foto ? { d: { f: n.getAttribute('src').replace(/^docs\//, ''), q: [] }, titulo: n.alt, resumo: '', marcas: [] } : DOCS[n];
  v.innerHTML = `<button class="x" aria-label="Fechar">×</button>
    <div class="palco">${varios ? '<button class="seta" data-passo="-1" aria-label="Anterior">‹</button>' : ''}
      <div class="folha"><img src="docs/${x.d.f}" alt="${x.titulo}">${x.marcas.map((m, k) => `<button class="grifo" data-marca="${k}" style="left:${m.b[0]}%;top:${m.b[1]}%;width:${m.b[2]}%;height:${m.b[3]}%" aria-label="${m.t}"><i>${k + 1}</i></button>`).join('')}</div>
      ${varios ? '<button class="seta" data-passo="1" aria-label="Próximo">›</button>' : ''}</div>
    <aside>${varios ? `<span class="conta">${posicao + 1} de ${fila.length}</span>` : ''}<h2>${x.titulo}</h2><p>${x.resumo}</p>
      ${x.marcas.length ? `<h3>O que este documento mostra</h3><ol>${x.marcas.map((m, k) => `<li><button data-marca="${k}"><i>${k + 1}</i><span><b>${m.t}</b><q>${m.c}</q></span></button></li>`).join('')}</ol>` : ''}
      <div class="chips">${x.d.q.filter(i => P[i]).map(chip).join('')}</div></aside>`;
  if (!v.open) v.showModal();
  const img = v.querySelector('.folha img');
  /* abre o documento inteiro, só apontando o trecho; o zoom vem no clique */
  const pronto = () => { ajustar(); if (marca >= 0) v.querySelectorAll(`[data-marca="${marca}"]`).forEach(b => b.classList.add('escolhido')); };
  img.complete ? pronto() : img.onload = pronto;
}
/* a folha ocupa o maior tamanho que couber no palco, mesmo quando o arquivo é pequeno */
function ajustar() {
  const f = $('#visor .folha'), img = f?.querySelector('img'), p = f?.parentElement;
  if (!img?.naturalWidth) return;
  const k = Math.min((p.clientWidth - 112) / img.naturalWidth, (p.clientHeight - 40) / img.naturalHeight, img.src.includes('/web/') ? 2.5 : 4);
  f.style.width = img.naturalWidth * k + 'px'; f.style.height = img.naturalHeight * k + 'px';
}
addEventListener('resize', () => { if ($('#visor').open) ajustar(); });
/* aproxima um trecho grifado; clicar de novo volta ao documento inteiro */
function focar(k) {
  const v = $('#visor'), f = v.querySelector('.folha'), m = DOCS[fila[posicao]].marcas[k];
  if (!m) return;
  const igual = f.dataset.foco === String(k);
  v.querySelectorAll('[data-marca]').forEach(b => { b.classList.remove('escolhido'); b.classList.toggle('on', !igual && +b.dataset.marca === k); });
  f.dataset.foco = igual ? '' : k;
  if (igual) { f.style.transform = ''; return; }
  const [x, y, w, h] = m.b, W = f.clientWidth, H = f.clientHeight, p = f.parentElement;
  const z = Math.max(1, Math.min((p.clientWidth - 112) / (W * w / 100), (p.clientHeight - 40) / (H * h / 100), 3));
  f.style.transform = `translate(${(50 - x - w / 2) / 100 * W * z}px, ${(50 - y - h / 2) / 100 * H * z}px) scale(${z})`;
}

/* ---------- mapa ---------- */
const coord = (p, k) => { const c = k === 'b' ? p.bg : p.dg, l = k === 'b' ? p.bp : p.dp; return c || (L[l] ? [L[l][1], L[l][2]] : null); };
const eventosMapa = Object.entries(P).flatMap(([id, p]) => ['b', 'd'].map(k => {
  const c = coord(p, k), l = k === 'b' ? p.bp : p.dp;
  return c ? { id, k, c, l: cidade(l), ano: +ano(k === 'b' ? p.b : p.d) || (+ano(p.b) + (k === 'd' ? 60 : 0)) || 0 } : null;
}).filter(Boolean));
const xy = c => [c[1] * 10, -c[0] * 10];
const globo = $('#globo'), terra = $('#terra'), pontos = $('#pontos');
const mv = { x: 0, y: 0, k: 1 };
let lugarSel = null; /* lugar aberto na lista: a bolinha dele fica destacada */
let anoMapa = 2026, foco = null, grupos = [], mapaPronto = false, relogio = null;
$('#paises').setAttribute('d', MUNDO); $('#estados').setAttribute('d', ESTADOS);
const visiveis = () => eventosMapa.filter(e => noLado(e.id) && (!foco || foco.has(e.id)) && (anoMapa >= 2026 || (e.ano && e.ano <= anoMapa)));

/* as linhas do lugar escolhido se desenham a partir dele, uma logo depois da outra */
let tracado = { chave: '', inicio: 0, arcos: [] }, quadroRotas = 0;
function tracar() {
  cancelAnimationFrame(quadroRotas);
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches, t = performance.now() - tracado.inicio;
  let falta = false;
  tracado.arcos.forEach(({ caminho, p0: [x0, y0], c: [cx, cy], p1: [x1, y1] }, i) => {
    const bruto = parado ? 1 : Math.max(0, Math.min(1, (t - Math.min(i * 40, 400)) / 1100));
    const p = 1 - (1 - bruto) ** 3, q = 1 - p;
    if (bruto < 1) falta = true;
    caminho.setAttribute('d', p ? `M${x0} ${y0}Q${x0 + (cx - x0) * p} ${y0 + (cy - y0) * p} ${q * q * x0 + 2 * q * p * cx + p * p * x1} ${q * q * y0 + 2 * q * p * cy + p * p * y1}` : '');
  });
  if (falta) quadroRotas = requestAnimationFrame(tracar);
}
function rotas() {
  const g = $('#rotas'); g.textContent = ''; tracado.arcos = [];
  /* só as linhas que saem ou chegam na bolinha escolhida */
  const sel = lugarSel && grupos.find(g => g.ev.some(e => e.l === lugarSel));
  if (!sel || !$('#linhas').checked) { tracado.chave = ''; return; }
  const chave = `${lugarSel}|${anoMapa}`;
  if (chave !== tracado.chave) { tracado.chave = chave; tracado.inicio = performance.now(); }
  const vis = visiveis(), feitas = new Set(), daqui = new Set(sel.ev.map(e => String(e.c)));
  const arco = (a, b, id, cls) => {
    const [x1, y1] = xy(a), [x2, y2] = xy(b), d = Math.hypot(x2 - x1, y2 - y1);
    if (d < 1 || !(daqui.has(String(a)) || daqui.has(String(b)))) return;
    const chave = [x1, y1, x2, y2].map(Math.round).join();
    if (feitas.has(chave)) return;
    feitas.add(chave);
    const c = [(x1 + x2) / 2 - (y2 - y1) * .18, (y1 + y2) / 2 + (x2 - x1) * .18];
    const sai = daqui.has(String(a)); /* o traço começa sempre na bolinha escolhida */
    tracado.arcos.push({ caminho: el('path', { stroke: traco(id), class: cls }, g), p0: sai ? [x1, y1] : [x2, y2], c, p1: sai ? [x2, y2] : [x1, y1] });
  };
  const nasc = new Map(vis.filter(e => e.k === 'b').map(e => [e.id, e]));
  vis.filter(e => e.k === 'd' && nasc.has(e.id)).forEach(e => arco(nasc.get(e.id).c, e.c, e.id, ''));
  nasc.forEach((e, id) => [P[id].p, P[id].m].forEach(x => x && nasc.has(x) && arco(nasc.get(x).c, e.c, x, 'f')));
  tracar();
}
function marcadores() {
  pontos.textContent = ''; grupos = [];
  for (const e of visiveis()) {
    const [x, y] = xy(e.c), sx = x * mv.k + mv.x, sy = y * mv.k + mv.y;
    let g = grupos.find(g => Math.hypot(g.sx - sx, g.sy - sy) < 30);
    if (!g) grupos.push(g = { sx, sy, ev: [], nomes: {} });
    g.ev.push(e); if (e.l) g.nomes[e.l] = (g.nomes[e.l] || 0) + 1;
  }
  const W = globo.clientWidth, H = globo.clientHeight, ocupados = [];
  const escolhido = g => !!lugarSel && g.ev.some(e => e.l === lugarSel);
  let acima = null;
  grupos.sort((a, b) => escolhido(b) - escolhido(a) || b.ev.length - a.ev.length).forEach((g, i) => {
    g.ids = [...new Set(g.ev.map(e => e.id))];
    g.nome = Object.entries(g.nomes).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Sem nome';
    if (g.sx < -40 || g.sy < -40 || g.sx > W + 40 || g.sy > H + 40) return;
    const r = Math.min(22, 8 + Math.sqrt(g.ids.length) * 2.6), m = el('g', { transform: `translate(${g.sx} ${g.sy})`, 'data-ponto': i, tabindex: 0 }, pontos);
    g.el = m; g.wx = (g.sx - mv.x) / mv.k; g.wy = (g.sy - mv.y) / mv.k;
    const cores = g.ids.map(traco), cor = cores.sort((a, b) => cores.filter(c => c === b).length - cores.filter(c => c === a).length)[0];
    if (escolhido(g) && !acima) { acima = m; m.classList.add('sel'); el('circle', { class: 'halo', r: r + 8 }, m); g.nome = lugarSel; }
    el('circle', { class: 'bola', r: r + (m === acima ? 2 : 0), fill: cor }, m);
    el('text', { class: 'n', y: 4 }, m).textContent = g.ids.length;
    const larg = g.nome.length * 7;
    if (!ocupados.some(([x, y, w]) => Math.abs(y - g.sy) < 14 && g.sx + r + 4 < x + w && g.sx + r + 4 + larg > x)) {
      ocupados.push([g.sx + r + 4, g.sy, larg]);
      el('text', { class: 'r', x: r + (m === acima ? 11 : 4), y: 4 }, m).textContent = g.nome;
    }
  });
  if (acima) pontos.append(acima); /* por cima das outras */
  rotas();
}
function pintarMapa(recalcular = true) {
  terra.setAttribute('transform', `translate(${mv.x} ${mv.y}) scale(${mv.k})`);
  if (recalcular) marcadores();
}
let quadro = 0;
const agendar = () => { if (!quadro) quadro = requestAnimationFrame(() => { quadro = 0; pintarMapa(); }); };
let vooMapa = 0;
/* curva de van Wijk e Nuij: afasta e aproxima na medida da distância, num movimento só */
function trajeto([x0, y0, w0], [x1, y1, w1]) {
  const r = Math.SQRT2, dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
  if (d < 1) return { S: Math.abs(Math.log(w1 / w0)) / r, em: s => [x0 + dx * s, y0 + dy * s, w0 * (w1 / w0) ** s] };
  const b = (w, sinal) => (w1 * w1 - w0 * w0 + sinal * r ** 4 * d * d) / (2 * w * r * r * d);
  const r0 = Math.asinh(-b(w0, 1)), S = (Math.asinh(-b(w1, -1)) - r0) / r;
  return { S, em: s => {
    const v = r * s * S + r0, u = w0 / (r * r * d) * (Math.cosh(r0) * Math.tanh(v) - Math.sinh(r0));
    return [x0 + dx * u, y0 + dy * u, w0 * Math.cosh(r0) / Math.cosh(v)];
  } };
}
/* fim do voo (ou interrupção): voltam as linhas e os nomes */
const pousar = () => { pontos.classList.remove('voando'); };
const pararMapa = () => { cancelAnimationFrame(vooMapa); pousar(); };
/* voa até a vista (x, y, k), sem saltar mesmo que o desenho demore */
function voarMapa(x, y, k) {
  pararMapa();
  const W = globo.clientWidth, H = globo.clientHeight, cx = W / 2, cy = H / 2;
  const { S, em } = trajeto([(cx - mv.x) / mv.k, (cy - mv.y) / mv.k, W / mv.k], [(cx - x) / k, (cy - y) / k, W / k]);
  const tempo = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.min(2200, Math.max(1200, S * 800));
  /* as bolinhas da vista de chegada são montadas antes de sair: no caminho elas só se afastam, e nada é refeito no fim */
  cancelAnimationFrame(quadro); quadro = 0;
  const de = { ...mv };
  Object.assign(mv, { x, y, k }); marcadores(); Object.assign(mv, de);
  const levar = () => { for (const g of grupos) g.el?.setAttribute('transform', `translate(${g.wx * mv.k + mv.x} ${g.wy * mv.k + mv.y})`); };
  levar();
  pontos.classList.add('voando');
  let t = 0, antes;
  const passo_ = agora => {
    t = tempo ? Math.min(1, t + Math.min(34, agora - (antes ?? agora)) / tempo) : 1;
    antes = agora;
    const [px, py, lw] = em(t * t * t * (t * (t * 6 - 15) + 10));
    mv.k = W / lw; mv.x = cx - px * mv.k; mv.y = cy - py * mv.k;
    pintarMapa(false); levar();
    if (t < 1) vooMapa = requestAnimationFrame(passo_); else pousar();
  };
  vooMapa = requestAnimationFrame(passo_);
}
/* um clique basta: aproxima de uma vez o quanto der sem perder ninguém do grupo */
function irAoGrupo(g) {
  const W = globo.clientWidth, H = globo.clientHeight, esq = W > 860 ? 300 : 0;
  const px = g.ev.map(e => xy(e.c)[0]), py = g.ev.map(e => xy(e.c)[1]);
  const [o, l, n, s] = [Math.min(...px), Math.max(...px), Math.min(...py), Math.max(...py)];
  /* grupo espalhado (um país, por exemplo) preenche a tela; lugar único chega perto de uma vez */
  const cabe = Math.min((W - esq - 100) / (l - o || .01), H * (W > 860 ? .66 : .4) / (s - n || .01));
  const k = Math.max(mv.k, Math.min(40, l - o + (s - n) > 3 ? cabe : Math.max(mv.k * 6, 8)));
  voarMapa(esq + (W - esq) / 2 - (o + l) / 2 * k, H * (W > 860 ? .48 : .3) - (n + s) / 2 * k, k);
}
function zoomMapa(f, x = globo.clientWidth / 2, y = globo.clientHeight / 2) {
  pararMapa();
  const k = Math.max(.25, Math.min(400, mv.k * f));
  mv.x = x - (x - mv.x) * k / mv.k; mv.y = y - (y - mv.y) * k / mv.k; mv.k = k; agendar();
}
/* caixa: [norte, sul, oeste, leste] */
function verCaixa([n, s, o, l], direto) {
  const W = globo.clientWidth, H = globo.clientHeight, esq = W > 860 ? 300 : 0;
  const topo = 120, base = W > 860 ? 130 : H * .24 + 130; /* no estreito a lista fica embaixo */
  const k = Math.min((W - esq - 80) / ((l - o) * 10), (H - topo - base) / ((n - s) * 10));
  const x = esq + (W - esq) / 2 - (o + l) * 5 * k, y = topo + (H - topo - base) / 2 + (n + s) * 5 * k;
  if (direto) { mv.k = k; mv.x = x; mv.y = y; agendar(); } else voarMapa(x, y, k);
}
const caixaDe = ev => {
  const la = ev.map(e => e.c[0]), lo = ev.map(e => e.c[1]);
  return [Math.max(...la) + 2, Math.min(...la) - 2, Math.min(...lo) - 3, Math.max(...lo) + 3];
};
const VISTAS = { 'Tudo': null, 'Mundo': [75, -55, -130, 60], 'Brasil': [6, -34, -74, -34], 'Sudeste': [-19, -25, -50, -40], 'Europa': [56, 35, -30, 22] };
$('#vistas').innerHTML = Object.keys(VISTAS).map(v => `<button data-vista="${v}">${v}</button>`).join('');

function listaLugares() {
  if (lugarSel) { lugarSel = null; agendar(); }
  const por = {};
  visiveis().forEach(e => e.l && (por[e.l] ||= { ids: new Set(), ev: [] }, por[e.l].ids.add(e.id), por[e.l].ev.push(e)));
  const top = Object.entries(por).sort((a, b) => b[1].ids.size - a[1].ids.size);
  const tot = {};
  visiveis().filter(e => e.k === 'b').forEach(e => { const c = pais(P[e.id].bp) || '·'; tot[c] = (tot[c] || 0) + 1; });
  $('#lista').innerHTML = `<h2>${foco ? 'Uma linha' : 'Lugares'}</h2><p>Toque num lugar para ver os deslocamentos.</p><p>${top.length} lugares · ${Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join('  ')}</p>
    ${foco ? '<button class="act claro" data-semfoco="1">Mostrar todos</button>' : ''}
    ${top.map(([nome, v]) => `<button class="lin" data-lugar="${nome}"><span><b>${nome}</b><small>${v.ids.size} ${v.ids.size === 1 ? 'pessoa' : 'pessoas'}</small></span></button>`).join('')}`;
}
function historiaDoLugar(titulo, ev) {
  lugarSel = titulo; agendar();
  const itens = [...ev].sort((a, b) => (a.ano || 9999) - (b.ano || 9999));
  $('#lista').innerHTML = `<button class="act claro" data-voltar="1">← Lugares</button><h2 style="margin-top:12px">${titulo}</h2><p>Em ordem de data. Toque em alguém para ver a história e as ligações.</p>
    ${itens.map(e => { const p = P[e.id], fs_ = filhos(e.id);
      return `<button class="lin" data-p="${e.id}">${avatar(e.id)}<span><b>${p.n}</b><small>${e.k === 'b' ? 'Nasceu' : 'Morreu'}${ano(e.k === 'b' ? p.b : p.d) ? ' em ' + ano(e.k === 'b' ? p.b : p.d) : ''}${e.l && e.l !== titulo ? ', ' + e.l : ''}</small>${fs_[0] ? `<small>${p.g === 'F' ? 'Mãe' : 'Pai'} de ${P[fs_[0]].n}</small>` : ''}</span></button>`; }).join('')}`;
}
function redesenharMapa() { rotas(); pintarMapa(); listaLugares(); $('#anoTxt').textContent = anoMapa >= 2026 ? 'Hoje' : anoMapa; $('#ano').style.setProperty('--p', (anoMapa - 1500) / 526 * 100 + '%'); }
function abrirMapa() {
  redesenharMapa();
  if (!mapaPronto) { mapaPronto = true; verCaixa(caixaDe(visiveis()), true); }
}
/* o tremor da mão num clique não é arrasto: redesenhar aqui trocaria a bolinha debaixo do ponteiro e o clique se perderia */
let voava = false;
globo.addEventListener('pointerdown', () => { voava = pontos.classList.contains('voando'); pararMapa(); });
const gm = navegavel(globo, (dx, dy) => { if (gm.andou <= 8) return; mv.x += dx; mv.y += dy; agendar(); }, zoomMapa);
/* voo interrompido sem clique nem arrasto: refaz depois que o clique já passou */
addEventListener('pointerup', () => { if (voava) setTimeout(agendar); voava = false; });
globo.addEventListener('click', e => {
  const m = e.target.closest('[data-ponto]');
  if (gm.andou > 8) return;
  if (!m) { if (lugarSel) listaLugares(); return fechar(); }
  const g = grupos[+m.dataset.ponto];
  historiaDoLugar(g.nome, g.ev);
  irAoGrupo(g);
});
$('#ano').oninput = e => { anoMapa = +e.target.value; redesenharMapa(); };
$('#linhas').onchange = rotas;
$('#tocar').onclick = () => {
  if (relogio) { clearInterval(relogio); relogio = null; $('#tocar').classList.remove('on'); $('#tocar').setAttribute('aria-label', 'Tocar a linha do tempo'); return; }
  if (anoMapa >= 2026) anoMapa = 1500;
  $('#tocar').classList.add('on'); $('#tocar').setAttribute('aria-label', 'Pausar');
  relogio = setInterval(() => {
    anoMapa = Math.min(2026, anoMapa + 5); $('#ano').value = anoMapa; redesenharMapa();
    if (anoMapa >= 2026) $('#tocar').onclick();
  }, 120);
};
function mostrarNoMapa(id) {
  foco = antepassados(id); anoMapa = 2026; $('#ano').value = 2026; fechar();
  const depois = () => { redesenharMapa(); const v = visiveis(); if (v.length) verCaixa(caixaDe(v)); };
  if (location.hash === '#mapa') depois(); else { mapaPronto = true; location.hash = 'mapa'; setTimeout(depois, 60); }
}

/* ---------- linha do tempo ---------- */
/* só nascimentos, agrupados pela época: décadas a partir de 1900, séculos antes disso */
function montarTempo() {
  const h = HISTORIA[FAMILIA];
  if (h) {
    const { item, liga } = pecas();
    let antes = '';
    $('#tempo').innerHTML = `<h1>História</h1><p class="lead">De onde a nossa família veio, ano a ano.</p>` + h.map(i => {
      const titulo = i.a === antes ? '' : `<h2>${antes = i.a}</h2>`;
      if (i.t) return titulo + item(i);
      return `${titulo}<div class="marco"><p>${liga(i.m)}</p></div>`;
    }).join('');
    return;
  }
  const epoca = y => y >= 1900 ? `Anos ${y - y % 10}` : `Século ${['XV', 'XVI', 'XVII', 'XVIII', 'XIX'][Math.ceil(y / 100) - 15] || 'XV'}`;
  const quem = id => id === 'rafael' || id === 'paula' ? '' : parentesco(id);
  const ev = Object.entries(P).filter(([id, p]) => noLado(id) && ano(p.b)).map(([id, p]) => [+ano(p.b), id, p])
    .sort((a, b) => b[0] - a[0]);
  let antes = '';
  $('#tempo').innerHTML = `<h1>Linha do tempo</h1><p class="lead">Quando cada um nasceu, na nossa família.</p>` +
    ev.map(([y, id, p]) => {
      const e = epoca(y), titulo = e === antes ? '' : `<h2>${antes = e}</h2>`;
      return `${titulo}<button class="ev" data-p="${id}"><span class="y">${y}</span><span><b>${p.n}</b><small>${[quem(id), p.b !== String(y) && p.b, p.bp && `${pais(p.bp)} ${lugar(p.bp)}`].filter(Boolean).join(' · ')}</small></span></button>`;
    }).join('');
}

/* ---------- busca, lado, cliques e rotas ---------- */
const listar = () => {
  const q = norm($('#q').value);
  $('#res').innerHTML = Object.entries(P).filter(([, p]) => norm(p.n).includes(q)).slice(0, 9).map(([id, p]) => `<button data-p="${id}">${p.n}<small>${anos(p)}</small></button>`).join('');
};
const buscar = () => { $('#q').value = ''; listar(); if (!$('#busca').open) $('#busca').showModal(); };
$('#abrirBusca').onclick = buscar;
$('#q').oninput = listar;
addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); buscar(); }
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) { fecharMenus(); fechar(); }
  if (e.key === 'Enter' && e.target.matches?.('img[data-doc], img[data-foto]')) abrirDoc(e.target);
  if ($('#visor').open && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); passar(e.key === 'ArrowLeft' ? -1 : 1); }
});
const pagina = () => ['arvore', 'documentos', 'mapa', 'tempo', 'curiosidades'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'arvore';
document.addEventListener('click', e => {
  const t = e.target;
  if (t.classList.contains('x')) { t.parentElement.id === 'panel' ? fechar() : t.parentElement.close(); return; }
  if (t.tagName === 'DIALOG') { t.close(); return; }
  const um = s => t.closest(s);
  if (um('[data-passo]')) return passar(+um('[data-passo]').dataset.passo);
  if (um('[data-marca]')) return focar(+um('[data-marca]').dataset.marca);
  let a;
  if (a = um('[data-lado]')) {
    lado = a.dataset.lado; foco = null; fechar();
    document.querySelectorAll('[data-lado]').forEach(b => b.classList.toggle('on', b === a));
    feito.clear(); rota(true);
  } else if (a = um('[data-aba]')) { filtro.aba = a.dataset.aba; trocarAba(); }
  else if (um('[data-ocultos]')) { filtro.ocultos = !filtro.ocultos; filtro.tipo = ''; listarDocs(); }
  else if (a = um('[data-tipo]')) { filtro.tipo = a.dataset.tipo; listarDocs(); }
  else if (a = um('[data-vista]')) { const v = VISTAS[a.dataset.vista]; verCaixa(v || caixaDe(visiveis())); }
  else if (um('[data-voltar]')) listaLugares();
  else if (um('[data-semfoco]')) { foco = null; redesenharMapa(); }
  else if (a = um('[data-lugar]')) { const ev = visiveis().filter(x => x.l === a.dataset.lugar); historiaDoLugar(a.dataset.lugar, ev); verCaixa(caixaDe(ev)); }
  else if (a = um('[data-nomapa]')) mostrarNoMapa(a.dataset.nomapa);
  else if (a = um('[data-centro]')) {
    const id = a.dataset.centro;
    if (!P[id].p && !P[id].m) { a.textContent = 'Ainda não há antepassados'; return; }
    fechar();
    if (pagina() === 'arvore') subirPara(id); else { feito.add('arvore'); location.hash = 'arvore'; setTimeout(() => subirPara(id), 60); }
  } else if (a = um('[data-p]')) { document.querySelectorAll('dialog[open]').forEach(x => x.close()); const id = a.dataset.p; abrir(id);
    if (pagina() === 'arvore') voar(id); }
  else if (a = um('[data-doc], [data-foto]')) abrirDoc(a);
});

const feito = new Set();
function rota(mesmaPagina) {
  const h = pagina();
  document.querySelectorAll('main').forEach(m => m.classList.toggle('on', m.id === h));
  document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.hash === '#' + h));
  if (!mesmaPagina) { fechar(); scrollTo(0, 0); }
  if (h === 'arvore' && !feito.has(h)) { desenhar(); inicio(); }
  if (h === 'documentos' && !feito.has(h)) montarDocs();
  if (h === 'tempo' && !feito.has(h)) montarTempo();
  if (h === 'curiosidades' && !feito.has(h)) montarCuriosidades();
  if (h === 'mapa') abrirMapa();
  if (stage.clientWidth || h !== 'arvore') feito.add(h);
}
addEventListener('hashchange', () => rota());
addEventListener('resize', () => { if (pagina() === 'arvore') aplicar(); if (pagina() === 'mapa') agendar(); });
rota();
addEventListener('hashchange', () => { if ($('#visor').open) $('#visor').close(); fecharMenus(); });
