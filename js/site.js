/* =====================================================================
   CEPERCON — INTERAÇÕES DO SITE
   ---------------------------------------------------------------------
   Lê o conteúdo de js/config.js e cuida de:
    1. Utilidades
    2. WhatsApp (links e formulário)
    3. Produtos (monta os cartões)
    3b. Simulador de galpão
    4. Obras (monta e controla o carrossel)
    5. Contatos e ano do rodapé
    5b. Google: nota, endereço, horário e mapa
    6. Menu do celular
    7. Animação de entrada e contadores
    8. Texto que acende (Quem somos)
    9. Efeitos do mouse (brilho do vidro, inclinação, botões-ímã)
   10. Legendas da montagem 3D
   11. Efeitos ligados ao scroll

   Normalmente não é preciso mexer aqui: para trocar textos, produtos,
   obras ou contatos, edite js/config.js.
   ===================================================================== */


/* ---------- 1. Utilidades ---------- */
// Também usadas por js/obra-3d.js
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; // usuário pediu menos animação
const fine = matchMedia('(pointer: fine)').matches;                    // tem mouse (não é toque)
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const byId = id => document.getElementById(id);


/* ---------- 1b. Rolagem suave (inércia, estilo Apple) ---------- */
// Usa a biblioteca Lenis. Ajuste "lerp" para mudar a suavidade:
// menor = mais macio e lento (0.06), maior = mais rápido (0.15).
let lenis = null;
if (window.Lenis && !reduce) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
  (function raf(t){ lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  document.documentElement.classList.add('lenis-on');
}
// Links do tipo href="#secao" rolam suavemente até a seção
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const alvo = document.querySelector(a.getAttribute('href'));
  if (!alvo) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(alvo, { duration: 1.6 });
  else alvo.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
});


/* ---------- 2. WhatsApp ---------- */
const waUrl = texto => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
const msgProduto = nome => CONFIG.mensagens.produto.replace('{produto}', nome);

// Formulário de orçamento: monta a mensagem e abre o WhatsApp
byId('orcForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const cidade = f.get('cidade') ? ` (${f.get('cidade')})` : '';
  const texto = `Olá, Cepercon! Meu nome é ${f.get('nome')}${cidade}.\nTenho interesse em: ${f.get('produto')}.\n${f.get('msg') || ''}`.trim();
  window.open(waUrl(texto), '_blank', 'noopener');
});


/* ---------- 3. Produtos ---------- */
// Ícone simples mostrado enquanto a imagem 3D não fica pronta (ou se o 3D falhar)
const ICONES_PRODUTO = {
  pilar:  '<rect x="8" y="3" width="6" height="26"/><rect x="18" y="9" width="6" height="20"/><path d="M4 29h24"/>',
  viga:   '<rect x="3" y="9" width="26" height="6"/><path d="M6 15v14M26 15v14"/><path d="M3 29h26"/>',
  placa:  '<rect x="3" y="5" width="4" height="23"/><rect x="25" y="5" width="4" height="23"/><path d="M7 9h18v5H7zM7 16h18v5H7zM7 23h18v5H7z"/>',
  braco:  '<rect x="5" y="3" width="6" height="26"/><path d="M11 10h15v5l-15 7"/>',
  sapata: '<path d="M4 22h24v6H4z"/><path d="M9 22v-7h14v7"/><path d="M13 15V4h6v11"/>',
  escada: '<path d="M3 28h6v-6h6v-6h6v-6h6V4"/><path d="M3 28h26"/>',
  terca:  '<path d="M3 22L16 8l13 14"/><path d="M8 17h16M11 13.5h10"/>',
  laje:   '<path d="M3 12h26v6H3z"/><circle cx="9" cy="15" r="1.2"/><circle cx="16" cy="15" r="1.2"/><circle cx="23" cy="15" r="1.2"/><path d="M6 18v10M26 18v10"/>',
};

byId('listaProdutos').innerHTML = CONFIG.produtos.map((p, i) => `
  <a class="product glass lq thick tilt wa-link" data-produto="${p.nome}" href="#" target="_blank" rel="noopener" data-r style="--d:${(i % 4) * .06}s">
    <div class="pic" data-model="${p.modelo}" data-alt="${p.alt || p.nome}">
      <div class="ico"><svg viewBox="0 0 32 32" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round">${ICONES_PRODUTO[p.modelo] || ''}</svg></div>
    </div>
    <h3>${p.nome}</h3>
    <p>${p.texto}</p>
    <span class="go">Pedir orçamento <span>›</span></span>
  </a>`).join('');

