// Testa o caminho inteiro: /api -> assinatura -> Apps Script -> planilha simulada.
import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { envelope, tratar } from '../../site/servidor/api.js'
import { criarSimulador } from './simulador.mjs'

const SEGREDO = 'segredo-de-teste', SENHA = 'uma senha bem longa', HOJE = '2027-03-10'
let gas, cookie, ip

beforeEach(() => {
  gas = criarSimulador()
  gas.estado.agora = Date.parse(HOJE + 'T15:00:00Z')
  gas.estado.props.set('API_SEGREDO', SEGREDO)
  gas.global.gravarSenha(SENHA)
  gas.global.gravarConfig({ email_aviso: 'dono@exemplo.com' })
  gas.global.inserir('Brinquedos',
    { id: 'tobo', nome: 'Tobogã', preco_centavos: 35000, estoque_total: 1, em_manutencao: 0, situacao: 'publicado', ordem: 1 },
    { id: 'pula', nome: 'Pula-pula', preco_centavos: 15050, estoque_total: 3, em_manutencao: 1, situacao: 'publicado', ordem: 2 },
    { id: 'oculto', nome: 'Antigo', preco_centavos: 100, estoque_total: 5, situacao: 'oculto', ordem: 3 })
  cookie = ''; ip = '1.1.1.1'
})

async function api(metodo, caminho, corpo, cab = {}) {
  const agora = Date.now
  Date.now = () => gas.estado.agora
  try {
    const r = await tratar(new Request('https://site.test/api' + caminho, {
      method: metodo, body: corpo && JSON.stringify(corpo),
      headers: { Origin: 'https://site.test', 'Content-Type': 'application/json', Cookie: cookie, ...cab },
    }), { GAS_SEGREDO: SEGREDO, transporte: async (p) => gas.doPost(p) },
    { ip, depois: (p) => p, cache: { ler: async () => null, gravar: async () => {}, apagar: async () => {} } })
    const set = r.headers.get('Set-Cookie')
    if (set) cookie = set.split(';')[0]
    return { status: r.status, set, ...(r.headers.get('Content-Type').includes('json') ? await r.json() : { bytes: await r.arrayBuffer(), mime: r.headers.get('Content-Type') }) }
  } finally { Date.now = agora }
}
const pedido = (m = {}) => ({
  data: '2027-03-20', itens: [{ id: 'tobo', quantidade: 1 }], nome: 'Ana', telefone: '(21) 99999-0000', email: '', bairro: 'Centro',
  mensagem: '', chave: crypto.randomUUID(), armadilha: '', ...m,
})
const entrar = () => api('POST', '/painel/entrar', { senha: SENHA })
const abertos = async () => (await api('GET', '/painel/pedidos')).pedidos
const livres = async (data) => (await api('GET', '/disponibilidade?mes=' + data.slice(0, 7))).dias[data]
async function confirmar(p, extra = { semPagamento: true }) {
  await api('POST', '/pedidos', p)
  const x = (await abertos()).find((a) => a.status === 'novo')
  return { id: x.id, r: await api('PATCH', `/painel/pedidos/${x.id}/status`, { status: 'confirmado', ...extra }) }
}

