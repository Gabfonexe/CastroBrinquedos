// Imita o pedaço do Google que usamos, para rodar o MESMO código de src/ no Node.
// Usado nos testes e no servidor local do site. Não vai para produção.
import { createHash, createHmac, randomUUID } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const comSinal = (buf) => [...buf].map((b) => (b > 127 ? b - 256 : b))

class Folha {
  constructor() { this.linhas = [] }
  getLastRow() { return this.linhas.length }
  getMaxRows() { return 1000 }
  setFrozenRows() {}
  deleteRow(n) { this.linhas.splice(n - 1, 1) }
  getRange(l, c, nl = 1, nc = 1) {
    const { linhas } = this
    return {
      setNumberFormat() {},
      getValues: () => Array.from({ length: nl }, (_, i) => Array.from({ length: nc }, (_, j) => linhas[l - 1 + i]?.[c - 1 + j] ?? '')),
      setValues(vs) {
        if (vs.length !== nl || vs.some((v) => v.length !== nc)) throw new Error('tamanho do intervalo não bate')
        vs.forEach((v, i) => {
          const linha = linhas[l - 1 + i] ??= []
          v.forEach((x, j) => {
            if (typeof x === 'string' && /^[=+\-@]/.test(x)) throw new Error('FÓRMULA GRAVADA: ' + x)
            if (typeof x === 'string' && x.length > 50000) throw new Error('célula com mais de 50 mil caracteres')
            linha[c - 1 + j] = typeof x === 'string' && x.startsWith("'") ? x.slice(1) : x
          })
        })
      },
    }
  }
}

export function criarSimulador() {
  const folhas = new Map(), props = new Map(), cache = new Map()
  const estado = { agora: null, emails: [], trancado: false, folhas, props }
  class DataSimulada extends Date {
    constructor(...a) { if (a.length) super(...a); else super(estado.agora ?? Date.now()) }
    static now() { return estado.agora ?? Date.now() }
  }
  const planilha = {
    getSheetByName: (n) => folhas.get(n) ?? null,
    insertSheet: (n) => { const f = new Folha(); folhas.set(n, f); return f },
  }
  const ctx = vm.createContext({
    console, Date: DataSimulada,
    SpreadsheetApp: { getActiveSpreadsheet: () => planilha, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, String(v)), deleteProperty: (k) => props.delete(k) }) },
    CacheService: { getScriptCache: () => ({
      get: (k) => { const x = cache.get(k); return x && x.fim > DataSimulada.now() ? x.v : null },
      put: (k, v, s) => cache.set(k, { v, fim: DataSimulada.now() + s * 1000 }),
      remove: (k) => cache.delete(k),
    }) },
    LockService: { getScriptLock: () => ({
      tryLock() { if (estado.trancado) return false; estado.trancado = true; return true },
      releaseLock() { estado.trancado = false },
    }) },
    MailApp: { sendEmail: (para, assunto, corpo) => estado.emails.push({ para, assunto, corpo }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ texto: t, setMimeType() { return this } }) },
    Utilities: {
      Charset: { UTF_8: 'utf8' }, DigestAlgorithm: { SHA_256: 'sha256' },
      getUuid: randomUUID,
      computeHmacSha256Signature: (t, k) => comSinal(createHmac('sha256', k).update(t, 'utf8').digest()),
      computeDigest: (_a, t) => comSinal(createHash('sha256').update(t, 'utf8').digest()),
      base64Decode: (s) => comSinal(Buffer.from(s, 'base64')),
      formatDate(d, fuso, formato) {
        const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]))
        const dia = `${p.year}-${p.month}-${p.day}`
        return formato === 'yyyy-MM-dd' ? dia : `${dia}T${p.hour}:${p.minute}:${p.second}`
      },
    },
  })
  // Um arquivo por vez, em ordem, como o Apps Script: pega uso antes da hora.
  for (const f of readdirSync(SRC).filter((n) => n.endsWith('.js')).sort()) {
    vm.runInContext(readFileSync(SRC + f, 'utf8'), ctx, { filename: f })
  }
  ctx.prepararAbas()
  return {
    estado, global: ctx,
    rodar: (expr) => vm.runInContext(expr, ctx),
    doPost: (texto) => JSON.parse(ctx.doPost({ postData: { contents: texto } }).texto),
  }
}
