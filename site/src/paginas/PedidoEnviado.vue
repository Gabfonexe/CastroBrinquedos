<template>
  <Topo />
  <main>
    <div class="lona" aria-hidden="true"></div>
    <div v-if="enviado" class="faixa enviado">
      <h1 ref="titulo" tabindex="-1">Pedido recebido!</h1>
      <p class="frase">Agora é só chamar no WhatsApp para combinar o pagamento e garantir {{ dia }}.</p>
      <a class="botao botao--whats" :href="enviado.link" target="_blank" rel="noopener noreferrer"><Icone nome="whatsapp" /> Continuar no WhatsApp</a>
      <p class="num dados">Protocolo <strong>{{ enviado.protocolo }}</strong>, total de <strong>{{ dinheiro(enviado.totalCentavos) }}</strong></p>
      <p class="nota">A data só fica reservada depois da confirmação do pagamento. Se preferir esperar, a gente chama você no horário de atendimento.</p>
      <RouterLink to="/">Voltar para o início</RouterLink>
    </div>
  </main>
  <Rodape />
</template>

<script>
import { mapState } from 'pinia'
import Icone from '../componentes/Icone.vue'
import Rodape from '../componentes/Rodape.vue'
import Topo from '../componentes/Topo.vue'
import { dataPorExtenso, dinheiro } from '../servicos/formato'
import { usePedido } from '../stores/pedido'

export default {
  name: 'PedidoEnviado',
  components: { Icone, Rodape, Topo },
  computed: {
    ...mapState(usePedido, ['enviado']),
    dia() { return dataPorExtenso(this.enviado.data) },
  },
  created() { if (!this.enviado) this.$router.replace('/') },
  mounted() { this.$refs.titulo?.focus() },
  methods: { dinheiro },
}
</script>

<style scoped>
.lona { height: 64px; background: url('../assets/lona.svg') 0 0 / 320px 64px repeat-x; }
.enviado { display: grid; gap: 20px; justify-items: start; padding-block: 48px 96px; }
h1 { font-size: var(--t-display); font-weight: 700; outline: none; }
.frase { font-size: var(--t-lg); line-height: 1.4; max-width: 34ch; }
.botao { min-height: 56px; font-size: var(--t-md); }
.dados { font-size: var(--t-md); }
.nota { color: var(--muted); max-width: 60ch; }
.enviado > a:last-child { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; }
@media (min-width: 900px) { .lona { height: 96px; background-size: 480px 96px; } }
</style>
