const FUSO = 'America/Sao_Paulo'
const hojeIso = () => Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd')
const agoraIso = () => Utilities.formatDate(new Date(), FUSO, "yyyy-MM-dd'T'HH:mm:ss")

// livre: sem login. escreve: roda sob trava, uma de cada vez.
// É função porque os arquivos carregam em ordem e os outros ainda não existem aqui.
const acoes = () => ({
  'catalogo': { livre: true, fn: verCatalogo },
  'disponibilidade': { livre: true, fn: verDisponibilidade },
  'foto': { livre: true, fn: verFoto },
  'pedidos.enviar': { livre: true, escreve: true, fn: enviarPedido },
  'entrar': { livre: true, fn: entrar },
  'sair': { livre: true, fn: sair },

  'pedidos.listar': { fn: listarPedidos },
  'pedidos.criar': { escreve: true, fn: criarPedidoPeloPainel },
  'pedidos.status': { escreve: true, fn: mudarStatus },
  'pedidos.ajuste': { escreve: true, fn: ajustarValor },
  'pagamentos.criar': { escreve: true, fn: registrarPagamento },
  'brinquedos.listar': { fn: listarBrinquedos },
  'brinquedos.salvar': { escreve: true, fn: salvarBrinquedo },
  'brinquedos.estoque': { escreve: true, fn: ajustarEstoque },
  'brinquedos.foto': { escreve: true, fn: salvarFoto },
  'bloqueios.listar': { fn: listarBloqueios },
  'bloqueios.criar': { escreve: true, fn: criarBloqueio },
  'bloqueios.apagar': { escreve: true, fn: apagarBloqueio },
  'despesas.listar': { fn: listarDespesas },
  'despesas.salvar': { escreve: true, fn: salvarDespesa },
  'despesas.apagar': { escreve: true, fn: apagarDespesa },
  'financeiro': { fn: verFinanceiro },
  'ajustes.ler': { fn: lerAjustes },
  'ajustes.salvar': { escreve: true, fn: salvarAjustes },
  'senha.trocar': { escreve: true, fn: trocarSenha },
})

function doGet() {
  return ContentService.createTextOutput('Castro Brinquedos')
}

function doPost(e) {
  const resposta = processar(e && e.postData && e.postData.contents)
  return ContentService.createTextOutput(JSON.stringify(resposta)).setMimeType(ContentService.MimeType.JSON)
}

function processar(texto) {
  let acao = ''
  try {
    const corpo = abrirEnvelope(texto)
    const tabela = acoes()
    const rota = Object.prototype.hasOwnProperty.call(tabela, corpo.acao) ? tabela[corpo.acao] : null
    if (!rota) throw new ErroApi('NAO_ENCONTRADO', 'Ação desconhecida.')
    acao = corpo.acao
    const ctx = { ip: String(corpo.ip || ''), sessao: corpo.sessao }
    if (!rota.livre) exigirSessao(ctx.sessao)
    const executar = () => rota.fn(corpo.dados || {}, ctx)
    return { ok: true, dados: (rota.escreve ? comTrava(executar) : executar()) || {} }
  } catch (erro) {
    if (erro instanceof ErroApi) return { ok: false, codigo: erro.codigo, mensagem: erro.message, detalhes: erro.detalhes }
    console.error(acao + ': ' + (erro && erro.stack))
    return { ok: false, codigo: 'INTERNO', mensagem: 'Algo falhou do nosso lado. Tente de novo.' }
  }
}

function comTrava(fn) {
  const trava = LockService.getScriptLock()
  if (!trava.tryLock(15000)) throw new ErroApi('OCUPADO', 'Muita gente ao mesmo tempo. Tente de novo.')
  try {
    const r = fn()
    SpreadsheetApp.flush() // grava antes de liberar a próxima
    return r
  } finally {
    trava.releaseLock()
  }
}

// Sem nome, telefone ou e-mail: só o que foi feito e em qual registro.
function auditar(acao, alvo, resultado) {
  inserir('Auditoria', { quando: agoraIso(), acao, alvo, resultado: resultado || 'ok' })
}

function entrar(dados, ctx) {
  const { senha } = validar(dados, { senha: (v) => v })
  conferirSenhaComLimite(senha, ctx.ip)
  return { token: abrirSessao() }
}

function sair(dados, ctx) {
  if (ctx.sessao) fecharSessao(ctx.sessao)
}

function trocarSenha(dados, ctx) {
  const d = validar(dados, { atual: (v) => v, nova: (v) => v })
  conferirSenhaComLimite(d.atual, ctx.ip)
  gravarSenha(d.nova)
  auditar('senha.trocar', 'painel')
  return { token: abrirSessao() }
}
