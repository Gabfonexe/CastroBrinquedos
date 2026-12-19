// Menu que aparece na planilha. É por aqui que o dono instala e troca a senha.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Castro Brinquedos')
    .addItem('1. Instalar ou atualizar abas', 'instalar')
    .addItem('2. Definir senha do painel', 'definirSenha')
    .addItem('3. Gerar chave da API', 'gerarChaveApi')
    .addItem('4. Informar endereço do site', 'informarSite')
    .addToUi()
}

// Pode rodar de novo sem perder dados: só cria o que falta.
function instalar() {
  prepararAbas()
  if (!ler('Config').some((l) => l.chave === 'email_aviso')) gravarConfig({ ...CONFIG_PADRAO, email_aviso: Session.getEffectiveUser().getEmail() })
  cadastroInicial()
  if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === 'anonimizarAntigos')) {
    ScriptApp.newTrigger('anonimizarAntigos').timeBased().onMonthDay(1).atHour(4).create()
  }
  SpreadsheetApp.getActiveSpreadsheet().toast('Abas prontas.')
}

function prepararAbas() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet()
  Object.entries(ABAS).forEach(([nome, colunas]) => {
    let f = planilha.getSheetByName(nome)
    if (!f) f = planilha.insertSheet(nome)
    const campos = Object.entries(colunas)
    f.getRange(1, 1, 1, campos.length).setValues([campos.map(([c]) => c)])
    f.setFrozenRows(1)
    campos.forEach(([, tipo], i) => f.getRange(2, i + 1, f.getMaxRows() - 1, 1).setNumberFormat(tipo === 'int' ? '0' : '@'))
  })
}

function perguntar(titulo, texto) {
  const ui = SpreadsheetApp.getUi()
  const r = ui.prompt(titulo, texto, ui.ButtonSet.OK_CANCEL)
  return r.getSelectedButton() === ui.Button.OK ? r.getResponseText() : null
}

function definirSenha() {
  const senha = perguntar('Senha do painel', 'De 12 a 64 caracteres. Ela não fica gravada na planilha.')
  if (senha === null) return
  try {
    gravarSenha(senha)
    SpreadsheetApp.getUi().alert('Senha definida.')
  } catch (e) {
    SpreadsheetApp.getUi().alert(e.message)
  }
}

function gerarChaveApi() {
  const ui = SpreadsheetApp.getUi()
  if (propriedades().getProperty('API_SEGREDO')
    && ui.alert('Já existe uma chave. Gerar outra derruba o site até você atualizar o Cloudflare. Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return
  const chave = segredoNovo()
  propriedades().setProperty('API_SEGREDO', chave)
  ui.alert('Copie para GAS_SEGREDO no Cloudflare. Ela não aparece de novo:\n\n' + chave)
}

function informarSite() {
  const url = perguntar('Endereço do site', 'Exemplo: https://castrobrinquedos.com.br')
  if (url === null) return
  if (!/^https:\/\/[\w.-]+$/.test(url.trim())) { SpreadsheetApp.getUi().alert('Use https:// e não coloque barra no fim.'); return }
  gravarConfig({ url_site: url.trim() })
}

// LGPD: pedido que não virou locação perde os dados pessoais depois de 12 meses.
function anonimizarAntigos() {
  comTrava(() => {
    const limite = somarDiasIso(hojeIso(), -365)
    const pagos = new Set(ler('Pagamentos').map((x) => x.pedido_id))
    let n = 0
    ler('Pedidos').forEach((p) => {
      if (OCUPA_ESTOQUE.includes(p.status) || pagos.has(p.id) || p.criado_em.slice(0, 10) > limite || p.nome === 'Anonimizado') return
      atualizar('Pedidos', { ...p, nome: 'Anonimizado', telefone: '', email: '', bairro: '', mensagem: '' })
      n++
    })
    if (n) auditar('anonimizar', 'pedidos', String(n))
  })
}

// Primeira vez: deixa os brinquedos já conhecidos no cadastro, sem preço e fora do site.
// O dono só informa preço e estoque e publica.
function cadastroInicial() {
  if (ler('Brinquedos').length) return
  const comFoto = [
    ['Tobogã inflável', 'A partir de 5 anos', 'toboga'],
    ['Pula-pula médio', 'De 3 a 10 anos', 'pula-pula-medio'],
    ['Casa de bolinhas pequena', 'De 2 a 8 anos', 'casa-bolinha-pequena'],
    ['Pula-pula grande', 'Todas as idades', 'pula-pula-grande'],
    ['Casa de bolinhas grande', 'De 2 a 8 anos', 'casa-bolinha-grande'],
  ]
  const semFoto = ['Futebol de sabão', 'Guerra de cotonete', 'Castelinho inflável', 'Touro mecânico', 'Pebolim', 'Fliperama', 'Máquina de algodão-doce']
  const linha = (nome, idade, foto, situacao, ordem) => ({ id: Utilities.getUuid(), nome, idade, foto_id: foto && 'local:' + foto, situacao, ordem })
  inserir('Brinquedos',
    ...comFoto.map(([n, i, f], k) => linha(n, i, f, 'oculto', k + 1)),
    ...semFoto.map((n, k) => linha(n, '', '', 'em_breve', comFoto.length + k + 1)))
}
