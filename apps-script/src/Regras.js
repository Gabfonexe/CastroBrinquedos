// Regras de negócio puras: não leem a planilha nem chamam o Google.
const SITUACOES = ['publicado', 'em_breve', 'oculto']
const FORMAS = ['pix', 'transferencia', 'cartao', 'dinheiro']
const CATEGORIAS = ['combustivel', 'manutencao', 'ajudante', 'compra', 'outros']
const OCUPA_ESTOQUE = ['confirmado', 'concluido']
const PROXIMOS = {
  novo: ['em_contato', 'confirmado', 'cancelado'],
  em_contato: ['confirmado', 'cancelado'],
  confirmado: ['concluido', 'cancelado'],
  concluido: [],
  cancelado: [],
}

function somarDiasIso(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10)
}

function somarMesesIso(mes, n) {
  const [a, m] = mes.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7)
}

// { 'AAAA-MM-DD': { idBrinquedo: quantidade } } só com pedidos que ocupam estoque.
function mapaOcupacao(pedidos, itens) {
  const dataDoPedido = {}
  pedidos.forEach((p) => { if (OCUPA_ESTOQUE.includes(p.status)) dataDoPedido[p.id] = p.data_evento })
  const mapa = {}
  itens.forEach((i) => {
    const data = dataDoPedido[i.pedido_id]
    if (!data) return
    mapa[data] = mapa[data] || {}
    mapa[data][i.brinquedo_id] = (mapa[data][i.brinquedo_id] || 0) + i.quantidade
  })
  return mapa
}

const capacidade = (b) => Math.max(0, b.estoque_total - b.em_manutencao)

function livresNaData(b, data, ocupacao, bloqueios) {
  const bloqueado = bloqueios.some((x) => x.data === data && (!x.brinquedo_id || x.brinquedo_id === b.id))
  if (bloqueado) return 0
  return Math.max(0, capacidade(b) - ((ocupacao[data] || {})[b.id] || 0))
}

// Datas futuras em que os pedidos confirmados passariam da nova capacidade.
function datasEmConflito(b, ocupacao, hoje) {
  return Object.keys(ocupacao)
    .filter((d) => d >= hoje && (ocupacao[d][b.id] || 0) > capacidade(b))
    .sort()
}

const totalDevido = (p) => p.total_centavos + p.ajuste_centavos

function pagoPorPedido(pagamentos) {
  const pago = {}
  pagamentos.forEach((x) => {
    pago[x.pedido_id] = (pago[x.pedido_id] || 0) + (x.tipo === 'estorno' ? -x.valor_centavos : x.valor_centavos)
  })
  return pago
}

const doMes = (lista, campo, mes) => lista.filter((x) => x[campo].slice(0, 7) === mes)
const somar = (lista, f) => lista.reduce((s, x) => s + f(x), 0)

function caixaDoMes(mes, pagamentos, despesas) {
  const recebido = somar(doMes(pagamentos, 'data', mes), (x) => (x.tipo === 'estorno' ? -x.valor_centavos : x.valor_centavos))
  const gasto = somar(doMes(despesas, 'data', mes), (x) => x.valor_centavos)
  return { mes, recebido, despesas: gasto, lucro: recebido - gasto }
}

function resumoFinanceiro({ mes, hoje, pedidos, itens, pagamentos, despesas }) {
  const pago = pagoPorPedido(pagamentos)
  const aReceber = pedidos
    .filter((p) => OCUPA_ESTOQUE.includes(p.status))
    .map((p) => ({ id: p.id, protocolo: p.protocolo, nome: p.nome, data_evento: p.data_evento, falta: totalDevido(p) - (pago[p.id] || 0) }))
    .filter((p) => p.falta > 0)
    .sort((a, b) => a.data_evento.localeCompare(b.data_evento))
  const previsto = somar(
    pedidos.filter((p) => ['novo', 'em_contato'].includes(p.status) && p.data_evento >= hoje),
    (p) => totalDevido(p) - (pago[p.id] || 0),
  )
  const contam = new Set(doMes(pedidos, 'data_evento', mes).filter((p) => OCUPA_ESTOQUE.includes(p.status)).map((p) => p.id))
  const porBrinquedo = {}
  itens.filter((i) => contam.has(i.pedido_id)).forEach((i) => {
    const r = porBrinquedo[i.brinquedo_id] = porBrinquedo[i.brinquedo_id] || { nome: i.nome, vezes: 0, valor: 0 }
    r.vezes += i.quantidade
    r.valor += i.quantidade * i.preco_centavos
  })
  return {
    ...caixaDoMes(mes, pagamentos, despesas),
    aReceber: { total: somar(aReceber, (p) => p.falta), pedidos: aReceber },
    previsto,
    meses: [-5, -4, -3, -2, -1, 0].map((n) => caixaDoMes(somarMesesIso(mes, n), pagamentos, despesas)),
    ranking: Object.values(porBrinquedo).sort((a, b) => b.valor - a.valor),
  }
}
