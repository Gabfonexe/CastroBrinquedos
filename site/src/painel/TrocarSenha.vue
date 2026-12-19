<template>
  <form class="secao" novalidate @submit.prevent="salvar">
    <h2>Trocar senha</h2>
    <input type="text" autocomplete="username" value="painel" hidden />
    <div class="campo"><label for="s-atual">Senha atual</label><input id="s-atual" v-model="atual" type="password" autocomplete="current-password" /></div>
    <div class="campo"><label for="s-nova">Senha nova, com 12 caracteres ou mais</label><input id="s-nova" v-model="nova" type="password" autocomplete="new-password" maxlength="64" /></div>
    <p v-if="erro" class="alerta" role="alert">{{ erro }}</p>
    <p v-if="salvo" role="status">Senha trocada. Os outros aparelhos foram desconectados.</p>
    <button class="botao botao--linha" :disabled="ocupado || !atual || !nova">Trocar senha</button>
  </form>
</template>

<script>
import { pedir } from '../servicos/api'
import { comTentativa } from './comum'

export default {
  name: 'TrocarSenha',
  mixins: [comTentativa],
  data: () => ({ atual: '', nova: '', salvo: false }),
  methods: {
    async salvar() {
      this.salvo = await this.tentar(() => pedir('POST', '/painel/senha', { atual: this.atual, nova: this.nova }))
      if (this.salvo) { this.atual = ''; this.nova = '' }
    },
  },
}
</script>

<style scoped>
h2 { margin-bottom: 16px; }
</style>