// Lista "Produto de interesse" do formulário
byId('f-prod').innerHTML = [...CONFIG.produtos.map(p => p.nome), CONFIG.produtoOutro]
  .map(nome => `<option>${nome}</option>`).join('');


/* ---------- 3b. Simulador de galpão ---------- */
// Estimativa simples das peças a partir das medidas. Regras em CONFIG.simulador.
const SIM = CONFIG.simulador;
const sC = byId('simC'), sL = byId('simL'), sH = byId('simH'), sMez = byId('simMez'), sFech = byId('simFech');
const fmt = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
let vao = SIM.vaoPadrao;

sC.value = SIM.inicial.comprimento; sL.value = SIM.inicial.largura; sH.value = SIM.inicial.altura;
sMez.checked = SIM.inicial.mezanino; sFech.checked = SIM.inicial.fechamento;
const vaosEl = byId('simVaos');
vaosEl.innerHTML = SIM.vaos.map(v => `<button type="button" role="radio" class="vao" data-v="${v}">${fmt(v)} m</button>`).join('');

function calcularGalpao(){
  const C = +sC.value, L = +sL.value, H = +sH.value, mez = sMez.checked, fech = sFech.checked;
  const nx = Math.max(1, Math.ceil(C / vao));               // vãos no comprimento
  const ny = Math.max(1, Math.ceil(L / vao));               // vãos na largura
  const pilaresContorno = 2 * (nx + 1) + 2 * (ny - 1);
  const pilaresInternos = mez ? (nx - 1) * (ny - 1) : 0;    // mezanino precisa de pilares no meio
  const pilares = pilaresContorno + pilaresInternos;
  const vigas = 2 * nx + 2 * ny + (mez ? nx * (ny + 1) + ny * (nx + 1) : 0);
  const tercas = (Math.ceil(L / SIM.espacoTercas) + 1) * nx;
  const placas = fech ? Math.ceil(2 * (C + L) / vao) * Math.ceil(H / SIM.alturaPlaca) : 0;
  return { C, L, H, mez, fech, nx, ny, pilares, sapatas: pilares, vigas, tercas, placas, area: C * L };
}

// Planta vista de cima: contorno, pilares e cumeeira
function desenharPlanta(g){
  const W = 400, Hh = 220, pad = 34;
  const esc = Math.min((W - pad * 2) / g.C, (Hh - pad * 2) / g.L);
  const w = g.C * esc, h = g.L * esc, x0 = (W - w) / 2, y0 = (Hh - h) / 2;
  const pts = [];
  for (let i = 0; i <= g.nx; i++) { const x = x0 + w * i / g.nx; pts.push([x, y0], [x, y0 + h]); }
  for (let j = 1; j < g.ny; j++) { const y = y0 + h * j / g.ny; pts.push([x0, y], [x0 + w, y]); }
  if (g.mez) for (let i = 1; i < g.nx; i++) for (let j = 1; j < g.ny; j++) pts.push([x0 + w * i / g.nx, y0 + h * j / g.ny]);
  const p = Math.max(3, Math.min(6, esc * .45));
  byId('simPlanta').innerHTML = `
    <defs><linearGradient id="simGr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5cc8ff" stop-opacity=".22"/><stop offset="1" stop-color="#2e68ff" stop-opacity=".08"/></linearGradient></defs>
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="3" fill="url(#simGr)" stroke="#5cc8ff" stroke-opacity=".7" stroke-width="1.5"/>
    ${g.mez ? `<rect x="${x0 + 4}" y="${y0 + 4}" width="${w - 8}" height="${h - 8}" rx="2" fill="none" stroke="#9fe3ff" stroke-opacity=".35" stroke-dasharray="4 4"/>` : ''}
    <line x1="${x0}" y1="${y0 + h / 2}" x2="${x0 + w}" y2="${y0 + h / 2}" stroke="#fff" stroke-opacity=".35" stroke-dasharray="6 5"/>
    ${pts.map(([x, y]) => `<rect x="${x - p / 2}" y="${y - p / 2}" width="${p}" height="${p}" rx="1" fill="#fff"/>`).join('')}
    <text x="${x0 + w / 2}" y="${y0 + h + 22}" text-anchor="middle">${fmt(g.C)} m</text>
    <text x="${x0 - 12}" y="${y0 + h / 2}" text-anchor="middle" transform="rotate(-90 ${x0 - 12} ${y0 + h / 2})">${fmt(g.L)} m</text>`;
}

