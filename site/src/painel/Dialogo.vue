<template>
  <dialog ref="caixa" :aria-label="titulo" @close="$emit('fechar')" @click.self="fechar">
    <div class="miolo">
      <header>
        <h2>{{ titulo }}</h2>
        <button type="button" class="so-icone" aria-label="Fechar" @click="fechar"><Icone nome="times" /></button>
      </header>
      <slot />
    </div>
  </dialog>
</template>

<script>
import Icone from '../componentes/Icone.vue'

export default {
  name: 'Dialogo',
  components: { Icone },
  props: { titulo: { type: String, required: true } },
  emits: ['fechar'],
  mounted() { this.$refs.caixa.showModal() },
  methods: { fechar() { this.$refs.caixa.close() } },
}
</script>

<style scoped>
dialog { width: min(560px, 100%); max-width: 100%; max-height: 92dvh; margin: auto auto 0; padding: 0; border: 0; border-radius: var(--raio) var(--raio) 0 0; color: inherit; overflow: auto; }
dialog[open] { animation: sobe 240ms var(--saida); }
dialog::backdrop { background: rgb(36 16 79 / 0.55); }
.miolo { padding: 8px 20px 28px; }
header { display: flex; align-items: center; justify-content: space-between; gap: 12px; position: sticky; top: 0; background: #fff; padding-block: 8px; z-index: 1; }
@keyframes sobe { from { transform: translateY(24px); opacity: 0; } }
@media (min-width: 640px) { dialog { margin: auto; border-radius: var(--raio); } .miolo { padding-inline: 28px; } }
@media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } }
</style>
