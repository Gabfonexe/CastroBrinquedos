<template>
  <div>
    <div class="cabeca">
      <h1>Pedidos</h1>
      <button type="button" class="botao" @click="criando = true"><Icone nome="plus" /> Novo pedido</button>
    </div>
    <div class="cabeca">
      <div class="filtros" role="group" aria-label="Mostrar">
        <button type="button" :aria-pressed="!porMes" @click="porMes = false">Em aberto</button>
        <button type="button" :aria-pressed="porMes" @click="porMes = true">Por mês da festa</button>
      </div>
      <SeletorMes v-if="porMes" v-model="mes" />
    </div>
    <p v-if="erro" class="alerta" role="alert">{{ erro }}</p>
    <p v-if="!pronto && !erro" role="status" class="nada">Carregando...</p>
    <template v-else>
      <p v-if="!pedidos.length && !erro" class="nada">Nenhum pedido aqui.</p>
      <ul class="lista"><li v-for="p in pedidos" :key="p.id"><ItemPedido :pedido="p" @abrir="aberto = $event" /></li></ul>
    </template>
    <DetalhePedido v-if="pedidoAberto" :pedido="pedidoAberto" :recarregar="carregar" @fechar="aberto = ''" />
    <NovoPedido v-if="criando" @criado="carregar" @fechar="criando = false" />
  </div>
</template>

<script>
import Icone from '../componentes/Icone.vue'
import { pedir } from '../servicos/api'
import { comTentativa, mesAtual } from './comum'
import DetalhePedido from './DetalhePedido.vue'
import ItemPedido from './ItemPedido.vue'
import NovoPedido from './NovoPedido.vue'
import SeletorMes from './SeletorMes.vue'

export default {
  name: 'Pedidos',
  components: { DetalhePedido, Icone, ItemPedido, NovoPedido, SeletorMes },
  mixins: [comTentativa],
  data() { return { pedidos: [], pronto: false, aberto: '', porMes: false, mes: mesAtual(), criando: Boolean(this.$route.query.novo) } },
  computed: {
    pedidoAberto() { return this.pedidos.find((p) => p.id === this.aberto) },
    busca() { return this.porMes ? '?mes=' + this.mes : '' },
  },
  watch: { busca() { this.pronto = false; this.carregar() } },
  created() { this.carregar() },
  methods: {
    async carregar() {
      const busca = this.busca
      return this.tentar(async () => {
        const { pedidos } = await pedir('GET', '/painel/pedidos' + busca)
        if (busca === this.busca) { this.pedidos = pedidos; this.pronto = true }
      })
    },
  },
}
</script>
