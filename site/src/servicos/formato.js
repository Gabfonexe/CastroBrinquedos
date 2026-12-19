const porExtenso = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

export function dinheiro(centavos) {
  const casas = centavos % 100 ? 2 : 0
  return (centavos / 100).toLocaleString('pt-BR', {
    style: 'currency', currency: 'BRL', minimumFractionDigits: casas, maximumFractionDigits: casas,
  })
}

// Datas circulam como AAAA-MM-DD, no fuso do visitante, sem passar por UTC.
export function dataIso(d) {
  const dois = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
}

export function somarDias(d, dias) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias)
}

export const dataPorExtenso = (iso) => porExtenso.format(new Date(`${iso}T12:00:00`))
export const dataCurta = (iso) => iso.split('-').reverse().join('/')
