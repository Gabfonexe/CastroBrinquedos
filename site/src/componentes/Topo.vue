<template>
  <p v-if="exemplo" class="previa">Prévia: preços, estoque e datas livres são exemplos.</p>
  <header class="topo">
    <div class="faixa topo__linha">
      <RouterLink to="/" class="topo__logo"><img src="/logo.webp" alt="Castro Brinquedos, início" width="165" height="168" /></RouterLink>
      <nav aria-label="Principal" class="topo__nav">
        <RouterLink :to="{ path: '/', hash: '#brinquedos' }">Brinquedos</RouterLink>
        <RouterLink :to="{ path: '/', hash: '#como-funciona' }">Como funciona</RouterLink>
        <RouterLink :to="{ path: '/', hash: '#duvidas' }">Dúvidas</RouterLink>
      </nav>
      <a class="botao botao--whats" :href="whats" target="_blank" rel="noopener noreferrer">
        <Icone nome="whatsapp" /> WhatsApp
      </a>
    </div>
  </header>
</template>

<script>
import { mapState } from 'pinia'
import Icone from './Icone.vue'
import { linkWhatsapp } from '../dados/empresa'
import { usePedido } from '../stores/pedido'

export default {
  name: 'Topo',
  components: { Icone },
  computed: {
    ...mapState(usePedido, ['exemplo']),
    whats() { return linkWhatsapp('Olá! Vim pelo site e quero alugar brinquedos para uma festa.') },
  },
}
</script>

<style scoped>
.previa { background: var(--text); color: #fff; text-align: center; font-size: var(--t-sm); padding: 6px 16px; }
.topo { position: sticky; top: 0; z-index: 20; background: var(--bg); }
.topo__linha { display: flex; align-items: center; justify-content: space-between; gap: 32px; height: var(--topo); }
.topo__logo img { height: 60px; width: auto; }
.topo__nav { display: none; gap: 32px; margin-left: auto; }
.topo__nav a { display: flex; align-items: center; min-height: 44px; color: var(--text); font-weight: 600; text-decoration: none; }
@media (hover: hover) { .topo__nav a:hover { color: var(--accent); text-decoration: underline; } }
@media (min-width: 820px) { .topo__nav { display: flex; } }
</style>
