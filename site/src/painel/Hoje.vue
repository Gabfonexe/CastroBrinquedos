<template>
  <div>
    <div class="cabeca">
      <h1>{{ titulo }}</h1>
      <RouterLink class="botao" to="/painel/pedidos?novo=1"><Icone nome="plus" /> Novo pedido</RouterLink>
    </div>
    <p v-if="erro" class="alerta" role="alert">{{ erro }}</p>
    <p v-if="!pronto && !erro" role="status" class="nada">Carregando...</p>
    <template v-if="pronto">
      <section v-for="g in grupos" :key="g.titulo" class="secao">
        <h2>{{ g.titulo }}</h2>
        <p v-if="!g.pedidos.length" class="nada">{{ g.vazio }}</p>
        <ul v-else class="lista"><li v-for="p in g.pedidos" :key="p.id"><ItemPedido :pedido="p" :sem-data="g.semData" @abrir="aberto = $event" /></li></ul>
      </section>
    </template>
    <DetalhePedido v-if="pedidoAberto" :pedido="pedidoAberto" :recarregar="carregar" @fechar="aberto = ''" />
  </div>
</template>

<script>
import Icone from '../componentes/Icone.vue'
import { pedir } from '../servicos/api'
import { dataIso, dataPorExtenso, somarDias } from '../servicos/formato'
import { comTentativa, hoje } from './comum'
import DetalhePedido from './DetalhePedido.vue'
import ItemPedido from './ItemPedido.vue'

export default {
  name: 'Hoje',
  components: { DetalhePedido, Icone, ItemPedido },
  mixins: [comTentativa],
  data: () => ({ pedidos: [], pronto: false, aberto: '' }),
  computed: {
    titulo() { const t = dataPorExtenso(hoje()); return t[0].toUpperCase() + t.slice(1) },
    pedidoAberto() { return this.pedidos.find((p) => p.id === this.aberto) },
    grupos() {
      const dia = hoje()
      const semana = dataIso(somarDias(new Date(), 7))
      const conf = this.pedidos.filter((p) => p.status === 'confirmado')
      const atrasados = conf.filter((p) => p.data < dia)
      return [
        { titulo: 'Festas de hoje', pedidos: conf.filter((p) => p.data === dia), semData: true, vazio: 'Nenhuma festa hoje.' },
        { titulo: 'Pedidos para responder', pedidos: this.pedidos.filter((p) => p.status === 'novo'), vazio: 'Tudo respondido.' },
        ...(atrasados.length ? [{ titulo: 'Já aconteceram: confira o pagamento e conclua', pedidos: atrasados }] : []),
        { titulo: 'Próximos 7 dias', pedidos: conf.filter((p) => p.data > dia && p.data <= semana), vazio: 'Nenhuma festa confirmada nos próximos dias.' },
      ]
    },
  },
  created() { this.carregar() },
  methods: {
    async carregar() {
      return this.tentar(async () => { this.pedidos = (await pedir('GET', '/painel/pedidos')).pedidos; this.pronto = true })
    },
  },
}
</script>
