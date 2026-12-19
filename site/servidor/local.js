// Só para desenvolvimento: serve /api usando o código real do Apps Script sobre uma
// planilha em memória, com dados de exemplo. Reiniciar o servidor zera tudo.
import { readFileSync } from 'node:fs'
import { criarSimulador } from '../../apps-script/testes/simulador.mjs'
import { tratar } from './api.js'
import { semear, SENHA_LOCAL } from './exemplos.js'

function cabecalhosDoCloudflare() {
  const regras = []
  for (const linha of readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').split(/\r?\n/)) {
    if (!linha.trim() || linha.trim().startsWith('#')) continue
    if (!/^\s/.test(linha)) regras.push([new RegExp('^' + linha.trim().replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$'), []])
    else { const [, n, v] = linha.trim().match(/^([^:]+):\s*(.*)$/); regras.at(-1)[1].push([n, v]) }
  }
  return regras
}

export function apiLocal() {
  const segredo = 'segredo-do-ambiente-local'
  const gas = criarSimulador()
  gas.estado.props.set('API_SEGREDO', segredo)
  semear(gas)
  const guardados = new Map()
  const env = { GAS_SEGREDO: segredo, transporte: async (pacote) => gas.doPost(pacote) }
  const ctx = {
    ip: 'local', depois: (p) => p,
    cache: { ler: async (c) => guardados.get(c) ?? null, gravar: async (c, v) => guardados.set(c, v), apagar: async (c) => guardados.delete(c) },
  }
  const meio = async (req, res, seguir) => {
    if (!req.url.startsWith('/api/')) return seguir()
    const partes = []
    for await (const p of req) partes.push(p)
    const semCorpo = ['GET', 'HEAD', 'DELETE'].includes(req.method)
    const r = await tratar(new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method, headers: req.headers, body: semCorpo ? undefined : Buffer.concat(partes),
    }), env, ctx)
    res.statusCode = r.status
    r.headers.forEach((v, n) => res.setHeader(n, v))
    res.end(Buffer.from(await r.arrayBuffer()))
  }
  return {
    name: 'api-local',
    configureServer(s) { s.middlewares.use(meio); s.config.logger.info(`  Painel local: /painel  senha: ${SENHA_LOCAL}`) },
    configurePreviewServer(s) {
      const regras = cabecalhosDoCloudflare()
      s.middlewares.use((req, res, seguir) => {
        const caminho = req.url.split('?')[0]
        regras.filter(([re]) => re.test(caminho)).flatMap(([, h]) => h).forEach(([n, v]) => res.setHeader(n, v))
        seguir()
      })
      s.middlewares.use(meio)
    },
  }
}
