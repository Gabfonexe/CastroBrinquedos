const JANELA_MS = 5 * 60 * 1000
const SESSAO_MS = 8 * 60 * 60 * 1000
const PBKDF2_VOLTAS = 100000

const propriedades = () => PropertiesService.getScriptProperties()
const paraHex = (bytes) => bytes.map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('')
const hmac = (texto, chave) => paraHex(Utilities.computeHmacSha256Signature(texto, chave, Utilities.Charset.UTF_8))
const resumo = (texto) => paraHex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8))
const segredoNovo = () => (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '')

// Compara sem revelar, pelo tempo, em que posição diferiu.
function iguais(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  let dif = 0
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return dif === 0
}

// Só aceita mensagem assinada pela nossa /api, recente e nunca usada antes.
function abrirEnvelope(texto) {
  const recusar = () => { throw new ErroApi('RECUSADO', 'Requisição recusada.') }
  const segredo = propriedades().getProperty('API_SEGREDO')
  let env
  try { env = JSON.parse(texto) } catch (e) { recusar() }
  if (!segredo || !env || typeof env.corpo !== 'string' || typeof env.ts !== 'number' || !/^[\w-]{16,64}$/.test(String(env.nonce))) recusar()
  if (!iguais(env.assinatura, hmac(`${env.ts}.${env.nonce}.${env.corpo}`, segredo))) recusar()
  if (Math.abs(Date.now() - env.ts) > JANELA_MS) recusar()
  const cache = CacheService.getScriptCache()
  if (cache.get('nonce:' + env.nonce)) recusar()
  cache.put('nonce:' + env.nonce, '1', 900)
  return JSON.parse(env.corpo)
}

function contar(chave, segundos) {
  const cache = CacheService.getScriptCache()
  const n = Number(cache.get(chave) || 0) + 1
  cache.put(chave, String(n), segundos)
  return n
}

// ---- Senha: PBKDF2-HMAC-SHA256. O Apps Script não tem essa função pronta. ----
let SHA_K, SHA_H
function shaConstantes() {
  if (SHA_K) return
  SHA_K = []; SHA_H = []
  for (let n = 2; SHA_K.length < 64; n++) {
    let primo = true
    for (let d = 2; d * d <= n; d++) if (n % d === 0) { primo = false; break }
    if (!primo) continue
    if (SHA_H.length < 8) SHA_H.push((Math.pow(n, 1 / 2) * 4294967296) | 0)
    SHA_K.push((Math.pow(n, 1 / 3) * 4294967296) | 0)
  }
}

const SHA_W = new Int32Array(64)
function shaBloco(estado, bloco) {
  const w = SHA_W
  for (let i = 0; i < 16; i++) w[i] = bloco[i]
  for (let i = 16; i < 64; i++) {
    const x = w[i - 15], y = w[i - 2]
    w[i] = (w[i - 16] + w[i - 7]
      + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3)
      + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10)) | 0
  }
  let [a, b, c, d, e, f, g, h] = estado
  for (let i = 0; i < 64; i++) {
    const t1 = (h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + SHA_K[i] + w[i]) | 0
    const t2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c)) | 0
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0
  }
  return [(estado[0] + a) | 0, (estado[1] + b) | 0, (estado[2] + c) | 0, (estado[3] + d) | 0,
    (estado[4] + e) | 0, (estado[5] + f) | 0, (estado[6] + g) | 0, (estado[7] + h) | 0]
}

function palavras(bytes) {
  const p = new Array(16).fill(0)
  bytes.forEach((b, i) => { p[i >> 2] |= b << (24 - (i % 4) * 8) })
  return p
}

const bytesUtf8 = (s) => Array.from(unescape(encodeURIComponent(s))).map((c) => c.charCodeAt(0))

// saltHex tem 32 caracteres (16 bytes) e a senha, no máximo 64 bytes: cabem em um bloco.
function pbkdf2(senha, saltHex, voltas) {
  shaConstantes()
  const chave = palavras(bytesUtf8(senha))
  const dentro = shaBloco(SHA_H, chave.map((p) => p ^ 0x36363636))
  const fora = shaBloco(SHA_H, chave.map((p) => p ^ 0x5c5c5c5c))
  const fim = [0x80000000 | 0, 0, 0, 0, 0, 0, 0, 768] // 64 + 32 bytes, em bits
  const salt = saltHex.match(/../g).map((x) => parseInt(x, 16))
  const primeiro = palavras(salt.concat([0, 0, 0, 1, 0x80]))
  primeiro[15] = (64 + 20) * 8
  let u = shaBloco(fora, shaBloco(dentro, primeiro).concat(fim))
  const t = u.slice()
  for (let i = 1; i < voltas; i++) {
    u = shaBloco(fora, shaBloco(dentro, u.concat(fim)).concat(fim))
    for (let j = 0; j < 8; j++) t[j] ^= u[j]
  }
  return t.map((p) => (p >>> 0).toString(16).padStart(8, '0')).join('')
}

function gravarSenha(senha) {
  if (typeof senha !== 'string' || senha.length < 12 || bytesUtf8(senha).length > 64) {
    invalido('A senha precisa ter de 12 a 64 caracteres.')
  }
  const salt = segredoNovo().slice(0, 32)
  propriedades().setProperty('SENHA', [PBKDF2_VOLTAS, salt, pbkdf2(senha, salt, PBKDF2_VOLTAS)].join('$'))
  propriedades().deleteProperty('SESSOES') // senha nova derruba quem estava dentro
}

function senhaConfere(senha) {
  const guardada = propriedades().getProperty('SENHA')
  if (!guardada) throw new ErroApi('INVALIDO', 'A senha do painel ainda não foi definida na planilha.')
  if (typeof senha !== 'string' || !senha || bytesUtf8(senha).length > 64) return false
  const [voltas, salt, hash] = guardada.split('$')
  return iguais(pbkdf2(senha, salt, Number(voltas)), hash)
}

// Conta a tentativa antes de conferir, para tentativas em paralelo também contarem.
function conferirSenhaComLimite(senha, ip) {
  if (contar('senha:' + ip, 900) > 5 || contar('senha:todos', 900) > 50) {
    throw new ErroApi('LIMITE', 'Muitas tentativas. Espere 15 minutos.')
  }
  if (!senhaConfere(senha)) throw new ErroApi('INVALIDO', 'Senha incorreta.')
  CacheService.getScriptCache().remove('senha:' + ip)
}

// ---- Sessão: guardamos só o resumo do token. ----
function lerSessoes() {
  const todas = JSON.parse(propriedades().getProperty('SESSOES') || '{}')
  return Object.fromEntries(Object.entries(todas).filter(([, fim]) => fim > Date.now()))
}

function abrirSessao() {
  const token = segredoNovo()
  const abertas = Object.entries(lerSessoes()).sort((a, b) => b[1] - a[1]).slice(0, 4)
  propriedades().setProperty('SESSOES', JSON.stringify({ ...Object.fromEntries(abertas), [resumo(token)]: Date.now() + SESSAO_MS }))
  return token
}

function exigirSessao(token) {
  if (typeof token !== 'string' || token.length !== 64 || !lerSessoes()[resumo(token)]) {
    throw new ErroApi('SESSAO', 'Entre de novo no painel.')
  }
}

function fecharSessao(token) {
  const s = lerSessoes()
  delete s[resumo(String(token))]
  propriedades().setProperty('SESSOES', JSON.stringify(s))
}
