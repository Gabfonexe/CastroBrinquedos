// Brinquedos, bloqueios de data e ajustes do site. Tudo aqui exige sessão.
function listarBrinquedos() {
  return {
    brinquedos: ordenados(ler('Brinquedos')).map((b) => ({
      id: b.id, nome: b.nome, descricao: b.descricao, idade: b.idade, precoCentavos: b.preco_centavos,
      estoqueTotal: b.estoque_total, emManutencao: b.em_manutencao, foto: b.foto_id, situacao: b.situacao, ordem: b.ordem,
    })),
  }
}

// Mudança que deixa pedido confirmado sem brinquedo só passa com ciência do dono.
function avisarConflito(novo, ciente) {
  if (ciente) return
  const pedidos = ler('Pedidos')
  const itens = ler('Itens')
  const datas = datasEmConflito(novo, mapaOcupacao(pedidos, itens), hojeIso())
  const comEle = new Set(itens.filter((i) => i.brinquedo_id === novo.id).map((i) => i.pedido_id))
  recusarSeAfeta(pedidos.filter((p) => p.status === 'confirmado' && datas.includes(p.data_evento) && comEle.has(p.id)))
}

function recusarSeAfeta(pedidos) {
  if (!pedidos.length) return
  throw new ErroApi('AFETA_PEDIDOS', 'Isso deixa pedidos confirmados sem brinquedo.',
    pedidos.map((p) => ({ protocolo: p.protocolo, nome: p.nome, data: p.data_evento })))
}

function salvarBrinquedo(dados) {
  const d = validar(dados, {
    id: campo.id('Brinquedo', { vazio: true }),
    nome: campo.texto('Nome', { min: 2, max: 60 }),
    descricao: campo.texto('Descrição', { max: 180 }),
    idade: campo.texto('Idade', { max: 40 }),
    precoCentavos: campo.dinheiro('Preço', 0),
    estoqueInicial: (v) => (v === undefined ? 0 : campo.inteiro('Estoque', 0, 500)(v)),
    emManutencao: campo.inteiro('Em manutenção', 0, 500),
    situacao: campo.opcao('Situação', SITUACOES),
    ordem: campo.inteiro('Ordem', 0, 999),
    ciente: campo.simNao(),
  })
  if (ler('Brinquedos').some((b) => b.id !== d.id && b.nome.toLowerCase() === d.nome.toLowerCase())) invalido('Já existe um brinquedo com esse nome.')
  if (d.situacao === 'publicado' && !d.precoCentavos) invalido('Para publicar, informe o preço.')
  const atual = d.id ? achar('Brinquedos', d.id) : { id: Utilities.getUuid(), estoque_total: d.estoqueInicial, foto_id: '' }
  const novo = {
    ...atual, nome: d.nome, descricao: d.descricao, idade: d.idade, preco_centavos: d.precoCentavos,
    em_manutencao: d.emManutencao, situacao: d.situacao, ordem: d.ordem,
  }
  if (novo.em_manutencao > novo.estoque_total) invalido('Em manutenção não pode passar do estoque.')
  if (d.id) {
    avisarConflito(novo, d.ciente)
    atualizar('Brinquedos', novo)
  } else {
    inserir('Brinquedos', novo)
    if (novo.estoque_total) registrarAjuste(novo.id, novo.estoque_total, 'Cadastro')
  }
  auditar('brinquedos.salvar', novo.id)
  return { id: novo.id }
}

function registrarAjuste(id, variacao, motivo) {
  inserir('AjustesEstoque', { id: Utilities.getUuid(), brinquedo_id: id, quando: agoraIso(), variacao, motivo })
}

function ajustarEstoque(dados) {
  const d = validar(dados, {
    id: campo.id('Brinquedo'),
    variacao: campo.inteiro('Quantidade', -500, 500),
    motivo: campo.texto('Motivo', { min: 3, max: 80 }),
    ciente: campo.simNao(),
  })
  if (!d.variacao) invalido('Informe quanto entra ou sai.')
  const b = achar('Brinquedos', d.id)
  const novo = { ...b, estoque_total: b.estoque_total + d.variacao }
  if (novo.estoque_total < 0) invalido('O estoque não pode ficar negativo.')
  if (novo.estoque_total < novo.em_manutencao) invalido('Há mais unidades em manutenção do que isso. Ajuste a manutenção antes.')
  avisarConflito(novo, d.ciente)
  atualizar('Brinquedos', novo)
  registrarAjuste(b.id, d.variacao, d.motivo)
  auditar('brinquedos.estoque', b.id, 'variação: ' + d.variacao)
}

