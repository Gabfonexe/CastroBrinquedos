<template>
  <button type="button" class="linha" @click="$emit('abrir', pedido.id)">
    <span><strong>{{ pedido.nome }}</strong> <span class="selo" :class="'selo--' + pedido.status">{{ STATUS[pedido.status] }}</span></span>
    <strong class="num fim">{{ dinheiro(pedido.totalCentavos) }}</strong>
    <span class="discreto">{{ semData ? pedido.bairro : dataCurta(pedido.data) }} · {{ itens }}</span>
    <span class="discreto num fim">{{ falta }}</span>
  </button>
</template>

<script>
import { dataCurta, dinheiro } from '../servicos/formato'
import { STATUS } from './comum'

export default {
  name: 'ItemPedido',
  props: { pedido: { type: Object, required: true }, semData: Boolean },
  emits: ['abrir'],
  data: () => ({ STATUS }),
  computed: {
    itens() { return this.pedido.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(', ') },
    falta() {
      const f = this.pedido.totalCentavos - this.pedido.pagoCentavos
      if (this.pedido.status === 'cancelado') return this.pedido.pagoCentavos ? `pago ${dinheiro(this.pedido.pagoCentavos)}` : ''
      return f > 0 ? `falta ${dinheiro(f)}` : 'pago'
    },
  },
  methods: { dataCurta, dinheiro },
}
</script>
