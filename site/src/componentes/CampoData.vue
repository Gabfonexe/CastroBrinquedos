<template>
  <form class="campo" novalidate @submit.prevent="enviar">
    <label :for="id">Que dia é a festa?</label>
    <div class="campo__linha">
      <input
        :id="id" v-model="valor" type="date" :min="dataMinima" :max="dataMaxima" required
        :aria-invalid="erro ? 'true' : undefined" :aria-describedby="erro ? `${id}-erro` : undefined"
      />
      <button class="botao" type="submit">{{ rotulo }}</button>
    </div>
    <p v-if="erro" :id="`${id}-erro`" class="campo__erro" role="alert">{{ erro }}</p>
  </form>
</template>

<script>
import { mapActions, mapState } from 'pinia'
import { usePedido } from '../stores/pedido'

export default {
  name: 'CampoData',
  props: {
    id: { type: String, required: true },
    rotulo: { type: String, default: 'Ver o que está livre' },
  },
  emits: ['definida'],
  data: () => ({ valor: '', erro: '' }),
  computed: { ...mapState(usePedido, ['data', 'dataMinima', 'dataMaxima']) },
  watch: {
    data: { immediate: true, handler(nova) { this.valor = nova } },
    valor() { this.erro = '' },
  },
  methods: {
    ...mapActions(usePedido, ['definirData']),
    async enviar() {
      if (!this.valor) { this.erro = 'Escolha o dia da festa.'; return }
      if (await this.definirData(this.valor)) this.$emit('definida')
      else this.erro = 'Escolha uma data a partir de amanhã, em até 12 meses.'
    },
  },
}
</script>

<style scoped>
label { display: block; font: 600 var(--t-lg)/1.2 var(--titulo); margin-bottom: 10px; }
.campo__linha { display: flex; flex-wrap: wrap; gap: 10px; }
input {
  flex: 1 1 170px; min-width: 0; min-height: 52px; padding: 8px 14px; background: #fff;
  border: 1.5px solid var(--campo-borda); border-radius: var(--raio-p); font-weight: 600;
}
input[aria-invalid] { border-color: var(--danger); }
.botao { flex: 1 1 190px; min-height: 52px; }
.campo__erro { margin-top: 8px; color: var(--danger); font-weight: 600; }
</style>
