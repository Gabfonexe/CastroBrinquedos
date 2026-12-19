export class ErroApi extends Error {
  constructor(codigo, mensagem, detalhes) {
    super(mensagem)
    this.codigo = codigo
    this.detalhes = detalhes
  }
}

export async function pedir(metodo, caminho, corpo) {
  let r
  try {
    r = await fetch('/api' + caminho, {
      method: metodo,
      headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi('REDE', 'Sem conexão. Confira a internet e tente de novo.')
  }
  const dados = await r.json().catch(() => null)
  if (r.ok && dados) return dados
  throw new ErroApi(dados?.codigo ?? 'INTERNO', dados?.mensagem ?? 'Algo falhou. Tente de novo.', dados?.detalhes)
}

export const listarCatalogo = () => pedir('GET', '/catalogo')
// Devolve { idDoBrinquedo: quantidadeLivre } para o dia pedido.
export const livresNoDia = async (data) => (await pedir('GET', `/disponibilidade?mes=${data.slice(0, 7)}`)).dias[data]
export const enviarPedido = (pedido) => pedir('POST', '/pedidos', pedido)