function mensagemSimulacao(g){
  const pecas = [`${g.pilares} pilares`, `${g.sapatas} sapatas`, `${g.vigas} vigas`, `${g.tercas} terças`];
  if (g.placas) pecas.push(`${g.placas} placas`);
  return `Olá, Cepercon! Fiz uma simulação no site:\n` +
    `• Galpão de ${fmt(g.C)} m × ${fmt(g.L)} m (${fmt(g.area)} m²), pé-direito ${fmt(g.H)} m\n` +
    `• Distância entre pilares: ${fmt(vao)} m\n` +
    `• Mezanino: ${g.mez ? 'sim' : 'não'} · Fechamento em placas: ${g.fech ? 'sim' : 'não'}\n` +
    `Estimativa: ${pecas.join(', ')}.\nGostaria de um orçamento.`;
}

function atualizarSimulador(){
  byId('simCv').textContent = fmt(+sC.value) + ' m';
  byId('simLv').textContent = fmt(+sL.value) + ' m';
  byId('simHv').textContent = fmt(+sH.value) + ' m';
  [sC, sL, sH].forEach(r => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'));
  vaosEl.querySelectorAll('.vao').forEach(b => { const on = +b.dataset.v === vao; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  const g = calcularGalpao();
  const itens = [['Área coberta', fmt(g.area) + ' m²'], ['Pilares', g.pilares], ['Sapatas', g.sapatas], ['Vigas', g.vigas], ['Terças', g.tercas]];
  if (g.fech) itens.push(['Placas', g.placas]);
  if (g.mez) itens.push(['Laje do mezanino', fmt(g.area) + ' m²']);
  byId('simNums').innerHTML = itens.map(([r, v]) => `<div class="sim-n"><b>${v}</b><span>${r}</span></div>`).join('');
  desenharPlanta(g);
  byId('simEnviar').href = waUrl(mensagemSimulacao(g));
}
[sC, sL, sH, sMez, sFech].forEach(el => el.addEventListener('input', atualizarSimulador));
vaosEl.addEventListener('click', e => { const b = e.target.closest('.vao'); if (b) { vao = +b.dataset.v; atualizarSimulador(); } });
atualizarSimulador();


/* ---------- 4. Obras (carrossel) ---------- */
const ICONES_OBRA = {
  galpao:    '<path d="M10 70V38l40-22 40 22v32"/><path d="M10 38h80"/><path d="M24 70V48h22v22M56 48h20v12H56z"/><path d="M4 70h92"/>',
  estrutura: '<path d="M14 72V30M38 72V30M62 72V30M86 72V30"/><path d="M10 50h80M10 30l40-16 40 16"/><path d="M4 72h92"/>',
  muro:      '<path d="M10 72V22M50 72V22M90 72V22"/><path d="M10 30h80M10 44h80M10 58h80"/><path d="M4 72h92"/>',
  caminhao:  '<path d="M6 62V40h46v22M52 46h20l12 10v6H52"/><circle cx="20" cy="66" r="6"/><circle cx="70" cy="66" r="6"/><path d="M30 40l26-24 14 4"/><path d="M70 20v10"/>',
};
const ICONE_PLAY = '<span class="play glass lq"><svg viewBox="0 0 24 24" fill="#fff"><path d="M6 4l14 8-14 8z"/></svg></span>';

const track = byId('track');
track.innerHTML = CONFIG.obras.map((o, i) => {
  const foto = o.img
    ? `<img src="${o.img}" alt="${o.titulo} — Cepercon Pré-Moldados" loading="lazy" draggable="false"${o.pos ? ` style="object-position:${o.pos}"` : ''}>`
    : `<div class="ph"><svg viewBox="0 0 100 80" fill="none" stroke="#9fe3ff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${ICONES_OBRA[o.icone] || ICONES_OBRA.galpao}</svg><small>Foto em breve</small></div>`;
  return `
  <article class="obra glass">
    ${foto}
    <div class="shade-b"></div>
    ${o.video ? ICONE_PLAY : ''}
    <div class="info glass lq thick">
      <span class="tag">${String(i + 1).padStart(2, '0')} · ${o.tipo}</span>
      <h3>${o.titulo}</h3>
      <div class="meta">${[o.local, o.data].filter(Boolean).join(' · ')}</div>
      <a class="ig" href="${o.link}" target="_blank" rel="noopener">${o.video ? 'Ver vídeo' : 'Ver fotos'} no ${o.fonte || 'Instagram'} ↗</a>
    </div>
  </article>`;
}).join('');

const cards = [...track.children];
const carFill = byId('carFill'), carCount = byId('carCount');
const carPrev = byId('carPrev'), carNext = byId('carNext');
const step = () => cards[0].getBoundingClientRect().width + 18; // largura do cartão + espaço

// Botões ‹ ›: vão sempre para o próximo cartão inteiro
let carTarget = 0;
function goCard(dir){
  const max = track.scrollWidth - track.clientWidth;
  const base = Math.abs(track.scrollLeft - carTarget) < step() ? carTarget : track.scrollLeft;
  carTarget = clamp(Math.round(base / step() + dir) * step(), 0, max);
  track.scrollTo({ left: carTarget, behavior: 'smooth' });
}
carPrev.addEventListener('click', () => goCard(-1));
carNext.addEventListener('click', () => goCard(1));
track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') goCard(1); if (e.key === 'ArrowLeft') goCard(-1); });

// Barra de progresso, contador "1 / 6" e efeito de profundidade nas bordas
function onTrack(){
  const max = track.scrollWidth - track.clientWidth;
  const pr = max > 0 ? track.scrollLeft / max : 0;
  const vis = track.clientWidth / track.scrollWidth;
  carFill.style.width = (vis * 100) + '%';
  carFill.style.transform = `translateX(${pr * (1 / vis - 1) * 100}%)`;
  const idx = track.scrollLeft > max - 4 ? cards.length - 1 : Math.min(cards.length - 1, Math.round(track.scrollLeft / step()));
  carCount.textContent = `${idx + 1} / ${cards.length}`;
  carPrev.disabled = track.scrollLeft < 4;
  carNext.disabled = track.scrollLeft > max - 4;
  const tr = track.getBoundingClientRect();
  cards.forEach(c => {
    const r = c.getBoundingClientRect();
    const out = Math.min(Math.max(0, tr.left - r.left, r.right - tr.right) / r.width, 1);
    c.style.setProperty('--sc', 1 - out * .08);
    c.style.setProperty('--op', 1 - out * .45);
  });
}
track.addEventListener('scroll', onTrack, { passive: true });
addEventListener('resize', onTrack);
onTrack();

// Arrastar com o mouse
let dragX = null, dragStart = 0;
track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; dragX = e.clientX; dragStart = track.scrollLeft; });
addEventListener('pointermove', e => {
  if (dragX === null) return;
  const d = e.clientX - dragX;
  if (Math.abs(d) > 5) track.classList.add('drag');
  track.scrollLeft = dragStart - d;
});
addEventListener('pointerup', () => {
  if (dragX === null) return;
  dragX = null;
  if (track.classList.contains('drag')) {
    track.classList.remove('drag');
    track.scrollTo({ left: Math.round(track.scrollLeft / step()) * step(), behavior: 'smooth' });
  }
});


/* ---------- 5. Contatos e ano do rodapé ---------- */
// Elementos com data-cfg="telefone" recebem o texto de CONFIG.telefone, etc.
document.querySelectorAll('[data-cfg]').forEach(el => { el.textContent = CONFIG[el.dataset.cfg]; });
document.querySelectorAll('[data-cfg-href]').forEach(el => { el.href = CONFIG[el.dataset.cfgHref]; });
// Todo link com class="wa-link" abre o WhatsApp (com o produto, se tiver data-produto)
document.querySelectorAll('.wa-link').forEach(a => {
  a.href = waUrl(a.dataset.produto ? msgProduto(a.dataset.produto) : CONFIG.mensagens.geral);
});
byId('ano').textContent = new Date().getFullYear();
// Botões "Ligar"
document.querySelectorAll('[data-tel]').forEach(a => { a.href = 'tel:' + CONFIG.telefoneLigar; });


/* ---------- 5b. Google: nota, endereço, horário e mapa ---------- */
const G = CONFIG.google;
const ESTRELAS = '<span class="gstars" aria-hidden="true">★★★★★</span>';
document.querySelectorAll('[data-google]').forEach(el => {
  const k = el.dataset.google;
  if (k === 'badge') { el.href = G.perfil; el.innerHTML = `${ESTRELAS}<b>${G.nota}</b> no Google · ${G.avaliacoes} avaliações`; }
  else if (k === 'nota') { el.href = G.perfil; el.innerHTML = `${ESTRELAS} <b>${G.nota}</b> · ${G.avaliacoes} avaliações no Google`; }
  else if (k === 'endereco') el.textContent = `${G.endereco} · ${G.cidade}`;
  else if (k === 'enderecoCompleto') el.textContent = `${G.endereco}, ${G.cidade}, ${G.cep}`;
  else if (k === 'horario') el.textContent = G.horarioTexto;
});
document.querySelectorAll('[data-google-href]').forEach(a => { a.href = G[a.dataset.googleHref]; });

// "Aberto agora" pelo horário de Brasília
function abertoAgora(){
  const agora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
  const dia = agora.getDay(), min = agora.getHours() * 60 + agora.getMinutes();
  const emMin = s => { const [h, m] = s.split(':'); return +h * 60 + +m; };
  return G.horarios.some(h => h.dias.includes(dia) && min >= emMin(h.abre) && min < emMin(h.fecha));
}
const statusEl = byId('statusAberto');
const aberto = abertoAgora();
statusEl.textContent = aberto ? 'Aberto agora' : 'Fechado agora';
statusEl.classList.toggle('fechado', !aberto);

// O mapa só carrega quando a pessoa chega perto dele (deixa o site mais leve)
const mapa = byId('mapa');
new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { mapa.src = G.mapa; o.disconnect(); } }, { rootMargin: '800px' }).observe(mapa);


