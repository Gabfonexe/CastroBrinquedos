// Despesas e resumo. As contas ficam em Regras.js. Tudo aqui exige sessão.
function listarDespesas(dados) {
  const { mes } = validar(dados, { mes: campo.mes() })
  return {
    despesas: doMes(ler('Despesas'), 'data', mes).sort((a, b) => b.data.localeCompare(a.data))
      .map((x) => ({ id: x.id, data: x.data, categoria: x.categoria, descricao: x.descricao, brinquedoId: x.brinquedo_id, valorCentavos: x.valor_centavos })),
  }
}

function salvarDespesa(dados) {
  const d = validar(dados, {
    id: campo.id('Despesa', { vazio: true }), data: campo.data('Data'), categoria: campo.opcao('Categoria', CATEGORIAS),
    descricao: campo.texto('Descrição', { max: 120 }), brinquedoId: campo.id('Brinquedo', { vazio: true }), valorCentavos: campo.dinheiro('Valor'),
  })
  if (d.brinquedoId) achar('Brinquedos', d.brinquedoId)
  const obj = { id: d.id || Utilities.getUuid(), data: d.data, categoria: d.categoria, descricao: d.descricao, brinquedo_id: d.brinquedoId, valor_centavos: d.valorCentavos }
  if (d.id) atualizar('Despesas', { ...achar('Despesas', d.id), ...obj })
  else inserir('Despesas', obj)
  auditar('despesas.salvar', obj.id, 'centavos: ' + d.valorCentavos)
}

function apagarDespesa(dados) {
  const x = achar('Despesas', validar(dados, { id: campo.id('Despesa') }).id)
  apagar('Despesas', x)
  auditar('despesas.apagar', x.id, 'centavos: ' + x.valor_centavos)
}

function verFinanceiro(dados) {
  const { mes } = validar(dados, { mes: campo.mes() })
  return resumoFinanceiro({
    mes, hoje: hojeIso(), pedidos: ler('Pedidos'), itens: ler('Itens'), pagamentos: ler('Pagamentos'), despesas: ler('Despesas'),
  })
}