// A foto fica na própria planilha: assim o script não precisa de acesso ao Drive do dono.
function salvarFoto(dados) {
  const d = validar(dados, { id: campo.id('Brinquedo'), base64: (v) => v })
  const b64 = d.base64
  const tam = 45000
  if (typeof b64 !== 'string' || b64.length < 100 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) invalido('Foto inválida.')
  if (b64.length > tam * PARTES_FOTO) invalido('Foto grande demais.')
  const mime = tipoDaImagem(b64)
  if (!mime) invalido('Use uma foto JPEG, PNG ou WebP.')
  const b = achar('Brinquedos', d.id)
  const foto = { id: Utilities.getUuid(), mime }
  for (let i = 0; i * tam < b64.length; i++) foto['p' + (i + 1)] = '.' + b64.slice(i * tam, (i + 1) * tam)
  inserir('Fotos', foto)
  atualizar('Brinquedos', { ...b, foto_id: foto.id })
  const antiga = linhaDaFoto(b.foto_id)
  if (antiga) folha('Fotos').deleteRow(antiga)
  auditar('brinquedos.foto', b.id)
  return { foto: foto.id }
}

// O tipo vem do conteúdo, não do que o navegador diz.
function tipoDaImagem(b64) {
  const s = String.fromCharCode(...Utilities.base64Decode(b64.slice(0, 16)).map((x) => (x + 256) % 256))
  if (s.startsWith('\xff\xd8\xff')) return 'image/jpeg'
  if (s.startsWith('\x89PNG')) return 'image/png'
  if (s.startsWith('RIFF') && s.slice(8, 12) === 'WEBP') return 'image/webp'
  return ''
}

function listarBloqueios(dados) {
  const { mes } = validar(dados, { mes: campo.mes() })
  return { bloqueios: doMes(ler('Bloqueios'), 'data', mes).map((b) => ({ id: b.id, data: b.data, brinquedoId: b.brinquedo_id, motivo: b.motivo })) }
}

function criarBloqueio(dados) {
  const d = validar(dados, {
    data: campo.data('Data'), brinquedoId: campo.id('Brinquedo', { vazio: true }),
    motivo: campo.texto('Motivo', { max: 80 }), ciente: campo.simNao(),
  })
  if (d.data < hojeIso()) invalido('A data já passou.')
  if (d.brinquedoId) achar('Brinquedos', d.brinquedoId)
  if (ler('Bloqueios').some((b) => b.data === d.data && b.brinquedo_id === d.brinquedoId)) invalido('Esse bloqueio já existe.')
  if (!d.ciente) {
    const itens = ler('Itens')
    recusarSeAfeta(ler('Pedidos').filter((p) => p.status === 'confirmado' && p.data_evento === d.data
      && (!d.brinquedoId || itens.some((i) => i.pedido_id === p.id && i.brinquedo_id === d.brinquedoId))))
  }
  inserir('Bloqueios', { id: Utilities.getUuid(), data: d.data, brinquedo_id: d.brinquedoId, motivo: d.motivo })
  auditar('bloqueios.criar', d.data)
}

function apagarBloqueio(dados) {
  const b = achar('Bloqueios', validar(dados, { id: campo.id('Bloqueio') }).id)
  apagar('Bloqueios', b)
  auditar('bloqueios.apagar', b.data)
}

function lerAjustes() {
  const c = lerConfig()
  return { whatsapp: c.whatsapp, horarios: c.horarios, antecedenciaDias: Number(c.antecedencia_dias), emailAviso: c.email_aviso }
}

function salvarAjustes(dados) {
  const d = validar(dados, {
    whatsapp: campo.telefone(), horarios: campo.texto('Horários', { min: 3, max: 300, linhas: true }),
    antecedenciaDias: campo.inteiro('Antecedência', 0, 30), emailAviso: campo.email(),
  })
  gravarConfig({ whatsapp: '55' + d.whatsapp, horarios: d.horarios, antecedencia_dias: String(d.antecedenciaDias), email_aviso: d.emailAviso })
  auditar('ajustes.salvar', 'config')
}