/* ---------- 6. Menu do celular ---------- */
const nav = byId('nav'), header = byId('header');
byId('menuBtn').addEventListener('click', () => nav.classList.toggle('open'));
nav.querySelectorAll('ul a').forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

// Refração do vidro (lente nas bordas) só no Chrome/Edge; nos outros fica só o desfoque
try {
  if (navigator.userAgentData && navigator.userAgentData.brands.some(b => /Chromium/.test(b.brand))) {
    document.documentElement.classList.add('lq-on');
  }
} catch (e) {}


/* ---------- 7. Animação de entrada e contadores ---------- */
// Elementos com data-r aparecem ao entrar na tela; .count conta de 0 até data-to
const io = new IntersectionObserver(entries => entries.forEach(x => {
  if (!x.isIntersecting) return;
  x.target.classList.add('in');
  io.unobserve(x.target);
  x.target.querySelectorAll('.count').forEach(el => {
    const to = +el.dataset.to, t0 = performance.now();
    (function tick(t){
      const k = Math.min((t - t0) / 1800, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4)));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  });
}), { threshold: .15, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('[data-r]').forEach(el => io.observe(el));


/* ---------- 8. Texto que acende (Quem somos) ---------- */
const big = byId('bigText');
big.innerHTML = big.textContent.trim().split(/\s+/)
  .map(w => `<span class="wd${CONFIG.destaques.includes(w) ? ' hl' : ''}">${w}</span>`).join(' ');
const words = [...big.querySelectorAll('.wd')];


/* ---------- 9. Efeitos do mouse ---------- */
if (fine && !reduce) {
  // Brilho que segue o mouse nos painéis de vidro + inclinação 3D nos que têm class="tilt"
  document.querySelectorAll('.glass').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      el.style.setProperty('--mx', x + 'px');
      el.style.setProperty('--my', y + 'px');
      if (el.classList.contains('tilt')) {
        el.style.transform = `perspective(1000px) rotateX(${(y / r.height - .5) * -6}deg) rotateY(${(x / r.width - .5) * 8}deg) scale(1.02)`;
      }
    });
    el.addEventListener('pointerleave', () => { if (el.classList.contains('tilt')) el.style.transform = ''; });
  });
  // Botões com class="mag" puxam levemente na direção do mouse
  document.querySelectorAll('.mag').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .2}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
}


