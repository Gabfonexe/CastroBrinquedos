<template>
  <li class="cartao" :class="{ 'cartao--alto': destaque, 'cartao--fora': esgotado }">
    <div class="cartao__foto">
      <Foto :nome="brinquedo.foto" :alt="brinquedo.nome" tamanhos="(min-width: 900px) 420px, (min-width: 560px) 50vw, 100vw" />
      <p class="etiqueta num"><strong>{{ preco }}</strong> por dia</p>
    </div>
    <div class="cartao__corpo">
      <div>
        <h3>{{ brinquedo.nome }}</h3>
        <p v-if="brinquedo.idade" class="cartao__idade">{{ brinquedo.idade }}</p>
        <p v-if="brinquedo.descricao" class="cartao__descricao">{{ brinquedo.descricao }}</p>
        <p v-if="livres" class="cartao__livre" :class="{ 'cartao__livre--nao': esgotado }">{{ situacao }}</p>
      </div>
      <Passo v-if="quantidade" :brinquedo="brinquedo" />
      <button v-else type="button" class="botao botao--linha" :disabled="esgotado" :aria-label="esgotado ? `${brinquedo.nome} reservado` : `Adicionar ${brinquedo.nome}`" @click="definirQuantidade(brinquedo, 1)">
        <Icone v-if="!esgotado" nome="plus" /> {{ esgotado ? 'Reservado' : 'Adicionar' }}
      </button>
    </div>
  </li>
</template>

<script>
import { mapActions, mapState } from 'pinia'
import { dinheiro } from '../servicos/formato'
import { usePedido } from '../stores/pedido'
import Foto from './Foto.vue'
import Icone from './Icone.vue'
import Passo from './Passo.vue'

export default {
  name: 'CartaoBrinquedo',
  components: { Foto, Icone, Passo },
  props: { brinquedo: { type: Object, required: true }, destaque: Boolean },
  computed: {
    ...mapState(usePedido, ['livres', 'quantidades']),
    quantidade() { return this.quantidades[this.brinquedo.id] || 0 },
    max() { return this.maximo(this.brinquedo) },
    esgotado() { return this.max === 0 },
    preco() { return dinheiro(this.brinquedo.precoCentavos) },
    situacao() {
      if (this.esgotado) return 'Já reservado nessa data'
      return this.max === 1 ? '1 livre nessa data' : `${this.max} livres nessa data`
    },
  },
  methods: { ...mapActions(usePedido, ['definirQuantidade', 'maximo']) },
}
</script>

<style scoped>
.cartao { display: flex; flex-direction: column; min-width: 0; }
.cartao__foto { position: relative; overflow: hidden; border-radius: var(--raio); background: var(--surface); aspect-ratio: 4 / 3; }
.cartao__foto :deep(picture) { display: block; height: 100%; }
.cartao__foto :deep(img) { width: 100%; height: 100%; object-fit: cover; }
.cartao--fora :deep(img) { filter: grayscale(0.85); opacity: 0.7; }
.etiqueta { position: absolute; left: 0; bottom: 16px; background: var(--sun); padding: 6px 14px 6px 12px; border-radius: 0 var(--raio-p) var(--raio-p) 0; font-size: var(--t-sm); line-height: 1.3; }
.etiqueta strong { font: 600 var(--t-lg)/1 var(--titulo); }
.cartao__corpo { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding-top: 14px; }
h3 { font-size: var(--t-lg); }
.cartao__idade { color: var(--muted); margin-top: 2px; }
.cartao__descricao { font-size: var(--t-sm); margin-top: 4px; }
.cartao__livre { font-size: var(--t-sm); font-weight: 700; color: var(--accent); }
.cartao__livre--nao { color: var(--danger); }
.botao { flex: none; padding-inline: 16px; }
@media (min-width: 900px) {
  .cartao--alto { grid-row: span 2; }
  .cartao--alto .cartao__foto { flex: 1; aspect-ratio: auto; min-height: 0; }
  .cartao--alto .cartao__foto :deep(picture) { position: absolute; inset: 0; }
}
</style>
