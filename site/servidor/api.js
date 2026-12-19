// Camada fina entre o navegador e o Apps Script. Só usa recursos padrão da Web,
// então roda no Cloudflare, na Vercel ou no Node. As regras de negócio NÃO ficam aqui.
const COOKIE = '__Host-painel'
const OITO_HORAS = 8 * 60 * 60

// [método, caminho, ação no Apps Script, opções]
const ROTAS = [
  ['GET', /^\/catalogo$/, 'catalogo', { cache: 60 }],
  ['GET', /^\/disponibilidade$/, 'disponibilidade', { cache: 20 }],
  ['GET', /^\/foto\/(?<id>[\w-]{1,64})$/, 'foto', { foto: true }],
  ['POST', /^\/pedidos$/, 'pedidos.enviar', { muda: 'disponibilidade' }],
  ['POST', /^\/painel\/entrar$/, 'entrar', { abre: true }],
  ['POST', /^\/painel\/sair$/, 'sair', { painel: true, fecha: true }],
  ['POST', /^\/painel\/senha$/, 'senha.trocar', { painel: true, abre: true }],
  ['GET', /^\/painel\/pedidos$/, 'pedidos.listar', { painel: true }],
  ['POST', /^\/painel\/pedidos$/, 'pedidos.criar', { painel: true }],
  ['PATCH', /^\/painel\/pedidos\/(?<id>[\w-]+)\/status$/, 'pedidos.status', { painel: true }],
  ['PATCH', /^\/painel\/pedidos\/(?<id>[\w-]+)\/ajuste$/, 'pedidos.ajuste', { painel: true }],
  ['POST', /^\/painel\/pagamentos$/, 'pagamentos.criar', { painel: true }],
  ['GET', /^\/painel\/brinquedos$/, 'brinquedos.listar', { painel: true }],
  ['POST', /^\/painel\/brinquedos$/, 'brinquedos.salvar', { painel: true, muda: 'catalogo' }],
  ['PATCH', /^\/painel\/brinquedos\/(?<id>[\w-]+)$/, 'brinquedos.salvar', { painel: true, muda: 'catalogo' }],
  ['POST', /^\/painel\/brinquedos\/(?<id>[\w-]+)\/estoque$/, 'brinquedos.estoque', { painel: true, muda: 'catalogo' }],
  ['POST', /^\/painel\/brinquedos\/(?<id>[\w-]+)\/foto$/, 'brinquedos.foto', { painel: true, muda: 'catalogo', limite: 400000 }],
  ['GET', /^\/painel\/bloqueios$/, 'bloqueios.listar', { painel: true }],
  ['POST', /^\/painel\/bloqueios$/, 'bloqueios.criar', { painel: true }],
  ['DELETE', /^\/painel\/bloqueios\/(?<id>[\w-]+)$/, 'bloqueios.apagar', { painel: true }],
  ['GET', /^\/painel\/despesas$/, 'despesas.listar', { painel: true }],
  ['POST', /^\/painel\/despesas$/, 'despesas.salvar', { painel: true }],
  ['PATCH', /^\/painel\/despesas\/(?<id>[\w-]+)$/, 'despesas.salvar', { painel: true }],
  ['DELETE', /^\/painel\/despesas\/(?<id>[\w-]+)$/, 'despesas.apagar', { painel: true }],
  ['GET', /^\/painel\/financeiro$/, 'financeiro', { painel: true }],
  ['GET', /^\/painel\/ajustes$/, 'ajustes.ler', { painel: true }],
  ['PATCH', /^\/painel\/ajustes$/, 'ajustes.salvar', { painel: true, muda: 'catalogo' }],
]

const HTTP = { INVALIDO: 400, SESSAO: 401, RECUSADO: 502, NAO_ENCONTRADO: 404, CONFLITO: 409, AFETA_PEDIDOS: 409, SEM_PAGAMENTO: 409, LIMITE: 429, OCUPADO: 503, INTERNO: 502 }

function json(corpo, status = 200, extra = {}) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra },
  })
}
const erro = (codigo, mensagem, status = HTTP[codigo] ?? 500, detalhes) => json({ codigo, mensagem, detalhes }, status)