/* ---------- 10. Legendas da montagem 3D ---------- */
// Chamadas por js/obra-3d.js conforme a obra avança
const ETAPAS = CONFIG.etapas, TOTAL = String(ETAPAS.length).padStart(2, '0');
const dotsEl = byId('dots');
dotsEl.innerHTML = ETAPAS.map(() => '<span></span>').join('');
const dotEls = [...dotsEl.children];
const cap = byId('cap'), capBody = byId('capBody'), capBar = byId('capBar');
const capK = byId('capK'), capN = byId('capN'), capT = byId('capT'), capP = byId('capP');
let etapaAtual = -1, trocaTimer;

// i = número da etapa (0, 1, 2...); i >= total = obra concluída
function setChapter(i){
  if (i === etapaAtual) return;
  etapaAtual = i;
  capBody.classList.add('out');           // some com desfoque...
  clearTimeout(trocaTimer);
  trocaTimer = setTimeout(() => {         // ...troca o texto e volta
    if (i >= ETAPAS.length) {
      capK.textContent = CONFIG.etapaFinal.etiqueta;
      capN.textContent = `${TOTAL} / ${TOTAL}`;
      capT.textContent = CONFIG.etapaFinal.titulo;
      capP.textContent = CONFIG.etapaFinal.texto;
      cap.classList.add('done');
    } else {
      capK.textContent = 'Etapa ' + (i + 1);
      capN.textContent = `${String(i + 1).padStart(2, '0')} / ${TOTAL}`;
      capT.textContent = ETAPAS[i].titulo;
      capP.textContent = ETAPAS[i].texto;
      cap.classList.remove('done');
    }
    capBody.classList.remove('out');
    mostrarTextoEtapa();
  }, 260);
  dotEls.forEach((d, k) => d.classList.toggle('on', k === Math.min(i, ETAPAS.length - 1)));
}
// No celular a legenda é compacta: o texto aparece a cada etapa nova e recolhe
// depois de alguns segundos para não tapar a obra. Um toque mostra de novo.
const celular = matchMedia('(max-width: 640px)');
let recolherTimer;
function mostrarTextoEtapa(){
  cap.classList.remove('mini');
  clearTimeout(recolherTimer);
  if (celular.matches) recolherTimer = setTimeout(() => cap.classList.add('mini'), 3200);
}
cap.addEventListener('click', () => {
  if (cap.classList.contains('mini')) mostrarTextoEtapa(); else if (celular.matches) cap.classList.add('mini');
});

