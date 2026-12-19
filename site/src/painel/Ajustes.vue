<template>
  <div class="ajustes">
    <div class="cabeca"><h1>Ajustes</h1></div>
    <form v-if="f" novalidate @submit.prevent="salvar">
      <h2>No site</h2>
      <div class="campo"><label for="a-zap">WhatsApp da empresa</label><input id="a-zap" v-model="f.whatsapp" type="tel" maxlength="20" /></div>
      <div class="campo"><label for="a-hor">Horários (um por linha)</label><textarea id="a-hor" v-model="f.horarios" rows="4" maxlength="300"></textarea></div>
      <div class="campo"><label for="a-ant">Antecedência mínima, em dias</label><input id="a-ant" v-model.number="f.antecedenciaDias" type="number" min="0" max="30" inputmode="numeric" /></div>
      <div class="campo"><label for="a-mail">E-mail que recebe aviso de pedido novo</label><input id="a-mail" v-model="f.emailAviso" type="email" maxlength="120" /></div>
      <p v-if="erro" class="alerta" role="alert">{{ erro }}</p>
      <p v-if="salvo" role="status" class="salvo">Salvo. O site atualiza em até 1 minuto.</p>
      <button class="botao" :disabled="ocupado">Salvar</button>
    </form>
    <p v-else-if="erro" class="alerta" role="alert">{{ erro }}</p>
    <p v-else role="status" class="nada">Carregando...</p>
    <TrocarSenha />
  </div>
</template>

<script>
import { telefoneBonito } from '../dados/empresa'
import { pedir } from '../servicos/api'
import { comTentativa } from './comum'
import TrocarSenha from './TrocarSenha.vue'

export default {
  name: 'Ajustes',
  components: { TrocarSenha },
  mixins: [comTentativa],
  data: () => ({ f: null, salvo: false }),
  created() {
    this.tentar(async () => {
      const a = await pedir('GET', '/painel/ajustes')
      this.f = { ...a, whatsapp: telefoneBonito(a.whatsapp) }
    })
  },
  methods: {
    async salvar() { this.salvo = false; this.salvo = await this.tentar(() => pedir('PATCH', '/painel/ajustes', this.f)) },
  },
}
</script>

<style scoped>
.ajustes { max-width: 520px; }
h2 { margin-bottom: 16px; }
.salvo { font-weight: 600; color: var(--accent); margin-bottom: 12px; }
</style>
