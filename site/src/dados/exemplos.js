// Dados de EXEMPLO para a prévia. Preços e estoques não são da empresa.
// No ar, tudo isto vem do cadastro feito no painel.
export const catalogoExemplo = [
  { id: 'toboga', nome: 'Tobogã inflável', idade: 'A partir de 5 anos', precoCentavos: 35000, estoque: 1, foto: 'toboga', alt: 'Tobogã inflável colorido montado em um gramado' },
  { id: 'pula-medio', nome: 'Pula-pula médio', idade: 'De 3 a 10 anos', precoCentavos: 15000, estoque: 2, foto: 'pula-pula-medio', alt: 'Pula-pula com rede de proteção e escada em uma área coberta' },
  { id: 'casa-pequena', nome: 'Casa de bolinhas pequena', idade: 'De 2 a 8 anos', precoCentavos: 15000, estoque: 2, foto: 'casa-bolinha-pequena', alt: 'Casa de bolinhas com cobertura vermelha e verde' },
  { id: 'pula-grande', nome: 'Pula-pula grande', idade: 'Todas as idades', precoCentavos: 20000, estoque: 1, foto: 'pula-pula-grande', alt: 'Pula-pula grande ao lado de uma casa de bolinhas' },
  { id: 'casa-grande', nome: 'Casa de bolinhas grande', idade: 'De 2 a 8 anos', precoCentavos: 20000, estoque: 1, foto: 'casa-bolinha-grande', alt: 'Casa de bolinhas com cobertura amarela e azul em um pátio' },
]

export const emBreve = ['Futebol de sabão', 'Guerra de cotonete', 'Castelinho inflável', 'Touro mecânico', 'Pebolim', 'Fliperama', 'Máquina de algodão-doce']

// Sábado: tobogã reservado e só 1 pula-pula médio. Serve para ver os estados na prévia.
export function livresExemplo(data) {
  const sabado = new Date(`${data}T12:00:00`).getDay() === 6
  return Object.fromEntries(catalogoExemplo.map((b) => {
    if (sabado && b.id === 'toboga') return [b.id, 0]
    if (sabado && b.id === 'pula-medio') return [b.id, 1]
    return [b.id, b.estoque]
  }))
}
