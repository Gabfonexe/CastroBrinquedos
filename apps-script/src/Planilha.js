// Acesso à planilha. Cada aba é uma tabela; a primeira linha é o cabeçalho.
const PARTES_FOTO = 8

const ABAS = {
  Brinquedos: { id: 'txt', nome: 'txt', descricao: 'txt', idade: 'txt', preco_centavos: 'int', estoque_total: 'int', em_manutencao: 'int', foto_id: 'txt', situacao: 'txt', ordem: 'int' },
  Pedidos: { id: 'txt', protocolo: 'txt', criado_em: 'txt', data_evento: 'txt', nome: 'txt', telefone: 'txt', email: 'txt', bairro: 'txt', mensagem: 'txt', total_centavos: 'int', ajuste_centavos: 'int', ajuste_motivo: 'txt', status: 'txt', origem: 'txt', chave_envio: 'txt', consentimento_em: 'txt' },
  Itens: { pedido_id: 'txt', brinquedo_id: 'txt', nome: 'txt', quantidade: 'int', preco_centavos: 'int' },
  Bloqueios: { id: 'txt', data: 'txt', brinquedo_id: 'txt', motivo: 'txt' },
  Pagamentos: { id: 'txt', pedido_id: 'txt', data: 'txt', tipo: 'txt', forma: 'txt', valor_centavos: 'int' },
  Despesas: { id: 'txt', data: 'txt', categoria: 'txt', descricao: 'txt', brinquedo_id: 'txt', valor_centavos: 'int' },
  AjustesEstoque: { id: 'txt', brinquedo_id: 'txt', quando: 'txt', variacao: 'int', motivo: 'txt' },
  Config: { chave: 'txt', valor: 'txt' },
  Fotos: { id: 'txt', mime: 'txt', p1: 'txt', p2: 'txt', p3: 'txt', p4: 'txt', p5: 'txt', p6: 'txt', p7: 'txt', p8: 'txt' },
  Auditoria: { quando: 'txt', acao: 'txt', alvo: 'txt', resultado: 'txt' },
}

function folha(aba) {
  const f = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(aba)
  if (!f) throw new Error('Aba ausente: ' + aba + '. Rode a instalação.')
  return f
}

// Apóstrofo na frente obriga a planilha a tratar o valor como texto, nunca como fórmula.
function textoSeguro(v) {
  const s = v === null || v === undefined ? '' : String(v)
  return /^[=+\-@'\t\r\n]/.test(s) ? "'" + s : s
}

function paraLinha(aba, obj) {
  return Object.entries(ABAS[aba]).map(([c, tipo]) => (tipo === 'int' ? Number(obj[c]) || 0 : textoSeguro(obj[c])))
}

function daCelula(valor, tipo) {
  if (tipo === 'int') return Math.round(Number(valor) || 0)
  if (valor instanceof Date) return Utilities.formatDate(valor, FUSO, 'yyyy-MM-dd')
  return String(valor)
}

function ler(aba) {
  const f = folha(aba)
  const ultima = f.getLastRow()
  if (ultima < 2) return []
  const colunas = Object.entries(ABAS[aba])
  return f.getRange(2, 1, ultima - 1, colunas.length).getValues()
    .map((linha, i) => {
      const obj = { _linha: i + 2 }
      colunas.forEach(([c, tipo], j) => { obj[c] = daCelula(linha[j], tipo) })
      return obj
    })
    .filter((o) => o[colunas[0][0]] !== '')
}

function inserir(aba, ...objetos) {
  if (!objetos.length) return
  const f = folha(aba)
  const linhas = objetos.map((o) => paraLinha(aba, o))
  f.getRange(f.getLastRow() + 1, 1, linhas.length, linhas[0].length).setValues(linhas)
}

function atualizar(aba, obj) {
  const linha = paraLinha(aba, obj)
  folha(aba).getRange(obj._linha, 1, 1, linha.length).setValues([linha])
}

function apagar(aba, obj) {
  folha(aba).deleteRow(obj._linha)
}

function achar(aba, id) {
  const obj = ler(aba).find((o) => o.id === id)
  if (!obj) throw new ErroApi('NAO_ENCONTRADO', 'Registro não encontrado.')
  return obj
}

function lerConfig() {
  const c = { ...CONFIG_PADRAO }
  ler('Config').forEach((l) => { if (l.chave in c) c[l.chave] = l.valor })
  return c
}

function gravarConfig(mudancas) {
  const linhas = ler('Config')
  Object.entries(mudancas).forEach(([chave, valor]) => {
    const atual = linhas.find((l) => l.chave === chave)
    if (atual) atualizar('Config', { ...atual, valor })
    else inserir('Config', { chave, valor })
  })
}
