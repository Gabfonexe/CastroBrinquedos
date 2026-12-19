# Castro Brinquedos

Site e painel de gestão para uma empresa de aluguel de brinquedos. O cliente escolhe a data, vê o que está livre e envia o pedido. O dono cuida de pedidos, agenda, estoque e financeiro pelo celular.

Roda sem servidor próprio: o banco é uma planilha do Google e as regras ficam no Apps Script.

```
Navegador (Vue 3)  ->  /api (Cloudflare Pages)  ->  Apps Script  ->  Google Sheets
```

| Pasta | O que tem |
|---|---|
| `site/` | Site e painel em Vue 3 (Options API), Vite e Pinia |
| `site/servidor/api.js` | Camada `/api`: assinatura, cookie de sessão e cache |
| `apps-script/src/` | Regras de negócio, validação, segurança e planilha |
| `apps-script/testes/` | Testes e o simulador do Google usado no desenvolvimento |
| `docs/` | [Escopo e regras](docs/ESCOPO.md) e [instalação](docs/INSTALACAO.md) |
| `DESIGN.md` | Direção de arte |
| `Back/`, `Front/`, `LandingPage/` | Versão antiga |

## Rodar no computador

```
cd site
npm install
npm run dev
```

Não precisa de conta no Google nem no Cloudflare: o ambiente local roda o código real do Apps Script sobre uma planilha em memória, com dados de exemplo. Painel em `/painel`, senha `festa-de-exemplo`. Reiniciar zera os dados.

`npm test` roda os testes das regras e da segurança.

## Segurança

- Preço, total e disponibilidade são calculados no servidor.
- Toda chamada ao Apps Script é assinada e vale uma vez só.
- Nenhuma senha ou chave fica no código nem na planilha.
- Integração nova com outro domínio precisa ser liberada na CSP, em `site/public/_headers`.

Desenvolvido por Gabriel Fonseca.
