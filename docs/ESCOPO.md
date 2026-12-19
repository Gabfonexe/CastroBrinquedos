# Castro Brinquedos: escopo, regras de negócio e segurança

**Status:** aprovado em 19/12/2026, com `/api`, Cloudflare Pages, Options API e módulo financeiro.

## 1. Diagnóstico do que existe

| Item | Situação |
|---|---|
| Landing (`castro-brinquedos.vercel.app`) | No ar. HTML único. Só leva ao WhatsApp; não mostra preço nem disponibilidade. |
| Orçamento (`castro-brinquedos-1r7b.vercel.app`) | No ar, mas sem brinquedos: `/products` responde erro 500. Nos testes, a tela no celular ficou presa no carregamento por mais de 20 s. |
| Peso da página | Landing: 6,3 MB no celular. Orçamento: de 4,2 a 5,6 MB. |
| Cabeçalhos de segurança | Só HSTS. Faltam CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy` e `Permissions-Policy`. |
| Recursos externos | Tailwind, Font Awesome, SweetAlert2 e Google Fonts por CDN. |

### Problemas que não podem passar para a versão nova

**Segurança**
- `GET /users` devolve nome, e-mail e telefone de todos os clientes **sem login**.
- `PUT /alterar` permite alterar qualquer cliente sem login.
- A senha do painel é comparada em texto puro e gravada no cookie de sessão, que é assinado, mas legível.
- `debug = True` e CORS aberto para qualquer origem.

**Regra de negócio**
- O valor do pedido vem do navegador e é aceito sem conferência.
- O total soma o preço, mas ignora a quantidade.
- O estoque é global, não por data: alugar para dezembro tira o brinquedo de novembro.
- Ao remover um brinquedo, `disabledDates.pop()` libera a última data da lista, que pode ser de outro item.
- A mensagem de sucesso aparece antes de o servidor responder, mesmo se o envio falhar.

## 2. Arquitetura proposta

```
Navegador (Vue 3)  ->  /api no mesmo domínio  ->  Apps Script  ->  Google Sheets
                       (função gratuita)           (regras e API)    (banco)
