import { defineStore } from 'pinia'
import { empresa, linkWhatsapp } from '../dados/empresa'
import { enviarPedido, listarCatalogo, livresNoDia } from '../servicos/api'
import { dataCurta, dataIso, dinheiro, somarDias } from '../servicos/formato'

const GUARDADO = 'castro-pedido'
const lerGuardado = () => {
  try { return JSON.parse(sessionStorage.getItem(GUARDADO)) ?? {} } catch { return {} }
}
const clienteVazio = () => ({ nome: '', telefone: '', email: '', bairro: '', mensagem: '' })

export const usePedido = defineStore('pedido', {
  state: () => ({
    brinquedos: [],
    emBreve: [],
    exemplo: false,
    antecedenciaDias: 1,
    carregando: true,
    falhou: false,
    data: '',
    livres: null, // null = data não escolhida ou consulta indisponível
    quantidades: {},
    aviso: '',
    cliente: clienteVazio(), // só na memória: dado pessoal não vai para o navegador guardar
    chave: '',
    enviado: null,
  }),
  getters: {
    dataMinima: (s) => dataIso(somarDias(new Date(), s.antecedenciaDias)),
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
    resumo() {
      const linhas = this.itens.map((i) => `- ${i.quantidade}x ${i.nome}`)
      const quando = this.data ? `Data: ${dataCurta(this.data)}\n` : ''
      return `${quando}${linhas.join('\n')}\nTotal: ${dinheiro(this.totalCentavos)}`
    },
    linkPedido() {
      return linkWhatsapp(`Olá! Quero um orçamento.\n${this.resumo}`)
    },
  },
  actions: {
    async carregar() {
      if (this.brinquedos.length) return
      this.carregando = true
      this.falhou = false
      try {
        const c = await listarCatalogo()
        Object.assign(empresa, c.empresa)
        this.$patch({ brinquedos: c.brinquedos, emBreve: c.emBreve, exemplo: c.exemplo, antecedenciaDias: c.antecedenciaDias })
        this.retomar()
      } catch {
        this.falhou = true
      } finally {
        this.carregando = false
      }
    },
    retomar() {
      const { data, quantidades } = lerGuardado()
      if (!this.totalItens && quantidades) this.quantidades = { ...quantidades }
      if (!this.data && data) this.definirData(data)
      else this.ajustarAoEstoque()
    },
    guardar() {
      sessionStorage.setItem(GUARDADO, JSON.stringify({ data: this.data, quantidades: this.quantidades }))
    },
    maximo(b) {
      return this.livres ? (this.livres[b.id] ?? 0) : b.estoque
    },
    definirQuantidade(b, quantidade) {
      this.aviso = ''
      this.quantidades[b.id] = Math.min(Math.max(0, quantidade), this.maximo(b))
      this.guardar()
    },
    async definirData(data) {
      if (data < this.dataMinima || data > this.dataMaxima) return false
      this.data = data
      this.livres = null
      this.aviso = ''
      this.guardar()
      let livres = null
      try {
        livres = await livresNoDia(data)
      } catch {
        // Sem consulta, a pessoa continua o pedido; o servidor confere de novo no envio.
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
      this.guardar()
    },
    async enviar(armadilha) {
      // A mesma chave vale para novas tentativas: se a resposta se perder, não duplica.
      this.chave ||= crypto.randomUUID()
      try {
        const r = await enviarPedido({
          data: this.data,
          itens: this.itens.map(({ id, quantidade }) => ({ id, quantidade })),
          ...this.cliente,
          chave: this.chave,
          armadilha,
        })
        this.enviado = {
          ...r,
          data: this.data,
          link: linkWhatsapp(`Olá! Acabei de enviar o pedido ${r.protocolo} pelo site.\n${this.resumo}`),
        }
        this.$patch({ quantidades: {}, data: '', livres: null, cliente: clienteVazio(), chave: '' })
        sessionStorage.removeItem(GUARDADO)
      } catch (e) {
        if (e.codigo === 'CONFLITO') await this.definirData(this.data)
        throw e
      }
    },
  },
})
