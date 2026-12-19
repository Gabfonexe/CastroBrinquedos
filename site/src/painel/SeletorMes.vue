<template>
  <div class="mes" role="group" aria-label="Mês">
    <button type="button" class="so-icone" aria-label="Mês anterior" @click="mudar(-1)"><Icone nome="chevron-left" /></button>
    <span aria-live="polite">{{ nome }}</span>
    <button type="button" class="so-icone" aria-label="Próximo mês" @click="mudar(1)"><Icone nome="chevron-right" /></button>
  </div>
</template>

<script>
import Icone from '../componentes/Icone.vue'
import { mesPorExtenso, somarMeses } from './comum'

export default {
  name: 'SeletorMes',
  components: { Icone },
  props: { modelValue: { type: String, required: true } },
  emits: ['update:modelValue'],
  computed: { nome() { return mesPorExtenso(this.modelValue) } },
  methods: { mudar(n) { this.$emit('update:modelValue', somarMeses(this.modelValue, n)) } },
}
</script>

<style scoped>
.mes { display: flex; align-items: center; }
span { min-width: 10.5em; text-align: center; font-weight: 700; }
</style>
