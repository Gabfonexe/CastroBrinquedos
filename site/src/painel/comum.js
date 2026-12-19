import { dataIso } from '../servicos/formato'

export const STATUS = { novo: 'Novo', em_contato: 'Em contato', confirmado: 'Confirmado', concluido: 'Concluído', cancelado: 'Cancelado' }
export const FORMAS = { pix: 'PIX', transferencia: 'Transferência', cartao: 'Cartão', dinheiro: 'Dinheiro' }
export const CATEGORIAS = { combustivel: 'Combustível', manutencao: 'Manutenção', ajudante: 'Ajudante', compra: 'Compra de brinquedo', outros: 'Outros' }
export const SITUACOES = { publicado: 'No site', em_breve: 'Em breve', oculto: 'Oculto' }

export const hoje = () => dataIso(new Date())
export const mesAtual = () => hoje().slice(0, 7)
export function somarMeses(mes, n) {
  const [a, m] = mes.split('-').map(Number)
  return dataIso(new Date(a, m - 1 + n, 1)).slice(0, 7)
}
export function mesPorExtenso(mes, curto = false) {
  const [a, m] = mes.split('-').map(Number)
  return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', curto ? { month: 'short' } : { month: 'long', year: 'numeric' }).replace('.', '')
}

// Mixin das telas do painel: estado de espera, erro na tela e volta ao login se a sessão acabou.
export const comTentativa = {
  data: () => ({ ocupado: false, erro: '', codigoErro: '', detalhesErro: null }),
  methods: {
    limparErro() { this.erro = ''; this.codigoErro = ''; this.detalhesErro = null },
    async tentar(fn) {
      this.ocupado = true
      this.limparErro()
      try {
        await fn()
        return true
      } catch (e) {
        if (e.codigo === 'SESSAO') this.$router.replace('/painel/entrar')
        this.erro = e.message
        this.codigoErro = e.codigo ?? ''
        this.detalhesErro = e.detalhes ?? null
        return false
      } finally {
        this.ocupado = false
      }
    },
  },
}
