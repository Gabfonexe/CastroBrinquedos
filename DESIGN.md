# Castro Brinquedos: direção de arte

**Status:** aprovada em 19/12/2026.

## Público e uso

Mães, pais e escolas de Nova Iguaçu e região, quase sempre no celular, vindos do Instagram ou de um link no WhatsApp. Querem saber três coisas, nesta ordem: **que brinquedos tem, quanto custa e se está livre no dia da festa**. O site responde às três antes de pedir qualquer dado.

## Tom

- É: alegre, direto, confiável.
- Não é: infantilizado, corporativo, "mágico e inesquecível".

## Referência de mundo real

Uma boa loja de festas de bairro: fachada colorida, preço na etiqueta e alguém que atende na hora. Não é startup nem parque temático.

## Assinatura visual: a lona

As fotos da Castro têm um elemento em comum: a cobertura de vinil da casa de bolinhas, em **painéis chapados de cor terminados em babado**. O ícone de tenda (`play.png`) tem o mesmo babado.

Esse recorte vira a marca do site, sempre na borda superior de um bloco e em só três lugares: topo da home, resumo do pedido e tela de pedido enviado. Substitui o degradê roxo/azul, a onda do hero e o celular desenhado em SVG.

## Paleta

Partiu das cores que já estão na landing. As novas são apenas a tinta, os neutros e o vermelho de erro.

| Token | Cor | Origem | Uso |
|---|---|---|---|
| `accent` | `#7340E0` | hover do botão atual | botões principais, links (branco em cima: 5,93) |
| `brand` | `#8A4FFF` | `--primary` | painéis da lona, seleção |
| `sun` | `#FFD600` | `--accent1` | CTA sobre fundo escuro, painéis (tinta em cima: 11,78) |
| `coral` | `#FF5252` | `--secondary` | painéis da lona, só com texto escuro (5,21) |
| `sky` | `#4F8AFF` | `--accent2` | painéis da lona, só com texto escuro (5,08) |
| `text` | `#24104F` | nova, do roxo do logo | texto e faixas escuras (16,64 no branco) |
| `muted` | `#5E5278` | nova | texto secundário (7,11) |
| `bg` / `surface` | `#FFFFFF` / `#F6F2FF` | branco atual / nova | fundos |
| `danger` | `#C42B2B` | nova | erro (5,63) |

Todos os pares passam em AA. Hoje não passam: branco sobre coral (3,19), usado em "Ver Brinquedos", e branco sobre o verde do WhatsApp (1,98). O verde continua, com ícone e texto em tinta (8,39).

## Tipografia

- **Títulos: Fredoka** variável, sucessora da Fredoka One já usada. Pesos 600 e 700.
- **Texto e painel: Figtree** variável, com números tabulares em preço, data e tabela.
- Ambas servidas do próprio domínio. Escala: 14, 16, 18, 22, 30, 44 e 68 px. O título da home chega a 68 px no desktop e 42 px no celular.

## Ícones

**PrimeIcons**, já usado no projeto, em SVG e importando só os necessários. É o único conjunto: saem o Font Awesome e os emojis. O logo do castelo e o favicon da tenda ficam, recortados e otimizados (o logo pesa 1,4 MB hoje).

## Imagem

Só fotos reais da Castro, em AVIF/WebP. O hero usa o pula-pula no gramado com bandeirinhas; o tobogã fica em destaque no catálogo, para nenhuma foto se repetir. Sem banco de imagens e sem imagem gerada por IA. Brinquedo sem foto entra em uma lista de "em breve", não em um card repetido.

## Layout da home

1. **Hero**: foto grande do pula-pula em festa, título curto e **campo de data** com "Ver o que está livre". Começa pelo que decide a compra.
2. **Brinquedos**: catálogo com tamanhos variados, preço por dia, idade indicada e disponibilidade na data escolhida.
3. **Como funciona**: três linhas numeradas em lista, sem cards.
4. **Dúvidas que travam a compra**: transporte, pagamento e antecedência, com as respostas atuais do FAQ.
5. **Quem faz**: a história da Carol, encurtada.
6. **Depoimentos**: só com avaliações reais confirmadas.
7. **Rodapé**: região atendida, horário, WhatsApp e Instagram.

No celular, uma barra fixa mostra itens, total e "Pedir orçamento" assim que algo é escolhido.

## Painel

Mesmos tokens, sem lona e com mais densidade. Fundo branco, tabela e lista. Pensado para o celular, que é onde o dono vai atender.

## Movimento

- Anima: resposta ao toque (120 ms), troca de "adicionar" para "adicionado", entrada do resumo do pedido (240 ms, `cubic-bezier(0.22, 1, 0.36, 1)`).
- Não anima: texto piscando ou pulando, flutuação em loop, entrada de seção na rolagem.
- `prefers-reduced-motion` remove todo deslocamento.