// fracao = 0 a 1 (quanto da obra já foi montado)
function setObraProgresso(fracao){ capBar.style.width = (fracao * 100) + '%'; }
setChapter(0);


/* ---------- 11. Efeitos ligados ao scroll ---------- */
const mbar = byId('mbar');
const prog = byId('progress'), heroIn = byId('heroIn'), introM = byId('introM'), shade = byId('shade');
const story = byId('montagem');
const steps = byId('steps'), stepEls = steps.querySelectorAll('.step'), rail = steps.querySelector('.rail i');
const navLinks = [...nav.querySelectorAll('ul a')];
const secs = navLinks.map(a => document.querySelector(a.getAttribute('href')));

// Estado do scroll lido por js/obra-3d.js (todos de 0 a 1)
//   hero  = quanto da primeira tela já passou
//   story = progresso da montagem (seção fixa)
//   after = progresso do resto da página, depois da montagem
//   cam   = posição da câmera na trajetória inteira
const S = { hero: 0, story: 0, after: 0, cam: 0 };

// Posições das seções medidas uma vez (e de novo quando a página muda de tamanho).
// Medir durante o scroll obriga o navegador a recalcular o layout e causa travadas.
const M = {};
const topo = el => el.getBoundingClientRect().top + scrollY;
function medir(){
  M.vh = innerHeight;
  M.max = document.documentElement.scrollHeight - M.vh;
  M.sTop = story.offsetTop;
  M.sLen = story.offsetHeight - M.vh;
  M.bigTop = topo(big); M.bigH = big.offsetHeight;
  M.stepsTop = topo(steps); M.stepsH = steps.offsetHeight;
  M.secs = secs.map(s => s ? topo(s) : Infinity);
}