test('total é calculado no servidor, com a quantidade', async () => {
  const r = await api('POST', '/pedidos', pedido({ itens: [{ id: 'tobo', quantidade: 1 }, { id: 'pula', quantidade: 2 }] }))
  assert.equal(r.status, 200); assert.equal(r.totalCentavos, 35000 + 2 * 15050); assert.match(r.protocolo, /^CB-\w{6}$/)
  assert.equal(gas.estado.emails.length, 1); assert.doesNotMatch(gas.estado.emails[0].corpo, /Ana|99999/)
})
test('preço mandado pelo navegador é recusado', async () => {
  assert.equal((await api('POST', '/pedidos', pedido({ total: 1 }))).status, 400)
  assert.equal((await api('POST', '/pedidos', pedido({ itens: [{ id: 'tobo', quantidade: 1, preco: 1 }] }))).status, 400)
})
test('quantidades e brinquedos inválidos são recusados', async () => {
  for (const itens of [[], [{ id: 'tobo', quantidade: 0 }], [{ id: 'tobo', quantidade: -1 }], [{ id: 'tobo', quantidade: 1.5 }], [{ id: 'tobo', quantidade: 1 }, { id: 'tobo', quantidade: 1 }]]) {
    assert.equal((await api('POST', '/pedidos', pedido({ itens }))).status, 400)
  }
  assert.equal((await api('POST', '/pedidos', pedido({ itens: [{ id: 'oculto', quantidade: 1 }] }))).status, 409)
  assert.equal((await api('POST', '/pedidos', pedido({ itens: [{ id: 'pula', quantidade: 3 }] }))).status, 409) // 1 em manutenção
})
test('datas: amanhã até 12 meses, e só datas reais', async () => {
  for (const data of ['2027-03-10', '2020-01-01', '2028-03-11', '2027-02-30', 'abc']) assert.equal((await api('POST', '/pedidos', pedido({ data }))).status, 400, data)
  assert.equal((await api('POST', '/pedidos', pedido({ data: '2027-03-11' }))).status, 200)
})
test('reenvio com a mesma chave não duplica', async () => {
  const p = pedido()
  const a = await api('POST', '/pedidos', p), b = await api('POST', '/pedidos', p)
  assert.equal(a.protocolo, b.protocolo); await entrar(); assert.equal((await abertos()).length, 1)
})
test('só pedido confirmado ocupa estoque, e só naquele dia', async () => {
  await entrar(); await api('POST', '/pedidos', pedido())
  assert.equal((await livres('2027-03-20')).tobo, 1)
  const { id } = { id: (await abertos())[0].id }
  await api('PATCH', `/painel/pedidos/${id}/status`, { status: 'confirmado', semPagamento: true })
  assert.equal((await livres('2027-03-20')).tobo, 0); assert.equal((await livres('2027-03-21')).tobo, 1)
  await api('PATCH', `/painel/pedidos/${id}/status`, { status: 'cancelado' })
  assert.equal((await livres('2027-03-20')).tobo, 1)
})
test('a mesma unidade não é confirmada duas vezes', async () => {
  await entrar(); await api('POST', '/pedidos', pedido()); await api('POST', '/pedidos', pedido())
  const [a, b] = await abertos()
  const rs = await Promise.all([a, b].map((p) => api('PATCH', `/painel/pedidos/${p.id}/status`, { status: 'confirmado', semPagamento: true })))
  assert.deepEqual(rs.map((r) => r.status).sort(), [200, 409])
})
test('confirmar sem pagamento exige ciência; com pagamento, registra', async () => {
  await entrar()
  const { id, r } = await confirmar(pedido(), {})
  assert.equal(r.codigo, 'SEM_PAGAMENTO')
  assert.equal((await api('PATCH', `/painel/pedidos/${id}/status`, { status: 'confirmado', recebidoCentavos: 10000, forma: 'pix' })).status, 200)
  assert.equal((await abertos())[0].pagoCentavos, 10000)
})
test('transições inválidas são recusadas', async () => {
  await entrar(); const { id } = await confirmar(pedido())
  assert.equal((await api('PATCH', `/painel/pedidos/${id}/status`, { status: 'concluido' })).status, 400) // festa no futuro
  assert.equal((await api('PATCH', `/painel/pedidos/${id}/status`, { status: 'novo' })).status, 409)
})
test('financeiro: recebido, a receber, previsto, despesas, estorno e lucro', async () => {
  await entrar()
  const { id } = await confirmar(pedido(), { recebidoCentavos: 20000, forma: 'pix' })
  await api('PATCH', `/painel/pedidos/${id}/ajuste`, { ajusteCentavos: 5000, motivo: 'Entrega fora da cidade' })
  await api('POST', '/pedidos', pedido({ itens: [{ id: 'pula', quantidade: 1 }] }))
  await api('POST', '/painel/despesas', { data: HOJE, categoria: 'combustivel', descricao: '', brinquedoId: '', valorCentavos: 7000 })
  await api('POST', '/painel/pagamentos', { pedidoId: id, tipo: 'estorno', forma: 'pix', valorCentavos: 1000, data: HOJE })
  const f = await api('GET', '/painel/financeiro?mes=2027-03')
  assert.deepEqual([f.recebido, f.despesas, f.lucro, f.aReceber.total, f.previsto], [19000, 7000, 12000, 21000, 15050])
  assert.deepEqual(f.ranking, [{ nome: 'Tobogã', vezes: 1, valor: 35000 }]); assert.equal(f.meses.length, 6)
  const demais = await api('POST', '/painel/pagamentos', { pedidoId: id, tipo: 'recebimento', forma: 'pix', valorCentavos: 21001, data: HOJE })
  assert.equal(demais.status, 400)
})
test('preço novo não muda pedido existente', async () => {
  await entrar(); await api('POST', '/pedidos', pedido())
  const r = await api('PATCH', '/painel/brinquedos/tobo', { nome: 'Tobogã', descricao: '', idade: '', precoCentavos: 99900, emManutencao: 0, situacao: 'publicado', ordem: 1 })
  assert.equal(r.status, 200); assert.equal((await abertos())[0].totalCentavos, 35000)
  assert.equal((await api('GET', '/catalogo')).brinquedos[0].precoCentavos, 99900)
})
test('estoque: cadastro, ajuste com motivo e aviso de pedidos afetados', async () => {
  await entrar()
  const { id } = await api('POST', '/painel/brinquedos', { nome: 'Castelinho', descricao: '', idade: '', precoCentavos: 10000, estoqueInicial: 2, emManutencao: 0, situacao: 'publicado', ordem: 9 })
  assert.ok((await api('GET', '/catalogo')).brinquedos.some((b) => b.id === id && b.estoque === 2))
  assert.equal((await api('POST', `/painel/brinquedos/${id}/estoque`, { variacao: -3, motivo: 'perda' })).status, 400)
  await confirmar(pedido())
  const r = await api('POST', '/painel/brinquedos/tobo/estoque', { variacao: -1, motivo: 'rasgou' })
  assert.equal(r.codigo, 'AFETA_PEDIDOS'); assert.equal(r.detalhes.length, 1)
  assert.equal((await api('POST', '/painel/brinquedos/tobo/estoque', { variacao: -1, motivo: 'rasgou', ciente: true })).status, 200)
})
test('bloqueio do dia zera tudo; de um brinquedo, só ele', async () => {
  await entrar()
  await api('POST', '/painel/bloqueios', { data: '2027-03-20', brinquedoId: 'tobo', motivo: '' })
  assert.deepEqual(await livres('2027-03-20'), { tobo: 0, pula: 2 })
  await api('POST', '/painel/bloqueios', { data: '2027-03-20', brinquedoId: '', motivo: 'viagem' })
  assert.deepEqual(await livres('2027-03-20'), { tobo: 0, pula: 0 })
  assert.equal((await api('POST', '/pedidos', pedido({ itens: [{ id: 'pula', quantidade: 1 }] }))).status, 409)
})
test('fórmula em texto do cliente vira texto', async () => {
  // o simulador estoura se algo começando com = + - @ chegar sem proteção
  const r = await api('POST', '/pedidos', pedido({ nome: '=IMPORTXML("http://x")', bairro: '+1+1', mensagem: '@SUM(A1)' }))
  assert.equal(r.status, 200); await entrar()
  assert.equal((await abertos())[0].nome, '=IMPORTXML("http://x")')
})
test('painel não abre sem sessão, com sessão falsa ou vencida', async () => {
  for (const c of ['/painel/pedidos', '/painel/financeiro?mes=2027-03', '/painel/ajustes']) assert.equal((await api('GET', c)).status, 401)
  cookie = '__Host-painel=' + 'a'.repeat(64); assert.equal((await api('GET', '/painel/pedidos')).status, 401)
  const r = await entrar(); assert.match(r.set, /HttpOnly; Secure; SameSite=Strict/)
  assert.equal((await api('GET', '/painel/pedidos')).status, 200)
  gas.estado.agora += 9 * 3600e3; assert.equal((await api('GET', '/painel/pedidos')).status, 401)
})
test('sair encerra a sessão no servidor', async () => {
  await entrar(); const antes = cookie; await api('POST', '/painel/sair', {})
  cookie = antes; assert.equal((await api('GET', '/painel/pedidos')).status, 401)
})
test('senha: trava depois de 5 erros, sem travar outro endereço', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await api('POST', '/painel/entrar', { senha: 'errada' })).status, 400)
  assert.equal((await entrar()).status, 429); ip = '2.2.2.2'; assert.equal((await entrar()).status, 200)
  assert.doesNotMatch(gas.estado.props.get('SENHA'), /uma senha/)
})
test('trocar a senha derruba as outras sessões', async () => {
  await entrar(); const outra = cookie; await entrar()
  assert.equal((await api('POST', '/painel/senha', { atual: SENHA, nova: 'curta' })).status, 400)
  assert.equal((await api('POST', '/painel/senha', { atual: SENHA, nova: 'outra senha bem longa' })).status, 200)
  assert.equal((await api('GET', '/painel/pedidos')).status, 200)
  cookie = outra; assert.equal((await api('GET', '/painel/pedidos')).status, 401)
})
test('Apps Script recusa chamada direta, adulterada, velha ou repetida', async () => {
  const bom = await envelope({ acao: 'catalogo', dados: {} }, SEGREDO, gas.estado.agora)
  assert.equal(gas.doPost(bom).ok, true); assert.equal(gas.doPost(bom).codigo, 'RECUSADO')
  assert.equal(gas.doPost(await envelope({ acao: 'catalogo' }, 'outro', gas.estado.agora)).codigo, 'RECUSADO')
  assert.equal(gas.doPost(await envelope({ acao: 'catalogo' }, SEGREDO, gas.estado.agora - 6 * 60e3)).codigo, 'RECUSADO')
  const mexido = JSON.parse(await envelope({ acao: 'catalogo' }, SEGREDO, gas.estado.agora)); mexido.corpo = '{"acao":"pedidos.listar"}'
  assert.equal(gas.doPost(JSON.stringify(mexido)).codigo, 'RECUSADO'); assert.equal(gas.doPost('lixo').codigo, 'RECUSADO'); assert.equal(gas.doPost(undefined).codigo, 'RECUSADO')
  assert.equal(gas.doPost(await envelope({ acao: 'constructor' }, SEGREDO, gas.estado.agora)).codigo, 'NAO_ENCONTRADO')
})
test('escrita de outra origem é recusada; robô e excesso também', async () => {
  assert.equal((await api('POST', '/pedidos', pedido(), { Origin: 'https://mau.test' })).status, 403)
  assert.equal((await api('POST', '/pedidos', pedido({ armadilha: 'spam' }))).status, 400)
  for (let i = 0; i < 3; i++) assert.equal((await api('POST', '/pedidos', pedido())).status, 200)
  assert.equal((await api('POST', '/pedidos', pedido())).status, 429)
})
test('foto: confere o conteúdo e devolve igual', async () => {
  await entrar()
  const webp = Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBP'), Buffer.alloc(120000, 7)])
  const { foto } = await api('POST', '/painel/brinquedos/tobo/foto', { base64: webp.toString('base64') })
  const r = await api('GET', '/foto/' + foto); assert.equal(r.mime, 'image/webp'); assert.ok(Buffer.from(r.bytes).equals(webp))
  assert.equal((await api('POST', '/painel/brinquedos/tobo/foto', { base64: Buffer.from('<svg onload=alert(1)>'.repeat(20)).toString('base64') })).status, 400)
})
test('rotas públicas não devolvem dado de cliente', async () => {
  await api('POST', '/pedidos', pedido({ nome: 'Fulana Secreta' }))
  assert.doesNotMatch(JSON.stringify([await api('GET', '/catalogo'), await api('GET', '/disponibilidade?mes=2027-03')]), /Fulana|99999/)
})
test('LGPD: anonimiza só o que não virou locação', async () => {
  await entrar(); await confirmar(pedido()); await api('POST', '/pedidos', pedido({ data: '2027-03-22' }))
  gas.estado.agora += 400 * 864e5; gas.global.anonimizarAntigos()
  assert.deepEqual(gas.global.ler('Pedidos').map((p) => p.nome).sort(), ['Ana', 'Anonimizado'])
})
test('cadastro inicial não publica nada sem preço e não repete', async () => {
  const novo = criarSimulador(); novo.global.cadastroInicial(); novo.global.cadastroInicial()
  assert.equal(novo.global.ler('Brinquedos').length, 12); assert.equal(novo.global.verCatalogo().brinquedos.length, 0)
})
