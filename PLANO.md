# Cápsula do Tempo · UniAnchieta

## Direção para o primeiro dia de aula

Em poucos segundos entre o QR e a primeira frase, o aluno deve reconhecer a instituição, entender para quem escreve e ver a carta que está dentro do vidro. A lembrança visual é a mesma do material impresso.

    Convite                 Identificação             Escolha
    ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
    │      marca      │    │      marca      │    │      marca      │
    │      título     │    │   RA  ·  data   │    │    cápsula ↗    │
    │    cápsula ↗    │    │    cápsula ↗    │    │    e sombra     │
    │     convite     │    │      título     │    │      título     │
    │   RA  ·  data   │    │     convite     │    │     convite     │
    │     escrever    │    │     escrever    │    │ RA / nascimento │
    └─────────────────┘    └─────────────────┘    │     escrever    │
                                                  └─────────────────┘

Escolhi a terceira composição. A cápsula tem espaço próprio sob a marca do Grupo Anchieta no canto superior esquerdo. Título e frase ficam juntos, com leitura centralizada. Os campos em coluna deixam a data inteira visível e os controles ficam ao alcance do polegar. A sombra difusa sob a cápsula dá profundidade ao fundo azul-claro da referência. A tela inicial renderiza o PNG original inteiro. A animação usa o mesmo arquivo dividido em peças SVG durante a abertura. Evitar cartões, contagens regressivas e textos de campanha adicionais.

- Fundo #EAF3FD, luz azul #CBE6FC, botão azul #104ED4, marfim #FFF8EB, tinta #102D78.
- Playfair Display no título, Figtree nos campos e na frase, DM Sans nos botões principais, Great Vibes para a caligrafia inclinada. A seleção foi feita em tela de 390 px com o texto em português.
- A primeira entrada tem menos de um segundo. O movimento de abrir começa no toque, solta a tampa no eixo do tubo e traz a carta até o leitor. O teclado de identificação recolhe antes de abrir o papel e só volta ao tocar na área de escrita. A folha datada no horário de São Paulo ocupa a tela e os elementos entram em foco. A caneta acompanha o ponto de escrita. A seta de retorno inverte a mesma sequência no tempo. Ao voltar, preservar o rascunho na memória da página.
- A folha apresenta a autorização desmarcada. O botão “Guardar minha mensagem” exige texto e autorização. “Não é você? Trocar RA” limpa a identificação, o rascunho e a autorização. A seta de voltar permite corrigir a identificação mantendo o texto.
- A carta aceita até 2.000 caracteres, cerca de 300 a 350 palavras. O contador aparece nos últimos 300. Se uma colagem exceder o limite, o rascunho permanece intacto e o aviso indica quanto reduzir.
- A impressão da carta aberta usa papel A4 com margens de 18 mm e caligrafia de 14 pt. O objetivo é uma página para textos corridos. Muitas quebras de linha podem exigir páginas adicionais.
- Fechamento visual com “Mensagem selada!” e retorno ao início. Sem cadastro, gravação de dados, transmissão ou tela de colação.

## Pesquisa aplicada

- [WebKit](https://bugs.webkit.org/show_bug.cgi?id=195884#c4) orienta a escolha de abrir o teclado somente ao tocar na folha. [VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) orienta a adaptação à área visível com o teclado aberto.
- [textarea-caret-position](https://github.com/component/textarea-caret-position) mostra como espelhar um campo com as mesmas métricas para localizar o cursor. A caneta precisa acompanhar também correções e quebras.
- [Web Animations](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate) permite coordenar as etapas pelo tempo e inverter o movimento. O navegador pode compor transformações e opacidade sem bibliotecas extras.
- [Fontsource](https://github.com/fontsource/fontsource) e [Google Fonts](https://github.com/google/fonts) servem de referência para tipografia local e licenças.
- O botão azul usa uma adaptação em CSS do efeito de luz na borda do [Shimmer Button da Magic UI, de Dillion Verma](https://21st.dev/@dillionverma/components/shimmer-button).
- Skills usadas no planejamento e na revisão visual incluem frontend-design, apple-design, animation-vocabulary e fixing-motion-performance.

## Critérios de ensaio

Conferir larguras de 320 a 430 px, telas curtas, campos vazios, data impossível e futura, acentuação, seleção, colagem, rolagem, teclado, retorno e redução de movimento. No ensaio presencial, abrir pelo leitor de QR do iPhone e de um Android e conferir o teclado real e a duração da abertura.

## Vinheta opcional de 2,4 segundos

O parâmetro `?vinheta` permite comparar a entrada a cada recarga com a versão curta do link principal. A proposta usa o selo já presente na arte como mostrador de um relógio.

- Até 0,45 s, o selo ganha escala e aparecem os traços das horas.
- Até 1,03 s, a luz dourada completa uma volta.
- Até 1,87 s, o enquadramento abre e revela a cápsula em torno do mesmo selo.
- Até 2,4 s, a identificação e o convite ficam visíveis. Um toque ou tecla permite avançar. Com redução de movimento a página abre diretamente.

No envio, a carta entra no tubo, a tampa encaixa e um reflexo percorre o vidro antes do lançamento do capelo. O capelo pousa inclinado atrás da cápsula, à direita, e o cordão balança até parar. A mensagem final é “Nos vemos na colação de grau!”.
