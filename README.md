# Cepercon Pré-Moldados — site

Site institucional da **Cepercon Pré-Moldados** (Imbuia/SC): estruturas pré-moldadas de concreto armado.
*É pré-moldado pra vida toda.*

**Site no ar:** https://csrhee24.github.io/cepercon-site/

## O que tem

- **Cena 3D no fundo** (Three.js r128): um galpão pré-moldado, inspirado nas obras da Cepercon em Imbuia, é montado peça por peça por dois caminhões munck conforme a página rola, com a equipe guiando as peças.
- **Visual "liquid glass"** no estilo Apple, animações de scroll e texto que acende palavra por palavra.
- **Obras realizadas** em carrossel (fotos do Instagram da Cepercon, com link para cada post).
- **Produtos** com imagens 3D geradas no navegador (pilares, vigas, placas, braços, sapatas, escadas, terças e lajes).
- **Orçamento pelo WhatsApp**: todos os botões e o formulário abrem uma conversa com a mensagem pronta.
- **Simulador de galpão**: o cliente informa as medidas, vê a planta e a estimativa de peças, e envia tudo pelo WhatsApp.
- **Google**: selo com a nota, endereço, horário com "aberto agora", mapa e rota; dados de empresa local para as buscas.
- **Celular**: barra fixa com "Ligar" e "Orçamento no WhatsApp".

## Estrutura

```
index.html                estrutura da página e textos fixos das seções
css/
  style.css               visual (cores, tamanhos, animações), com índice no topo
js/
  config.js               ← CONTEÚDO EDITÁVEL: contatos, produtos, obras, legendas
  site.js                 interações (menu, carrossel, formulário, scroll)
  obra-3d.js              animação 3D da obra no fundo
  produtos-3d.js          imagens 3D dos produtos
assets/
  logo-dark.png           logo para fundo escuro (usado no site)
  logo-light.png          logo para fundo claro
  logo-mark.png           símbolo (ícone da aba)
  logo-original.png       arquivo original enviado
  obras/                  fotos do carrossel de obras
prompt-melhorias-vendas.md  próximos passos (funções de vendas)
.claude/serve.ps1           servidor local para pré-visualizar
```

## Onde editar cada coisa

| Quero mudar… | Arquivo | Onde |
|---|---|---|
| Número do WhatsApp, telefone, Instagram | `js/config.js` | bloco **Contato** |
| Nota do Google, endereço, horário, mapa | `js/config.js` | bloco **google** (manter igual ao Perfil da Empresa) |
| Regras do simulador de galpão | `js/config.js` | bloco **simulador** |
| Imagem que aparece ao compartilhar o link | `assets/og-cepercon.jpg` | 1200×630 px |
| Mensagem que abre no WhatsApp | `js/config.js` | bloco **Mensagens** |
| Produtos (nome, texto, imagem 3D) | `js/config.js` | lista **produtos** — uma linha por produto |
| Obras do carrossel | `js/config.js` | lista **obras** — uma linha por obra; foto em `assets/obras/` |
| Legendas da montagem 3D | `js/config.js` | lista **etapas** e **etapaFinal** |
| Palavras azuis do "Quem somos" | `js/config.js` | lista **destaques** |
| Título, frase e botões da abertura | `index.html` | comentário `SEÇÃO: ABERTURA` |
| Texto do "Quem somos" e os números | `index.html` | comentário `SEÇÃO: QUEM SOMOS` |
| Diferenciais, Processo, Contato, Rodapé | `index.html` | comentário `SEÇÃO: …` de cada um |
| Itens do menu | `index.html` | comentário `SEÇÃO: MENU DO TOPO` |
| Cores do site inteiro | `css/style.css` | bloco **1. CORES, FONTES E MEDIDAS** |
| Visual de uma seção | `css/style.css` | use o índice no topo do arquivo |
| Horário do sol, câmera, caminhões | `js/obra-3d.js` | o cabeçalho do arquivo diz onde |
| Formato das peças nas imagens 3D | `js/produtos-3d.js` | função com o nome da peça |

### Exemplos

Adicionar uma obra ao carrossel: salve a foto em `assets/obras/` e acrescente uma linha na lista `obras` do `js/config.js`:

```js
{ tipo: 'Galpão', titulo: 'Galpão industrial', local: 'Ituporanga/SC', data: 'Jan 2027', icone: 'galpao', img: 'assets/obras/galpao-ituporanga.jpg', link: 'https://www.instagram.com/p/...' },
```

Adicionar um produto: acrescente uma linha na lista `produtos` (o cartão, o botão de orçamento e a opção do formulário aparecem sozinhos):

```js
{ nome: 'Mourões', modelo: 'pilar', texto: 'Mourões de concreto para cercas rurais e urbanas', alt: 'Mourões de concreto' },
```

> Depois de editar CSS ou JS, troque o número `?v=...` nos links do `index.html` (no `<head>` e no fim da página). Assim, quem já visitou o site recebe a versão nova na hora, em vez de esperar o cache do navegador.

> Em `config.js`, textos ficam entre aspas simples e cada linha da lista termina com vírgula. Se algo parar de aparecer depois de uma edição, confira essas duas coisas primeiro.

## Rodar localmente

O site é estático. Para ver com as imagens carregando, sirva a pasta por HTTP:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .claude/serve.ps1
```

e abra http://localhost:8080.

## Publicar

O site é publicado pelo GitHub Pages: tudo que é enviado para a branch `main` vai ao ar em 1 a 2 minutos.
Em outra hospedagem estática (Netlify, Vercel, Cloudflare Pages), envie `index.html` e as pastas `css/`, `js/` e `assets/`.
