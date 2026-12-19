// Entrada do Cloudflare Pages para tudo em /api.
import { tratar } from '../../servidor/api.js'

const CHAVES_CATALOGO = ['catalogo']

export async function onRequest({ request, env, waitUntil }) {
  const loja = caches.default
  const origem = new URL(request.url).origin
  const pedido = (chave) => new Request(`${origem}/__cache/${encodeURIComponent(chave)}`)

  // Foto tem endereço que nunca se repete: pode ficar guardada.
  const ehFoto = request.method === 'GET' && new URL(request.url).pathname.startsWith('/api/foto/')
  if (ehFoto) {
    const pronta = await loja.match(request)
    if (pronta) return pronta
  }
  const resposta = await tratar(request, env, {
    ip: request.headers.get('CF-Connecting-IP') ?? '',
    depois: (p) => waitUntil(p),
    cache: {
      ler: async (chave) => (await loja.match(pedido(chave)))?.json() ?? null,
      gravar: (chave, valor) => loja.put(pedido(chave), new Response(JSON.stringify(valor), { headers: { 'Cache-Control': 'max-age=600' } })),
      apagar: (chave) => Promise.all(CHAVES_CATALOGO.filter((c) => c === chave).map((c) => loja.delete(pedido(c)))),
    },
  })
  if (ehFoto && resposta.ok) waitUntil(loja.put(request, resposta.clone()))
  return resposta
}
