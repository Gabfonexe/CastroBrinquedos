<template>
  <picture v-if="doSite">
    <source type="image/avif" :srcset="fontes('avif')" :sizes="tamanhos" />
    <img
      :sizes="tamanhos" :srcset="fontes('webp')" :src="`/fotos/${doSite}-820.webp`" :alt="alt"
      :width="largura" :height="altura" decoding="async"
      :loading="prioridade ? 'eager' : 'lazy'" :fetchpriority="prioridade ? 'high' : 'auto'"
    />
  </picture>
  <picture v-else-if="nome">
    <img :src="`/api/foto/${nome}`" :alt="alt" :width="largura" :height="altura" loading="lazy" decoding="async" />
  </picture>
  <span v-else class="sem-foto"><img src="/favicon.png" alt="" width="64" height="64" />Foto em breve</span>
</template>

<script>
export default {
  name: 'Foto',
  props: {
    // "local:nome" = foto que acompanha o site; outro valor = foto enviada pelo painel
    nome: { type: String, default: '' },
    alt: { type: String, required: true },
    tamanhos: { type: String, default: '100vw' },
    largura: { type: Number, default: 820 },
    altura: { type: Number, default: 1000 },
    prioridade: Boolean,
  },
  computed: {
    doSite() { return this.nome.startsWith('local:') ? this.nome.slice(6) : '' },
  },
  methods: {
    fontes(tipo) {
      return [480, 820].map((l) => `/fotos/${this.doSite}-${l}.${tipo} ${l}w`).join(', ')
    },
  },
}
</script>

<style scoped>
.sem-foto { display: grid; place-content: center; justify-items: center; gap: 8px; width: 100%; height: 100%; color: var(--muted); font-size: var(--t-sm); }
.sem-foto img { width: 64px !important; height: 64px !important; }
</style>
