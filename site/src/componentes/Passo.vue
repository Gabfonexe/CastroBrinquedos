<template>
  <div class="passo">
    <button type="button" :aria-label="`Tirar um ${brinquedo.nome}`" @click="definirQuantidade(brinquedo, quantidade - 1)"><Icone nome="minus" /></button>
    <span class="num" aria-live="polite"><span class="so-leitor">Quantidade: </span>{{ quantidade }}</span>
    <button type="button" :aria-label="`Mais um ${brinquedo.nome}`" :disabled="quantidade >= maximo(brinquedo)" @click="definirQuantidade(brinquedo, quantidade + 1)"><Icone nome="plus" /></button>
  </div>
</template>

<script>
import { mapActions, mapState } from 'pinia'
import { usePedido } from '../stores/pedido'
import Icone from './Icone.vue'

export default {
  name: 'Passo',
  components: { Icone },
  props: { brinquedo: { type: Object, required: true } },
  computed: {
    ...mapState(usePedido, ['quantidades']),
    quantidade() { return this.quantidades[this.brinquedo.id] || 0 },
  },
  methods: { ...mapActions(usePedido, ['definirQuantidade', 'maximo']) },
}
</script>

<style scoped>
.passo { flex: none; display: flex; align-items: center; border-radius: var(--raio-p); background: var(--accent); color: #fff; }
.passo button { display: grid; place-items: center; width: 46px; height: 48px; border: 0; background: none; transition: transform 120ms var(--saida); }
.passo button:active { transform: scale(0.9); }
.passo button:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
.passo > span { min-width: 22px; text-align: center; font-weight: 700; }
</style>
