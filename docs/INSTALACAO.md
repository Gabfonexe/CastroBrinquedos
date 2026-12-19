# Como colocar no ar

Faça na conta Google **do dono da empresa**, porque os dados ficam nela. Antes de começar, ative a verificação em duas etapas nessa conta.

## 1. Planilha e Apps Script

1. Crie uma planilha em branco no Google Sheets, por exemplo "Castro Brinquedos". Não compartilhe por link.
2. Na planilha, abra **Extensões > Apps Script**. Em **Configurações do projeto**, copie o **ID do script**.
3. Ative a API do Apps Script em <https://script.google.com/home/usersettings>.
4. No computador, dentro de `apps-script/`:
   ```
   copy .clasp.json.exemplo .clasp.json
   npx @google/clasp login
   npx @google/clasp push
   ```
   Antes do `push`, cole o ID do script no `.clasp.json`. Confirme quando ele perguntar se deve trocar o manifesto.
5. Recarregue a planilha. Aparece o menu **Castro Brinquedos**. Use na ordem:
   1. **Instalar ou atualizar abas**. O Google pede autorização na primeira vez. Como o script é seu e não foi verificado, aparece um aviso: siga em "Avançado".
   2. **Definir senha do painel**.
   3. **Gerar chave da API**. Copie a chave: ela só aparece uma vez.
6. No editor do Apps Script: **Implantar > Nova implantação > App da Web**. Executar como **Eu**; acesso para **Qualquer pessoa**. Copie o endereço que termina em `/exec`.

"Qualquer pessoa" é necessário para o site alcançar o script. Quem chamar sem a chave é recusado.

## 2. Cloudflare Pages

1. Crie a conta em <https://dash.cloudflare.com> e confira nos termos se o plano atende ao uso comercial.
2. **Workers & Pages > Create > Pages > Connect to Git** e escolha o repositório.
3. Configure:
   - Branch de produção: `main`
   - Root directory: `site`
   - Build command: `npm run build`
   - Output directory: `dist`
4. Em **Settings > Variables and Secrets**, crie como **Secret**, em Production e em Preview:
   - `GAS_URL`: o endereço `/exec`
   - `GAS_SEGREDO`: a chave gerada na planilha
5. Publique de novo para as variáveis valerem.

Com as mesmas variáveis, a prévia usa a planilha real. Para testar sem misturar dados, crie uma segunda planilha e use as chaves dela em Preview.

## 3. Conferir

1. Na planilha, menu **Informar endereço do site**.
2. Entre em `/painel`, informe preço e estoque dos brinquedos e mude a situação para "No site".
3. Faça um pedido de teste, veja se o e-mail chegou, confirme e depois cancele.
4. Abra o console do navegador (F12) nas páginas e procure por "Content Security Policy". Sem nenhuma ocorrência, troque em `site/public/_headers` o nome `Content-Security-Policy-Report-Only` por `Content-Security-Policy` e acrescente `; upgrade-insecure-requests` no fim.
5. Teste o endereço em <https://securityheaders.com>. A meta é A+.

## No dia a dia

- **Mudou o código do Apps Script?** `npx @google/clasp push` e depois **Implantar > Gerenciar implantações > Editar > Nova versão**. Só o `push` não atualiza o que está no ar. Não crie outra implantação, porque o endereço mudaria.
- **Esqueceu a senha?** Defina outra pelo menu da planilha.
- **A chave vazou?** Gere outra pelo menu e atualize `GAS_SEGREDO`.
- **Apagou algo sem querer?** Na planilha, **Arquivo > Histórico de versões**.
- Evite editar as abas à mão. Use o painel, que confere as regras.
