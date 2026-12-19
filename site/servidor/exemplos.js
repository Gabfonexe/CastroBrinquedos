// Dados de EXEMPLO do ambiente local. Nomes, valores e reservas são inventados.
export const SENHA_LOCAL = 'festa-de-exemplo'

const BRINQUEDOS = [
  ['toboga', 'Tobogã inflável', 'A partir de 5 anos', 35000, 1, 'publicado'],
  ['pula-pula-medio', 'Pula-pula médio', 'De 3 a 10 anos', 15000, 2, 'publicado'],
  ['casa-bolinha-pequena', 'Casa de bolinhas pequena', 'De 2 a 8 anos', 15000, 2, 'publicado'],
  ['pula-pula-grande', 'Pula-pula grande', 'Todas as idades', 20000, 1, 'publicado'],
  ['casa-bolinha-grande', 'Casa de bolinhas grande', 'De 2 a 8 anos', 20000, 1, 'publicado'],
  ...['Futebol de sabão', 'Guerra de cotonete', 'Castelinho inflável', 'Touro mecânico', 'Pebolim', 'Fliperama', 'Máquina de algodão-doce']
    .map((n, i) => ['breve-' + i, n, '', 0, 0, 'em_breve']),
]

export function semear(gas) {
  const g = gas.global
  const hoje = g.somarDiasIso(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }), 0)
  const dia = (n) => g.somarDiasIso(hoje, n)
  const sabado = (semanas) => { let d = dia(3); while (new Date(d + 'T12:00Z').getUTCDay() !== 6) d = g.somarDiasIso(d, 1); return g.somarDiasIso(d, semanas * 7) }

  g.gravarSenha(SENHA_LOCAL)
  g.gravarConfig({ exemplo: 'sim', email_aviso: 'dono@exemplo.com' })
  g.inserir('Brinquedos', ...BRINQUEDOS.map(([id, nome, idade, preco, estoque, situacao], i) => ({
    id, nome, descricao: '', idade, preco_centavos: preco, estoque_total: estoque, em_manutencao: 0,
    foto_id: preco ? 'local:' + id : '', situacao, ordem: i + 1,
  })))

  let n = 0
  const pedido = (data, status, nome, itens, pagos = [], criado = dia(-2)) => {
    const id = 'ex-' + ++n
    const linhas = itens.map(([bid, q]) => {
      const b = BRINQUEDOS.find((x) => x[0] === bid)
      return { pedido_id: id, brinquedo_id: bid, nome: b[1], quantidade: q, preco_centavos: b[3] }
    })
    g.inserir('Pedidos', {
      id, protocolo: 'CB-EX' + String(n).padStart(4, '0'), criado_em: criado + 'T10:00:00', data_evento: data, nome,
      telefone: '2190000' + String(1000 + n), email: '', bairro: 'Centro, Nova Iguaçu', mensagem: '',
      total_centavos: linhas.reduce((s, l) => s + l.quantidade * l.preco_centavos, 0), ajuste_centavos: 0, status, origem: 'site',
    })
    g.inserir('Itens', ...linhas)
    pagos.forEach(([quando, valor, forma = 'pix'], i) => g.inserir('Pagamentos', { id: `${id}-${i}`, pedido_id: id, data: quando, tipo: 'recebimento', forma, valor_centavos: valor }))
  }
  pedido(sabado(0), 'confirmado', 'Cliente Exemplo 1', [['toboga', 1], ['pula-pula-medio', 1]], [[dia(-1), 25000]])
  pedido(hoje, 'confirmado', 'Cliente Exemplo 2', [['casa-bolinha-pequena', 1]], [[dia(0), 15000]])
  pedido(sabado(1), 'novo', 'Cliente Exemplo 3', [['pula-pula-grande', 1], ['casa-bolinha-grande', 1]], [], hoje)
  pedido(sabado(2), 'em_contato', 'Cliente Exemplo 4', [['toboga', 1]])
  for (let m = 1; m <= 5; m++) {
    const mes = g.somarMesesIso(hoje.slice(0, 7), -m)
    for (let i = 0; i <= (m * 3) % 4 + 1; i++) {
      const b = BRINQUEDOS[(m + i) % 5]
      pedido(`${mes}-${String(5 + i * 6).padStart(2, '0')}`, 'concluido', 'Cliente Exemplo', [[b[0], 1]], [[`${mes}-04`, b[3]]], `${mes}-01`)
    }
    g.inserir('Despesas', { id: 'desp-' + m, data: `${mes}-10`, categoria: m % 2 ? 'combustivel' : 'ajudante', descricao: '', valor_centavos: 9000 + m * 2500 })
  }
  g.inserir('Despesas', { id: 'desp-0', data: hoje, categoria: 'combustivel', descricao: 'Entregas da semana', valor_centavos: 8000 })
}