const texto = new TextEncoder()
async function hmac(mensagem, segredo) {
  const chave = await crypto.subtle.importKey('raw', texto.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', chave, texto.encode(mensagem)))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function envelope(corpo, segredo, ts = Date.now(), nonce = crypto.randomUUID()) {
  const s = JSON.stringify(corpo)
  return JSON.stringify({ ts, nonce, corpo: s, assinatura: await hmac(`${ts}.${nonce}.${s}`, segredo) })
}

async function enviarAoAppsScript(env, corpo) {
  if (!env.GAS_SEGREDO || (!env.GAS_URL && !env.transporte)) throw new Error('GAS_URL ou GAS_SEGREDO ausente')
  const pacote = await envelope(corpo, env.GAS_SEGREDO)
  if (env.transporte) return env.transporte(pacote) // servidor local e testes
  const r = await fetch(env.GAS_URL, {
    method: 'POST', body: pacote, redirect: 'follow',
    headers: { 'Content-Type': 'text/plain' }, signal: AbortSignal.timeout(25000),
  })
  return r.json()
}

function lerCookie(request) {
  const achado = (request.headers.get('Cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))
  return achado?.slice(COOKIE.length + 1) ?? ''
}
const cookie = (valor, idade) => `${COOKIE}=${valor}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${idade}`

async function lerCorpo(request, limite) {
  if (!(request.headers.get('Content-Type') ?? '').startsWith('application/json')) return null
  const bruto = await request.text()
  if (bruto.length > limite) return null
  try {
    const v = JSON.parse(bruto)
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null
  } catch { return null }
}

// ctx: { ip, cache: { ler, gravar, apagar }, depois(promessa) }
export async function tratar(request, env, ctx) {
  const url = new URL(request.url)
  const caminho = url.pathname.replace(/^\/api/, '')
  const candidatas = ROTAS.filter(([, re]) => re.test(caminho))
  if (!candidatas.length) return erro('NAO_ENCONTRADO', 'Endereço não encontrado.')
  const rota = candidatas.find(([m]) => m === request.method)
  if (!rota) return erro('METODO', 'Método não permitido.', 405)
  const [, re, acao, op] = rota

  let dados = {}
  if (request.method === 'GET') dados = Object.fromEntries(url.searchParams)
  else {
    if (request.headers.get('Origin') !== url.origin) return erro('ORIGEM', 'Origem não permitida.', 403)
    if (request.method !== 'DELETE') {
      dados = await lerCorpo(request, op.limite ?? 20000)
      if (!dados) return erro('INVALIDO', 'Dados inválidos.')
    }
  }
  Object.assign(dados, re.exec(caminho).groups)

  const sessao = op.painel ? lerCookie(request) : undefined
  if (op.painel && !sessao) return erro('SESSAO', 'Entre de novo no painel.')

  try {
    const ip = (await hmac('ip:' + ctx.ip, env.GAS_SEGREDO ?? '-')).slice(0, 24) // o IP em si não sai daqui
    const chamar = () => enviarAoAppsScript(env, { acao, dados, ip, sessao })

    if (op.cache) return await comCache(ctx, acao + url.search, op.cache, chamar)
    const r = await chamar()
    if (!r.ok) return erro(r.codigo, r.mensagem, undefined, r.detalhes)
    if (op.foto) return foto(r.dados)
    if (op.muda) await ctx.cache.apagar(op.muda)
    if (op.abre) return json({}, 200, { 'Set-Cookie': cookie(r.dados.token, OITO_HORAS) })
    if (op.fecha) return json({}, 200, { 'Set-Cookie': cookie('', 0) })
    return json(r.dados)
  } catch (e) {
    console.error(acao, e.message)
    return erro('INTERNO', 'Não deu para falar com o servidor agora. Tente de novo.')
  }
}

// Responde na hora com o que tem e atualiza por trás: o Apps Script leva de 1 a 3 segundos.
async function comCache(ctx, chave, frescorSegundos, chamar) {
  const guardado = await ctx.cache.ler(chave)
  const buscar = async () => {
    const r = await chamar()
    if (r.ok) await ctx.cache.gravar(chave, { em: Date.now(), dados: r.dados })
    return r
  }
  if (guardado) {
    const idade = (Date.now() - guardado.em) / 1000
    if (idade > frescorSegundos) ctx.depois(buscar().catch(() => {}))
    if (idade < frescorSegundos * 10) return json(guardado.dados)
  }
  const r = await buscar()
  return r.ok ? json(r.dados) : erro(r.codigo, r.mensagem)
}

function foto({ mime, base64 }) {
  const s = atob(base64)
  const bytes = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i)
  return new Response(bytes, {
    headers: { 'Content-Type': mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Security-Policy': "default-src 'none'" },
  })
}
