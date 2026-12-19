import { catalogoExemplo, livresExemplo } from '../dados/exemplos'

export const usandoExemplos = import.meta.env.VITE_EXEMPLOS === 'true'

async function buscar(caminho) {
  const r = await fetch(caminho, { headers: { Accept: 'application/json' } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

export async function listarBrinquedos() {
  if (usandoExemplos) return catalogoExemplo
  return (await buscar('/api/catalogo')).brinquedos
}

// Devolve { idDoBrinquedo: quantidadeLivre } para o dia pedido.
export async function livresNoDia(data) {
  if (usandoExemplos) return livresExemplo(data)
  return (await buscar(`/api/disponibilidade?mes=${data.slice(0, 7)}`)).dias[data]
}
