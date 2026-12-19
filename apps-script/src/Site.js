// O que o visitante vê. Nada aqui devolve dado de cliente.
const CONFIG_PADRAO = {
  whatsapp: '5521968843651',
  horarios: 'Segunda a sexta, 9h às 18h\nSábado, 9h às 14h\nDomingo, fechado',
  antecedencia_dias: '1',
  email_aviso: '',
  url_site: '',
  exemplo: '',
}

const ordenados = (lista) => lista.sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome))

function verCatalogo() {
  const c = lerConfig()
  const todos = ordenados(ler('Brinquedos'))
  return {
    brinquedos: todos.filter((b) => b.situacao === 'publicado').map((b) => ({
      id: b.id, nome: b.nome, descricao: b.descricao, idade: b.idade,
      precoCentavos: b.preco_centavos, estoque: capacidade(b), foto: b.foto_id,
    })),
    emBreve: todos.filter((b) => b.situacao === 'em_breve').map((b) => b.nome),
    empresa: { whatsapp: c.whatsapp, horarios: c.horarios.split('\n').filter(Boolean) },
    antecedenciaDias: Number(c.antecedencia_dias),
    exemplo: c.exemplo === 'sim',
  }
}

function situacaoAtual() {
  return { ocupacao: mapaOcupacao(ler('Pedidos'), ler('Itens')), bloqueios: ler('Bloqueios') }
}

function verDisponibilidade(dados) {
  const { mes } = validar(dados, { mes: campo.mes() })
  const { ocupacao, bloqueios } = situacaoAtual()
  const publicados = ler('Brinquedos').filter((b) => b.situacao === 'publicado')
  const dias = {}
  for (let d = mes + '-01'; d.slice(0, 7) === mes; d = somarDiasIso(d, 1)) {
    dias[d] = Object.fromEntries(publicados.map((b) => [b.id, livresNaData(b, d, ocupacao, bloqueios)]))
  }
  return { dias }
}

// Procura só na coluna de ids, porque as fotos são grandes.
function linhaDaFoto(id) {
  const f = folha('Fotos')
  const n = f.getLastRow() - 1
  const i = n > 0 ? f.getRange(2, 1, n, 1).getValues().findIndex((l) => l[0] === id) : -1
  return i < 0 ? 0 : i + 2
}

function verFoto(dados) {
  const linha = linhaDaFoto(validar(dados, { id: campo.id('Foto') }).id)
  if (!linha) throw new ErroApi('NAO_ENCONTRADO', 'Foto não encontrada.')
  const v = folha('Fotos').getRange(linha, 1, 1, 2 + PARTES_FOTO).getValues()[0]
  // cada parte leva um "." na frente, para a planilha nunca a ler como número ou fórmula
  return { mime: v[1], base64: v.slice(2).map((p) => String(p).slice(1)).join('') }
}

const esquemaPedido = () => ({
  data: campo.data('Data da festa'),
  itens: campo.itens(),
  nome: campo.texto('Nome', { min: 2, max: 80 }),
  telefone: campo.telefone(),
  email: campo.email(),
  bairro: campo.texto('Bairro e cidade', { min: 2, max: 80 }),
  mensagem: campo.texto('Observação', { max: 500, linhas: true }),
})

function enviarPedido(dados, ctx) {
  const d = validar(dados, {
    ...esquemaPedido(),
    chave: (v) => (/^[\w-]{20,64}$/.test(String(v)) ? String(v) : invalido('Pedido inválido.')),
    armadilha: campo.texto('Campo', { max: 200 }), // invisível para pessoas; robôs preenchem
  })
  if (d.armadilha) invalido('Não foi possível enviar. Chame no WhatsApp.')

  const pedidos = ler('Pedidos')
  const repetido = pedidos.find((p) => p.chave_envio === d.chave)
  if (repetido) return { protocolo: repetido.protocolo, totalCentavos: repetido.total_centavos }

  const hoje = hojeIso()
  const dia = pedidos.filter((p) => p.origem === 'site' && p.criado_em.slice(0, 10) === hoje)
  if (contar('pedido:' + ctx.ip, 3600) > 8 || dia.length >= 60 || dia.filter((p) => p.telefone === d.telefone).length >= 3) {
    throw new ErroApi('LIMITE', 'Você já enviou alguns pedidos. Chame no WhatsApp para continuar.')
  }
  const minima = somarDiasIso(hoje, Number(lerConfig().antecedencia_dias))
  if (d.data < minima || d.data > somarDiasIso(hoje, 365)) invalido('Escolha outra data para a festa.')

  const p = gravarPedido(d, { origem: 'site', chave_envio: d.chave, consentimento_em: agoraIso() })
  avisarDono(p)
  return { protocolo: p.protocolo, totalCentavos: p.total_centavos }
}

// Preço e disponibilidade saem daqui, nunca do navegador.
function gravarPedido(d, extra) {
  const { ocupacao, bloqueios } = situacaoAtual()
  const brinquedos = ler('Brinquedos')
  const id = Utilities.getUuid()
  const itens = d.itens.map((i) => {
    const b = brinquedos.find((x) => x.id === i.id && x.situacao === 'publicado')
    if (!b) throw new ErroApi('CONFLITO', 'Um dos brinquedos saiu do catálogo. Atualize a página.')
    const livres = livresNaData(b, d.data, ocupacao, bloqueios)
    if (i.quantidade > livres) {
      throw new ErroApi('CONFLITO', livres ? `${b.nome}: só ${livres} livre nessa data.` : `${b.nome} já foi reservado nessa data.`)
    }
    return { pedido_id: id, brinquedo_id: b.id, nome: b.nome, quantidade: i.quantidade, preco_centavos: b.preco_centavos }
  })
  const p = {
    id, protocolo: protocoloNovo(), criado_em: agoraIso(), data_evento: d.data,
    nome: d.nome, telefone: d.telefone, email: d.email, bairro: d.bairro, mensagem: d.mensagem,
    total_centavos: somar(itens, (i) => i.quantidade * i.preco_centavos), ajuste_centavos: 0, status: 'novo', ...extra,
  }
  inserir('Pedidos', p)
  inserir('Itens', ...itens)
  return p
}

function protocoloNovo() {
  const letras = '23456789ABCDEFGHJKMNPQRSTVWXYZ'
  const hex = Utilities.getUuid().replace(/-/g, '')
  let s = ''
  // pula a posição 12, que no UUID v4 é sempre "4"
  for (let i = 0; i < 6; i++) s += letras[parseInt(hex.substr(20 + i * 2, 2), 16) % letras.length]
  return 'CB-' + s
}

// Falha de e-mail não pode derrubar o pedido.
function avisarDono(p) {
  try {
    const c = lerConfig()
    if (!c.email_aviso) return
    const data = p.data_evento.split('-').reverse().join('/')
    MailApp.sendEmail(c.email_aviso, `Pedido novo ${p.protocolo} para ${data}`,
      `Chegou um pedido novo para ${data}, no valor de R$ ${(p.total_centavos / 100).toFixed(2).replace('.', ',')}.\n\n`
      + `Veja no painel: ${c.url_site ? c.url_site + '/painel/pedidos' : 'abra o painel do site'}`)
  } catch (e) {
    console.error('aviso: ' + e.message)
  }
}