// Guarda o último estado aplicado, para só mexer no que mudou
const ultimo = { lit: -1, steps: -1, nav: -2, shrink: null, heroOff: null };

function onScroll(){
  const y = scrollY, vh = M.vh;

  // Barra fina no topo e menu que encolhe
  prog.style.transform = `scaleX(${M.max > 0 ? y / M.max : 0})`;
  const shrink = y > 60;
  if (shrink !== ultimo.shrink) { header.classList.toggle('shrink', shrink); ultimo.shrink = shrink; }
  // Barra do celular aparece depois da primeira tela, mas some durante a montagem 3D
  // (lá a legenda já ocupa a parte de baixo)
  const naMontagem = y > M.sTop - vh * .3 && y < M.sTop + M.sLen + vh * .15;
  const barra = y > vh * .6 && !naMontagem;
  if (barra !== ultimo.barra) { mbar.classList.toggle('show', barra); ultimo.barra = barra; }

  // Primeira tela: título encolhe, some e desfoca (só enquanto está visível)
  const h = clamp(y / (vh * .8), 0, 1);
  S.hero = h;
  const heroOff = h >= 1;
  if (!heroOff) {
    heroIn.style.transform = `translate3d(0,${-h * 80}px,0) scale(${1 - h * .12})`;
    heroIn.style.opacity = 1 - h * 1.2;
    heroIn.style.filter = h > .01 ? `blur(${(h * 10).toFixed(1)}px)` : 'none';
  }
  if (heroOff !== ultimo.heroOff) { heroIn.style.visibility = heroOff ? 'hidden' : ''; ultimo.heroOff = heroOff; }

  // Montagem 3D
  S.story = clamp((y - M.sTop) / M.sLen, 0, 1);
  introM.style.opacity = clamp(1 - S.story * 14, 0, 1) * clamp((y - M.sTop + vh * .6) / (vh * .6), 0, 1);
  introM.style.transform = `translate3d(0,${-S.story * 300}px,0)`;
  const fimMontagem = M.sTop + M.sLen;
  S.after = clamp((y - fimMontagem) / Math.max(M.max - fimMontagem, 1), 0, 1);
  S.cam = h * .12 + S.story * .63 + S.after * .25;
  // Depois da montagem o fundo escurece um pouco para os textos se destacarem
  shade.style.opacity = clamp((y - fimMontagem + vh * .3) / (vh * .8), 0, 1) * .7;

  // Quem somos: palavras acendem conforme o texto sobe
  const wp = clamp((y + vh * .85 - M.bigTop) / (M.bigH + vh * .35), 0, 1);
  const nLit = Math.floor(wp * words.length * 1.05);
  if (nLit !== ultimo.lit) { words.forEach((w, i) => w.classList.toggle('lit', i < nLit)); ultimo.lit = nLit; }

  // Processo: linha que se preenche e bolinhas que acendem
  const fill = clamp((y + vh * .75 - M.stepsTop) / (M.stepsH + vh * .2), 0, 1);
  rail.style.setProperty('--fill', fill.toFixed(4));
  const nSteps = stepEls.length ? [...stepEls].filter((s, i) => fill >= i / 4 + .05).length : 0;
  if (nSteps !== ultimo.steps) { stepEls.forEach((s, i) => s.classList.toggle('lit', i < nSteps)); ultimo.steps = nSteps; }

  // Menu: marca a seção visível
  let cur = -1;
  M.secs.forEach((t, i) => { if (t - y < vh * .45) cur = i; });
  if (cur !== ultimo.nav) { navLinks.forEach((a, i) => a.classList.toggle('on', i === cur)); ultimo.nav = cur; }
}

// Atualiza no máximo uma vez por quadro
let agendado = false;
const pedirScroll = () => { if (!agendado) { agendado = true; requestAnimationFrame(() => { agendado = false; onScroll(); }); } };
addEventListener('scroll', pedirScroll, { passive: true });
addEventListener('resize', () => { medir(); pedirScroll(); });
// Remede quando fontes e imagens terminam de carregar (mudam a altura da página)
new ResizeObserver(() => { medir(); pedirScroll(); }).observe(document.body);
addEventListener('load', () => { medir(); onScroll(); });
medir();
onScroll();
