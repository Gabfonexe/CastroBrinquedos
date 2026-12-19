<template>
  <div v-if="erro" class="alerta" role="alert">
    {{ erro }}
    <template v-if="codigo === 'AFETA_PEDIDOS'">
      <ul><li v-for="d in detalhes" :key="d.protocolo">{{ dataCurta(d.data) }}: {{ d.nome }} ({{ d.protocolo }})</li></ul>
      <label class="marcar"><input type="checkbox" :checked="modelValue" @change="$emit('update:modelValue', $event.target.checked)" /> Vou falar com eles. Salvar mesmo assim</label>
    </template>
  </div>
</template>

<script>
import { dataCurta } from '../servicos/formato'

// Mostra o erro e, se a mudança prejudica pedidos confirmados, pede ciência.
export default {
  name: 'Afetados',
  props: { erro: { type: String, default: '' }, codigo: { type: String, default: '' }, detalhes: { type: Array, default: null }, modelValue: Boolean },
  emits: ['update:modelValue'],
  methods: { dataCurta },
}
</script>
