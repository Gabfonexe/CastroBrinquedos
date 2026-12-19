import { defineStore } from 'pinia'
import { linkWhatsapp } from '../dados/empresa'
import { listarBrinquedos, livresNoDia } from '../servicos/api'
import { dataCurta, dataIso, dinheiro, somarDias } from '../servicos/formato'

export const usePedido = defineStore('pedido', {
  state: () => ({
    brinquedos: [],
    carregando: true,
    falhou: false,
    data: '',
    livres: null, // null = data não escolhida ou consulta indisponível
    quantidades: {},
    aviso: '',
  }),
  getters: {
    dataMinima: () => dataIso(somarDias(new Date(), 1)),
    dataMaxima: () => dataIso(somarDias(new Date(), 365)),
    // Com a data escolhida, o que está livre vem primeiro (a ordem do cadastro é mantida).
    vitrine(state) {
      if (!state.livres) return state.brinquedos
      const livre = (b) => state.livres[b.id] > 0
      return [...state.brinquedos.filter(livre), ...state.brinquedos.filter((b) => !livre(b))]
    },
    itens(state) {
      return state.brinquedos
        .filter((b) => state.quantidades[b.id] > 0)
        .map((b) => ({ ...b, quantidade: state.quantidades[b.id] }))
    },
    totalItens() {
      return this.itens.reduce((s, i) => s + i.quantidade, 0)
    },
    // Só para mostrar na tela: o valor que vale é calculado no servidor.
    totalCentavos() {
      return this.itens.reduce((s, i) => s + i.quantidade * i.precoCentavos, 0)
    },
    linkPedido() {
      const linhas = this.itens.map((i) => `- ${i.quantidade}x ${i.nome}`)
      const quando = this.data ? ` para o dia ${dataCurta(this.data)}` : ''
      return linkWhatsapp(`Olá! Quero um orçamento${quando}:\n${linhas.join('\n')}\nTotal no site: ${dinheiro(this.totalCentavos)}`)
    },
  },
  actions: {
    async carregar() {
      this.carregando = true
      this.falhou = false
      try {
        this.brinquedos = await listarBrinquedos()
      } catch {
        this.falhou = true
      } finally {
        this.carregando = false
      }
    },
    maximo(b) {
      return this.livres ? (this.livres[b.id] ?? 0) : b.estoque
    },
    definirQuantidade(b, quantidade) {
      this.aviso = ''
      this.quantidades[b.id] = Math.min(Math.max(0, quantidade), this.maximo(b))
    },
    async definirData(data) {
      if (data < this.dataMinima || data > this.dataMaxima) return false
      this.data = data
      this.livres = null
      this.aviso = ''
      let livres = null
      try {
        livres = await livresNoDia(data)
      } catch {
        // Sem consulta, a pessoa continua o pedido e a data é confirmada no atendimento.
      }
      if (this.data !== data) return true // trocou a data enquanto buscava
      this.livres = livres ?? null
      this.ajustarAoEstoque()
      return true
    },
    ajustarAoEstoque() {
      const mudou = []
      for (const i of this.itens) {
        const max = this.maximo(i)
        if (i.quantidade > max) {
          this.quantidades[i.id] = max
          mudou.push(max ? `${i.nome} (só ${max} livre)` : `${i.nome} (reservado)`)
        }
      }
      if (mudou.length) this.aviso = `Nessa data mudou no seu pedido: ${mudou.join(', ')}.`
    },
  },
})
