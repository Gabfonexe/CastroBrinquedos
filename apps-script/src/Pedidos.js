// Pedidos no painel. Tudo aqui exige sessão (ver acoes em Api.js).
const ABERTOS = ['novo', 'em_contato', 'confirmado']

function listarPedidos(dados) {
  const { mes } = validar(dados, { mes: (v) => (v ? campo.mes()(v) : '') })
  const itens = ler('Itens')
  const pagamentos = ler('Pagamentos')
  const pago = pagoPorPedido(pagamentos)
  return {
    hoje: hojeIso(),
    pedidos: ler('Pedidos')
      .filter((p) => (mes ? p.data_evento.slice(0, 7) === mes : ABERTOS.includes(p.status)))
      .sort((a, b) => a.data_evento.localeCompare(b.data_evento) || a.criado_em.localeCompare(b.criado_em))
      .map((p) => ({
        id: p.id, protocolo: p.protocolo, criadoEm: p.criado_em, data: p.data_evento, status: p.status, origem: p.origem,
        nome: p.nome, telefone: p.telefone, email: p.email, bairro: p.bairro, mensagem: p.mensagem,
        itensCentavos: p.total_centavos, ajusteCentavos: p.ajuste_centavos, ajusteMotivo: p.ajuste_motivo,
        totalCentavos: totalDevido(p), pagoCentavos: pago[p.id] || 0,
        itens: itens.filter((i) => i.pedido_id === p.id).map((i) => ({ nome: i.nome, quantidade: i.quantidade, precoCentavos: i.preco_centavos })),
        pagamentos: pagamentos.filter((x) => x.pedido_id === p.id).map((x) => ({ data: x.data, tipo: x.tipo, forma: x.forma, valorCentavos: x.valor_centavos })),
      })),
  }
}

function criarPedidoPeloPainel(dados) {
  const d = validar(dados, esquemaPedido())
  if (d.data < hojeIso()) invalido('A data já passou.')
  const p = gravarPedido(d, { origem: 'painel' })
  auditar('pedidos.criar', p.protocolo)
  return { protocolo: p.protocolo }
}

function mudarStatus(dados) {
  const d = validar(dados, {
    id: campo.id('Pedido'),
    status: campo.opcao('Status', Object.keys(PROXIMOS)),
    recebidoCentavos: (v) => (v ? campo.dinheiro('Valor recebido')(v) : 0),
    forma: (v) => (v ? campo.opcao('Forma de pagamento', FORMAS)(v) : ''),
    semPagamento: campo.simNao(),
  })
  const p = achar('Pedidos', d.id)
  if (!PROXIMOS[p.status].includes(d.status)) throw new ErroApi('CONFLITO', 'O pedido mudou de situação. Atualize a tela.')
  const hoje = hojeIso()
  if (d.recebidoCentavos && d.status !== 'confirmado') invalido('Registre o pagamento separado.')
  if (d.status === 'concluido' && p.data_evento > hoje) invalido('A festa ainda não aconteceu.')

  if (d.status === 'confirmado') {
    if (p.data_evento < hoje) invalido('A data deste pedido já passou.')
    conferirEstoqueDoPedido(p)
    const jaPago = pagoPorPedido(ler('Pagamentos'))[p.id] || 0
    if (!jaPago && !d.recebidoCentavos && !d.semPagamento && totalDevido(p) > 0) {
      throw new ErroApi('SEM_PAGAMENTO', 'Nenhum pagamento registrado. Confirme a exceção para reservar mesmo assim.')
    }
    if (d.recebidoCentavos) lancarPagamento(p, { tipo: 'recebimento', forma: d.forma, valorCentavos: d.recebidoCentavos, data: hoje })
  }
  atualizar('Pedidos', { ...p, status: d.status })
  auditar('pedidos.status', p.protocolo, d.status + (d.status === 'confirmado' && d.semPagamento ? ' sem pagamento' : ''))
}

// Outra reserva pode ter sido confirmada depois que este pedido chegou.
function conferirEstoqueDoPedido(p) {
  const itens = ler('Itens')
  const ocupacao = mapaOcupacao(ler('Pedidos'), itens)
  const bloqueios = ler('Bloqueios')
  const brinquedos = ler('Brinquedos')
  const faltam = itens.filter((i) => i.pedido_id === p.id).filter((i) => {
    const b = brinquedos.find((x) => x.id === i.brinquedo_id)
    return !b || livresNaData(b, p.data_evento, ocupacao, bloqueios) < i.quantidade
  })
  if (faltam.length) throw new ErroApi('CONFLITO', 'Sem estoque nessa data: ' + faltam.map((i) => i.nome).join(', ') + '.')
}

// Taxa de entrega fora da cidade (positivo) ou desconto (negativo).
function ajustarValor(dados) {
  const d = validar(dados, {
    id: campo.id('Pedido'),
    ajusteCentavos: campo.inteiro('Ajuste', -10000000, 10000000),
    motivo: campo.texto('Motivo', { max: 80 }),
  })
  const p = achar('Pedidos', d.id)
  if (!ABERTOS.includes(p.status)) invalido('Este pedido já foi encerrado.')
  if (d.ajusteCentavos && !d.motivo) invalido('Diga o motivo da taxa ou do desconto.')
  const total = p.total_centavos + d.ajusteCentavos
  if (total < (pagoPorPedido(ler('Pagamentos'))[p.id] || 0)) invalido('O total ficaria menor do que já foi pago.')
  atualizar('Pedidos', { ...p, ajuste_centavos: d.ajusteCentavos, ajuste_motivo: d.motivo })
  auditar('pedidos.ajuste', p.protocolo, 'centavos: ' + d.ajusteCentavos)
}

function registrarPagamento(dados) {
  const d = validar(dados, {
    pedidoId: campo.id('Pedido'),
    tipo: campo.opcao('Tipo', ['recebimento', 'estorno']),
    forma: campo.opcao('Forma de pagamento', FORMAS),
    valorCentavos: campo.dinheiro('Valor'),
    data: campo.data('Data'),
  })
  const p = achar('Pedidos', d.pedidoId)
  if (d.tipo === 'recebimento' && p.status === 'cancelado') invalido('O pedido está cancelado.')
  lancarPagamento(p, d)
  auditar('pagamentos.criar', p.protocolo, d.tipo + ' ' + d.valorCentavos)
}

function lancarPagamento(p, d) {
  if (!d.forma) invalido('Escolha a forma de pagamento.')
  if (d.data > hojeIso()) invalido('A data do pagamento não pode ser no futuro.')
  const pago = pagoPorPedido(ler('Pagamentos'))[p.id] || 0
  if (d.tipo === 'recebimento' && d.valorCentavos > totalDevido(p) - pago) invalido('O valor é maior do que falta pagar.')
  if (d.tipo === 'estorno' && d.valorCentavos > pago) invalido('O estorno é maior do que foi pago.')
  inserir('Pagamentos', { id: Utilities.getUuid(), pedido_id: p.id, data: d.data, tipo: d.tipo, forma: d.forma, valor_centavos: d.valorCentavos })
}
