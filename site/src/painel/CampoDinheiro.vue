<template>
  <div class="campo">
    <label :for="id">{{ rotulo }}</label>
    <input :id="id" :value="texto" inputmode="numeric" autocomplete="off" class="num" @input="digitar" />
  </div>
</template>

<script>
// Os dois últimos dígitos são centavos, como em maquininha: digitar 15000 vira 150,00.
export default {
  name: 'CampoDinheiro',
  props: { id: { type: String, required: true }, rotulo: { type: String, required: true }, modelValue: { type: Number, default: 0 } },
  emits: ['update:modelValue'],
  computed: {
    texto() { return (this.modelValue / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) },
  },
  methods: {
    digitar(ev) {
      const v = Math.min(Number(ev.target.value.replace(/\D/g, '')) || 0, 10000000)
      this.$emit('update:modelValue', v)
      this.$nextTick(() => { ev.target.value = this.texto })
    },
  },
}
</script>
