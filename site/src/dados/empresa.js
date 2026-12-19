export const empresa = {
  telefone: '(21) 96884-3651',
  whatsapp: '5521968843651',
  instagram: 'https://instagram.com/castrobrinquedos',
  cidade: 'Nova Iguaçu - RJ',
  horarios: ['Segunda a sexta, 9h às 18h', 'Sábado, 9h às 14h', 'Domingo, fechado'],
}

export function linkWhatsapp(texto) {
  return `https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(texto)}`
}
