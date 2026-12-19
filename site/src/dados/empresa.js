import { reactive } from 'vue'

// Valores iniciais. Ao carregar o catálogo, o que o dono definiu em Ajustes substitui.
export const empresa = reactive({
  whatsapp: '5521968843651',
  horarios: ['Segunda a sexta, 9h às 18h', 'Sábado, 9h às 14h', 'Domingo, fechado'],
  instagram: 'https://instagram.com/castrobrinquedos',
  cidade: 'Nova Iguaçu - RJ',
})

export function telefoneBonito(numero) {
  const d = String(numero).replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  return d.length < 10 ? d : `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}`
}

export function linkWhatsapp(texto, numero = empresa.whatsapp) {
  const n = String(numero).replace(/\D/g, '')
  return `https://wa.me/${n.length <= 11 ? '55' + n : n}?text=${encodeURIComponent(texto)}`
}