```

As regras e os dados ficam no Apps Script e na planilha. A função `/api` é uma camada fina, necessária porque o Apps Script sozinho **não lê o IP do visitante, não recebe cabeçalhos da requisição e não grava cookie seguro**. Sem ela, o token do painel ficaria acessível ao JavaScript e o limite de envios por visitante não seria possível.

| Parte | Tecnologia |
|---|---|
| Site e painel | Vue 3 (Options API), Vite, Vue Router, Pinia, CSS com tokens. Painel em pacote separado, que o visitante não baixa. |
| `/api` | Função em JavaScript padrão Web, portável entre Cloudflare e Vercel |
| Backend | Apps Script em V8, versionado no Git e publicado com `clasp` |
| Banco | Planilha privada na conta Google do dono |

PrimeVue, PrimeFlex, axios e Tailwind saem: o site usa poucos componentes deles.

**Hospedagem:** o plano gratuito da Vercel é restrito a uso pessoal e não comercial, e este site é comercial. A recomendação é o Cloudflare Pages, com 100 mil chamadas de função por dia no plano gratuito. Conferir os termos de uso comercial ao criar a conta.

**Limites do Apps Script em conta Gmail comum:** 30 execuções simultâneas, 6 minutos por execução e 100 destinatários de e-mail por dia. É suficiente para este volume. Como a resposta costuma ser lenta, o catálogo fica em cache e é atualizado por trás. A página aparece na hora e só a lista de brinquedos espera, na primeira visita.

## 3. Rotas

| Rota | Conteúdo |
|---|---|
| `/` | Home e catálogo |
| `/orcamento` | Data, brinquedos, dados e revisão |
| `/pedido-enviado` | Protocolo e botão do WhatsApp com a mensagem pronta |
| `/privacidade` | Política de privacidade |
| `/painel/entrar` | Login |
| `/painel` | Hoje: entregas, retiradas e pedidos novos |
| `/painel/pedidos` | Lista, filtros, detalhe e mudança de status |
| `/painel/agenda` | Mês com ocupação por dia e bloqueio de datas |
| `/painel/brinquedos` | Cadastrar e editar brinquedo: nome, descrição, idade, preço, estoque, manutenção, foto, publicar ou ocultar |
| `/painel/financeiro` | Recebido, a receber, despesas e lucro por mês; lançamento de despesas; ranking de brinquedos |
| `/painel/ajustes` | Telefone, horário, antecedência mínima e troca de senha |

**Fora desta versão:** pagamento online, conta de cliente, contrato digital, cálculo de frete, nota fiscal e mais de um perfil de usuário.

## 4. Regras de negócio

1. **Preço vem do servidor.** O navegador envia só brinquedo e quantidade. Total = soma de preço x quantidade. O preço é gravado no pedido e não muda se a tabela mudar depois.
2. **Disponibilidade é por data:** `estoque total - em manutenção - quantidade em pedidos confirmados naquele dia`.
3. **Só pedido confirmado ocupa estoque**, como já diz o site: a reserva vale após o pagamento.
4. **Confirmar confere de novo.** Sob trava (`LockService`), para duas confirmações não venderem a mesma unidade. Se não houver estoque, a confirmação é recusada e o painel mostra o conflito.
5. **Devolução é automática.** Como o cálculo é por data, o brinquedo volta no dia seguinte. A rotina de 6 horas deixa de existir.
6. **Status:** `novo -> em contato -> confirmado -> concluído`. `Cancelado` pode vir de qualquer um antes de concluído e libera o estoque. Pedido não é apagado pelo painel.
7. **Datas:** a partir de amanhã e até 12 meses. O dono pode bloquear um dia inteiro ou um brinquedo em um dia, com motivo interno.
8. **Quantidade:** de 1 até o disponível na data. Trocar a data revalida o pedido e avisa o que mudou.
9. **Frete:** incluso na cidade. Fora dela, o site informa que pode haver taxa, a combinar.
10. **Envio repetido não duplica:** cada tentativa leva uma chave única.
11. **Sucesso só depois da resposta do servidor.** Em caso de falha, os dados continuam na tela e o WhatsApp é oferecido com o pedido pronto, para não perder a venda.
12. **Aviso ao dono:** e-mail a cada pedido novo, com link para o painel.

### Brinquedos (cadastro livre)

13. **Nada fixo no código.** Nome, preço, estoque, manutenção, foto e ordem vêm do cadastro. O enum de tipos do sistema antigo deixa de existir.
14. **Preço novo vale para pedidos novos.** Pedidos existentes mantêm o preço gravado.
15. **Estoque muda por ajuste**, com motivo (compra, perda, correção), e fica no histórico. Não fica negativo.
16. **Manutenção** tira unidades da disponibilidade sem mexer no estoque total.
17. **Conflito é avisado:** se reduzir estoque ou pôr em manutenção deixar um pedido confirmado sem brinquedo, o painel lista os pedidos afetados antes de salvar.
18. **Brinquedo com histórico não é apagado**, é ocultado. Assim o financeiro não perde dados.

### Financeiro

19. **Recebido:** soma dos pagamentos registrados, na data em que entraram. Aceita sinal e parcelas.
20. **A receber:** total dos pedidos confirmados ou concluídos menos o que já foi pago neles.
21. **Previsto:** pedidos novos e em contato. Aparece separado, porque ainda não é venda.
22. **Despesas:** lançadas pelo dono, com data, categoria (combustível, manutenção, ajudante, compra de brinquedo, outros) e, se quiser, o brinquedo.
23. **Lucro do mês = recebido - despesas.** É visão de caixa, não apuração contábil nem de impostos.
24. **Cancelamento** não apaga pagamento. A devolução é lançada como estorno e reduz o recebido.
25. **Valores são guardados em centavos**, para não haver erro de arredondamento.
26. **Confirmar sem pagamento é permitido, mas avisado.** O painel pede o valor recebido e, se for zero, exige confirmar a exceção.
27. **Taxa ou desconto** pode ser somado ao pedido em aberto, com motivo. Cobre a entrega fora da cidade.
28. **Pedido por telefone** é lançado pelo dono no painel e segue as mesmas regras de estoque.

## 5. Planilha

Uma planilha só, com abas separadas para operação e administração. Duas planilhas exigiriam manter os dados iguais nos dois lugares, e a trava contra venda dupla ficaria mais frágil. O dono usa o painel no dia a dia; a planilha é o banco e serve de consulta.

| Aba | Colunas |
|---|---|
| `Brinquedos` | id, nome, descricao, idade, preco_centavos, estoque_total, em_manutencao, foto_id, situacao (publicado, em_breve ou oculto), ordem |
| `Pedidos` | id, protocolo, criado_em, data_evento, nome, telefone, email, bairro, mensagem, total_centavos, ajuste_centavos, ajuste_motivo, status, origem, chave_envio, consentimento_em |
| `Itens` | pedido_id, brinquedo_id, nome, quantidade, preco_centavos |
| `Bloqueios` | id, data, brinquedo_id (vazio = dia todo), motivo |
| `Pagamentos` | id, pedido_id, data, tipo (recebimento ou estorno), forma, valor_centavos |
| `Despesas` | id, data, categoria, descricao, brinquedo_id, valor_centavos |
| `AjustesEstoque` | id, brinquedo_id, quando, variacao, motivo |
| `Config` | chave, valor (sem segredos) |
| `Fotos` | id, mime e partes da imagem. Ficam na planilha para o script não precisar de acesso ao Drive. |
| `Auditoria` | quando, acao, alvo, resultado |

O menu **Castro Brinquedos** da planilha cria abas, cabeçalhos, e formatos. Senhas e chaves **nunca ficam na planilha**; ficam em Script Properties.

## 6. API

| Método | Rota | Acesso |
|---|---|---|
| GET | `/api/catalogo` | público, com cache |
| GET | `/api/disponibilidade?mes=AAAA-MM` | público; devolve só quantidades |
| POST | `/api/pedidos` | público, com limite |
| GET | `/api/foto/:id` | público; só fotos cadastradas |
| POST | `/api/painel/entrar` e `/sair` | dono |
| GET/PATCH | `/api/painel/pedidos` | dono |
| GET/POST/PATCH | `/api/painel/brinquedos` | dono |
| GET/POST/DELETE | `/api/painel/bloqueios` | dono |
| GET/POST | `/api/painel/pagamentos` | dono |
| GET/POST/PATCH/DELETE | `/api/painel/despesas` | dono |
| GET | `/api/painel/financeiro?mes=AAAA-MM` | dono |
| GET/PATCH | `/api/painel/ajustes` | dono |

Nenhuma rota pública devolve dado de cliente.

## 7. Segurança

| Risco | Controle |
|---|---|
| Chamar o Apps Script direto | Toda chamada leva assinatura HMAC com horário e código de uso único. Sem assinatura válida, é recusada. |
| Roubo de sessão | Cookie `HttpOnly`, `Secure`, `SameSite=Strict`. No servidor fica só o hash do token. Expira em 8 horas. |
| Senha vazada ou testada em massa | PBKDF2-SHA256 com sal, mínimo de 12 caracteres e bloqueio temporário após 5 erros. |
| Requisição forjada (CSRF) | `SameSite=Strict` e conferência de `Origin` em toda escrita. |
| Fórmula maliciosa na planilha | Texto iniciado por `=`, `+`, `-` ou `@` é neutralizado e as colunas são formatadas como texto. |
| Preço ou estoque adulterado | Cálculo e validação só no servidor. Campo desconhecido é recusado. |
| Spam de pedidos | Campo armadilha, limite por IP e por telefone e teto diário. |
| XSS | Sem `v-html`. CSP sem `unsafe-inline` nem `unsafe-eval` em scripts. |
| Upload malicioso | Só JPEG, PNG ou WebP, conferido pelo conteúdo, com limite de tamanho e reprocessado no navegador. |
| Vazamento em erro ou log | Mensagem genérica para fora. Auditoria sem telefone nem e-mail. |

**Cabeçalhos:** conjunto A+ com CSP `default-src 'self'` e `connect-src 'self'`, possível porque tudo fica no mesmo domínio. Primeiro em modo de relatório; definitivo depois de zerar violações e com aprovação.

**Responsabilidade do dono:** verificação em duas etapas na conta Google e planilha sem compartilhamento por link. Quem acessa essa conta acessa tudo.

**LGPD:** coleta só o necessário para o orçamento, com aviso no formulário. Proposta: anonimizar pedidos não confirmados após 12 meses. A política citará apenas Google e a hospedagem. Sem rastreamento e, portanto, sem banner de cookies.

## 8. Ordem de execução

1. ~~Aprovação deste escopo e da direção de arte.~~ Feito.
2. Home pronta em celular e desktop, com antes e depois. **Pausa para aprovação.**
3. Apps Script, planilha e `/api`, com testes das regras da seção 4.
4. Orçamento, pedido enviado e privacidade.
5. Painel.
6. Cabeçalhos, Playwright em todas as telas e Lighthouse.
7. Guia de instalação para publicar na conta do dono.

`Back/`, `Front/` e `LandingPage/` só saem do repositório no fim, com aprovação. O histórico permanece no Git.

## 9. Pendências

**Do dono da empresa**
- Preço e quantidade de cada brinquedo: ele mesmo cadastra no painel. Até lá, a prévia usa valores marcados como exemplo.
- Os depoimentos de Maria Silva, João Pereira e Carla Mendes são de clientes reais? Sem confirmação, não entram.
- "Com operador incluso" aparece até em pebolim e fliperama. Em quais é verdade?
- Quais brinquedos ainda sem foto já podem ser alugados?
- Bairros e cidades atendidos sem taxa.
- O e-mail `contato@castrobrinquedos.com.br` está ativo?
- CNPJ ou nome do responsável, para a política de privacidade.
- Um inflável pode sair duas vezes no mesmo dia? O código antigo deixou essa dúvida anotada. Até a resposta, vale uma locação por dia.
