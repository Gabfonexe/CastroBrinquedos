<template>
  <Transition name="barra">
    <aside v-if="totalItens" class="barra escuro" aria-label="Seu pedido">
      <div class="barra__lona" aria-hidden="true"></div>
      <div class="faixa barra__linha">
        <div class="barra__texto" aria-live="polite">
          <p class="num"><strong>{{ total }}</strong></p>
          <p class="barra__detalhe">{{ totalItens }} {{ totalItens === 1 ? 'brinquedo' : 'brinquedos' }}, {{ quando }}</p>
        </div>
        <a class="botao botao--sol" :href="linkPedido" target="_blank" rel="noopener noreferrer"><Icone nome="whatsapp" /> Pedir orçamento</a>
      </div>
    </aside>
  </Transition>
</template>

<script>
import { mapState } from 'pinia'
import { dataCurta, dinheiro } from '../servicos/formato'
import { usePedido } from '../stores/pedido'
import Icone from './Icone.vue'

export default {
  name: 'BarraPedido',
  components: { Icone },
  computed: {
    ...mapState(usePedido, ['totalItens', 'totalCentavos', 'data', 'linkPedido']),
    total() { return dinheiro(this.totalCentavos) },
    quando() { return this.data ? dataCurta(this.data) : 'sem data' },
  },
}
</script>

<style scoped>
.barra { position: fixed; inset: auto 0 0; z-index: 30; background: var(--text); color: #fff; padding-bottom: env(safe-area-inset-bottom); }
.barra__lona { height: 16px; background: url('../assets/lona.svg') 0 0 / 80px 16px repeat-x; }
.barra__linha { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-block: 10px 14px; }
.barra__texto { line-height: 1.3; min-width: 0; }
.barra__texto strong { font: 600 var(--t-lg)/1.1 var(--titulo); }
.barra__detalhe { font-size: var(--t-sm); }
.botao { flex: none; padding-inline: 18px; }
.barra-enter-active, .barra-leave-active { transition: transform 240ms var(--saida), opacity 160ms; }
.barra-enter-from, .barra-leave-to { transform: translateY(100%); opacity: 0; }
@media (prefers-reduced-motion: reduce) { .barra-enter-from, .barra-leave-to { transform: none; } }
</style>
