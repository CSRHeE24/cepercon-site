/* =====================================================================
   CONFIGURAÇÃO DO SITE — EDITE AQUI
   ---------------------------------------------------------------------
   Tudo o que muda com frequência fica neste arquivo: contatos,
   mensagens do WhatsApp, produtos, obras do carrossel e legendas da
   montagem 3D. Os textos fixos das seções (Quem somos, Diferenciais,
   Processo...) ficam no index.html, cada um marcado com um comentário.

   Dicas:
   - Textos vão sempre entre aspas simples: 'assim'.
   - Se o texto tiver aspas simples dentro, use \' (ex.: 'd\'água').
   - Cada item de lista termina com vírgula.
   ===================================================================== */

const CONFIG = {

  /* ---------- Contato ---------- */
  // Número do WhatsApp só com dígitos: 55 (Brasil) + DDD + número
  whatsapp: '5547984852333',
  // Como o telefone aparece escrito no site
  telefone: '(47) 98485-2333',
  instagram: 'https://www.instagram.com/ceperconpremoldados/',
  instagramNome: '@ceperconpremoldados',

  // Telefone para o botão "Ligar" (só dígitos, com +55)
  telefoneLigar: '+5547984852333',

  /* ---------- Empresa no Google (copiado do Perfil da Empresa) ---------- */
  // Mantenha igual ao Google: quando site e perfil batem, o Google confia mais.
  // Atualize a nota e o número de avaliações de vez em quando.
  google: {
    nota: '5,0',
    avaliacoes: 11,
    endereco: 'Travessia Urbana, Vista Alegre',
    cidade: 'Imbuia - SC',
    cep: '88440-000',
    // Dia: 0 = domingo, 1 = segunda ... 6 = sábado. Dias fora da lista = fechado
    horarios: [
      { dias: [1, 2, 3, 4, 5], abre: '07:00', fecha: '18:00' },
    ],
    horarioTexto: 'Segunda a sexta, das 7h às 18h',
    perfil: 'https://maps.google.com/?cid=9657252183214477113',          // abre o perfil (avaliações)
    rota: 'https://www.google.com/maps/dir/?api=1&destination=-27.5157741,-49.4567562',
    mapa: 'https://www.google.com/maps?q=Cepercon%20Pr%C3%A9-moldados%2C%20Imbuia%20-%20SC&ll=-27.5157741,-49.4567562&z=15&output=embed',
  },

  /* ---------- Mensagens que abrem no WhatsApp ---------- */
  mensagens: {
    // Botões "Orçamento", "Solicitar orçamento", botão verde flutuante...
    geral: 'Olá, Cepercon! Gostaria de solicitar um orçamento.',
    // Botão "Pedir orçamento" de cada produto. {produto} vira o nome da peça
    produto: 'Olá, Cepercon! Gostaria de um orçamento de: {produto}.',
  },

  /* ---------- Quem somos: palavras que acendem em azul ---------- */
  // Escreva a palavra exatamente como está no texto (com vírgula/ponto, se tiver)
  destaques: ['2019,', 'Imbuia,', 'vida', 'toda.', 'resistência'],

  /* ---------- Produtos ---------- */
  // nome:   título do cartão (também vai para a lista do formulário)
  // texto:  descrição curta
  // modelo: qual imagem 3D desenhar. Opções: pilar, viga, placa, braco,
  //         sapata, escada, terca, laje
  // alt:    descrição da imagem (acessibilidade e Google)
  produtos: [
    { nome: 'Pilares',  modelo: 'pilar',  texto: 'Pilares de concreto armado para galpões, mezaninos e muros, na altura do seu projeto', alt: 'Pilar de concreto pré-moldado com consolo' },
    { nome: 'Vigas',    modelo: 'viga',   texto: 'Vigas para cobertura, mezanino e travamento da estrutura, prontas para montar', alt: 'Vigas de concreto com alças de içamento' },
    { nome: 'Placas',   modelo: 'placa',  texto: 'Placas de concreto para muros e fechamento de galpões. Montagem rápida, sem reboco', alt: 'Placas de concreto encaixadas em pilares H' },
    { nome: 'Braços',   modelo: 'braco',  texto: 'Braços de concreto para apoio e fixação junto aos pilares, fabricados sob medida', alt: 'Braço (consolo) de concreto apoiando viga' },
    { nome: 'Sapatas',  modelo: 'sapata', texto: 'Sapatas e cálices de fundação que recebem os pilares com firmeza e precisão', alt: 'Sapata com cálice de concreto' },
    { nome: 'Escadas',  modelo: 'escada', texto: 'Escadas pré-moldadas de concreto, prontas para instalar em mezaninos e edificações', alt: 'Escada pré-moldada de concreto' },
    { nome: 'Terças',   modelo: 'terca',  texto: 'Terças de concreto para apoiar as telhas e completar a estrutura da cobertura', alt: 'Terças de concreto empilhadas' },
    { nome: 'Lajes',    modelo: 'laje',   texto: 'Painéis de laje para mezaninos e pisos, com menos escoramento e obra mais limpa', alt: 'Lajes alveolares de concreto' },
  ],
  // Última opção da lista "Produto de interesse" do formulário
  produtoOutro: 'Outro / sob medida',

  /* ---------- Simulador de galpão ---------- */
  // Regras usadas para estimar as peças. Ajuste com a Cepercon para
  // ficar igual ao jeito que vocês projetam. A conta não mostra preço.
  simulador: {
    vaos: [5, 6, 7.5],     // opções de distância entre pilares (m)
    vaoPadrao: 6,
    alturaPlaca: 0.5,      // altura de cada placa de fechamento (m)
    espacoTercas: 1.5,     // distância entre terças no telhado (m)
    inicial: { comprimento: 30, largura: 15, altura: 6, mezanino: false, fechamento: true },
  },

  /* ---------- Obras do carrossel ---------- */
  // tipo:   etiqueta pequena (ex.: Galpão, Muros)
  // titulo: nome da obra
  // local, data: aparecem embaixo do título (pode deixar '' se não souber)
  // img:    foto em assets/obras/ (deixe '' para mostrar "Foto em breve")
  // pos:    (opcional) que parte da foto mostrar, ex.: '50% 60%'
  // icone:  desenho usado quando não há foto: galpao, estrutura, muro, caminhao
  // link:   onde a pessoa vê mais (perfil do Google, post do Instagram...)
  // fonte:  nome do lugar do link, aparece em "Ver no ..." (Google, Instagram)
  // video:  true se o link for um vídeo (mostra o botão de play)
  // Fotos com "g-" no nome vieram do Perfil da Empresa no Google (enviadas pela Cepercon).
  obras: [
    { tipo: 'Galpão',     titulo: 'Galpão com fechamento em placas', local: '',                   data: 'Ago 2023', icone: 'galpao',    img: 'assets/obras/g-galpao-placas.jpg', fonte: 'Google', link: 'https://maps.google.com/?cid=9657252183214477113' },
    { tipo: 'Estrutura',  titulo: 'Estrutura com mezanino',          local: 'Centro · Imbuia/SC', data: 'Jun 2024', icone: 'estrutura', img: 'assets/obras/g-estrutura-mezanino.jpg', pos: '45% 50%', fonte: 'Google', link: 'https://maps.google.com/?cid=9657252183214477113' },
    { tipo: 'Montagem',   titulo: 'Montagem de galpão',              local: '',                   data: 'Jan 2022', icone: 'estrutura', img: 'assets/obras/g-montagem-galpao.jpg', pos: '60% 50%', fonte: 'Google', link: 'https://maps.google.com/?cid=9657252183214477113' },
    { tipo: 'Edificação', titulo: 'Prédio de dois pavimentos',       local: '',                   data: 'Fev 2026', icone: 'estrutura', img: 'assets/obras/g-predio-dois-pavimentos.jpg', pos: '50% 88%', fonte: 'Google', link: 'https://maps.google.com/?cid=9657252183214477113', video: true },
    { tipo: 'Montagem',   titulo: 'Içamento com caminhão munck',     local: '',                   data: 'Jan 2022', icone: 'caminhao',  img: 'assets/obras/g-icamento-munck.jpg', pos: '62% 50%', fonte: 'Google', link: 'https://maps.google.com/?cid=9657252183214477113' },
    { tipo: 'Placas',     titulo: 'Fechamento lateral em placas',    local: '',                   data: 'Fev 2026', icone: 'muro',      img: 'assets/obras/g-fechamento-placas.jpg', pos: '50% 62%', fonte: 'Google', link: 'https://maps.google.com/?cid=9657252183214477113', video: true },
    { tipo: 'Galpão',     titulo: 'Galpão de armazenagem',           local: 'Imbuia/SC',          data: 'Dez 2023', icone: 'galpao',    img: 'assets/obras/galpao.jpg', pos: '50% 60%', fonte: 'Instagram', link: 'https://www.instagram.com/ceperconpremoldados/p/C1KCxePuRiS/' },
    { tipo: 'Estrutura',  titulo: 'Pórticos de galpão',              local: '',                   data: 'Jan 2022', icone: 'estrutura', img: 'assets/obras/g-estrutura-galpao.jpg', pos: '55% 50%', fonte: 'Google', link: 'https://maps.google.com/?cid=9657252183214477113' },
  ],

  /* ---------- Legendas da montagem 3D ---------- */
  // Uma legenda para cada etapa da animação, NESTA ORDEM (são 8).
  // Altere só os textos: a quantidade e a ordem seguem a animação.
  etapas: [
    { titulo: 'Fundações',              texto: 'Os cálices de concreto saem da carroceria do munck e são posicionados com precisão' },
    { titulo: 'Pilares',                texto: 'Os pilares viajam deitados, são içados, giram no ar e encaixam nos cálices' },
    { titulo: 'Vigas',                  texto: 'Dois caminhões munck trabalham juntos e a estrutura fica travada no mesmo dia' },
    { titulo: 'Laje do mezanino',       texto: 'Painéis de laje criam o mezanino, sem a floresta de escoras da obra convencional' },
    { titulo: 'Estrutura da cobertura', texto: 'Vigas inclinadas e terças de concreto desenham o telhado em duas águas' },
    { titulo: 'Telhado',                texto: 'As telhas metálicas fecham a cobertura. O galpão já protege da chuva' },
    { titulo: 'Painéis de fechamento',  texto: 'Placas de concreto fecham laterais e fundos, deixando os vãos de acesso livres' },
    { titulo: 'Muro pré-moldado',       texto: 'Placas e pilares formam o muro da frente. Rápido, firme e sem reboco' },
  ],
  // Legenda mostrada quando a obra termina
  etapaFinal: {
    etiqueta: 'Concluída',
    titulo: 'Obra pronta',
    texto: 'Do cálice ao muro: é assim que a Cepercon monta uma obra. É pré-moldado pra vida toda',
  },
};
