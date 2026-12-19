<template>
  <form class="secao" novalidate @submit.prevent="salvar">
    <h3>Estoque: <span class="num">{{ brinquedo.estoqueTotal }}</span></h3>
    <div class="dupla">
      <div class="campo"><label for="e-tipo">O que houve</label><select id="e-tipo" v-model="sinal"><option :value="1">Entrou</option><option :value="-1">Saiu</option></select></div>
      <div class="campo"><label for="e-qtd">Quantas</label><input id="e-qtd" v-model.number="qtd" type="number" min="1" inputmode="numeric" /></div>
    </div>
    <div class="campo"><label for="e-motivo">Motivo</label><input id="e-motivo" v-model="motivo" maxlength="80" placeholder="Comprei mais um, rasgou, vendi..." /></div>
    <Afetados v-model="ciente" :erro="erro" :codigo="codigoErro" :detalhes="detalhesErro" />
    <button class="botao botao--linha" :disabled="ocupado">Ajustar estoque</button>
  </form>
</template>

<script>
import { pedir } from '../servicos/api'
import Afetados from './Afetados.vue'
import { comTentativa } from './comum'

export default {
  name: 'AjustarEstoque',
  components: { Afetados },
  mixins: [comTentativa],
  props: { brinquedo: { type: Object, required: true } },
  emits: ['mudou'],
  data: () => ({ sinal: 1, qtd: 1, motivo: '', ciente: false }),
  methods: {
    async salvar() {
      const ok = await this.tentar(() => pedir('POST', `/painel/brinquedos/${this.brinquedo.id}/estoque`, { variacao: this.sinal * this.qtd, motivo: this.motivo, ciente: this.ciente }))
      if (!ok) return
      Object.assign(this, { sinal: 1, qtd: 1, motivo: '', ciente: false })
      this.$emit('mudou')
    },
  },
}
</script>

<style scoped>
form { border-top: 1px solid var(--border); padding-top: 20px; }
h3 { font-size: var(--t-md); margin-bottom: 12px; }
</style>
