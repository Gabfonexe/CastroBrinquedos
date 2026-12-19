class ErroApi extends Error {
  constructor(codigo, mensagem, detalhes) {
    super(mensagem)
    this.codigo = codigo
    this.detalhes = detalhes
  }
}

const invalido = (msg) => { throw new ErroApi('INVALIDO', msg) }

// Tipos de campo. Cada um recebe o valor bruto e devolve o valor limpo, ou recusa.
const campo = {
  texto: (rotulo, { min = 0, max = 200, linhas = false } = {}) => (v) => {
    if (v === undefined || v === null) v = ''
    if (typeof v !== 'string') invalido(rotulo + ' inválido.')
    // remove caracteres de controle; quebra de linha só onde faz sentido
    let s = v.replace(linhas ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, ' ').trim()
    if (s.length < min) invalido(min > 1 ? `${rotulo}: escreva pelo menos ${min} letras.` : `Preencha: ${rotulo}.`)
    if (s.length > max) invalido(`${rotulo}: no máximo ${max} caracteres.`)
    return s
  },
  inteiro: (rotulo, min, max) => (v) => {
    if (!Number.isInteger(v) || v < min || v > max) invalido(`${rotulo}: use um número de ${min} a ${max}.`)
    return v
  },
  dinheiro: (rotulo, min = 1) => (v) => {
    if (!Number.isInteger(v) || v < min || v > 10000000) invalido(`${rotulo}: valor inválido.`)
    return v
  },
  opcao: (rotulo, lista) => (v) => {
    if (!lista.includes(v)) invalido(rotulo + ' inválido.')
    return v
  },
  data: (rotulo) => (v) => {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || somarDiasIso(v, 0) !== v) invalido(rotulo + ' inválida.')
    return v
  },
  mes: () => (v) => {
    if (typeof v !== 'string' || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(v)) invalido('Mês inválido.')
    return v
  },
  id: (rotulo, { vazio = false } = {}) => (v) => {
    if (vazio && (v === '' || v === undefined || v === null)) return ''
    if (typeof v !== 'string' || !/^[\w:-]{1,64}$/.test(v)) invalido(rotulo + ' inválido.')
    return v
  },
  telefone: () => (v) => {
    let d = String(v === undefined || v === null ? '' : v).replace(/\D/g, '')
    if (d.length > 11 && d.startsWith('55')) d = d.slice(2)
    if (!/^[1-9]{2}\d{8,9}$/.test(d)) invalido('Celular: informe DDD e número.')
    return d
  },
  email: () => (v) => {
    const s = String(v === undefined || v === null ? '' : v).trim().toLowerCase()
    if (s && (s.length > 120 || !/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/.test(s))) invalido('E-mail inválido.')
    return s
  },
  simNao: () => (v) => v === true,
  itens: () => (v) => {
    if (!Array.isArray(v) || !v.length || v.length > 30) invalido('Escolha pelo menos um brinquedo.')
    const itens = v.map((i) => validar(i, { id: campo.id('Brinquedo'), quantidade: campo.inteiro('Quantidade', 1, 50) }))
    if (new Set(itens.map((i) => i.id)).size !== itens.length) invalido('Brinquedo repetido no pedido.')
    return itens
  },
}

// Só os campos do esquema passam. Campo desconhecido é recusado, não ignorado.
function validar(dados, esquema) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) invalido('Dados inválidos.')
  const extra = Object.keys(dados).find((c) => !Object.prototype.hasOwnProperty.call(esquema, c))
  if (extra) invalido('Campo não permitido.')
  const limpo = {}
  Object.keys(esquema).forEach((c) => { limpo[c] = esquema[c](dados[c]) })
  return limpo
}
