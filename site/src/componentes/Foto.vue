<template>
  <picture>
    <source type="image/avif" :srcset="fontes('avif')" :sizes="tamanhos" />
    <img
      :sizes="tamanhos" :srcset="fontes('webp')" :src="`/fotos/${nome}-820.webp`" :alt="alt"
      :width="largura" :height="altura" decoding="async"
      :loading="prioridade ? 'eager' : 'lazy'" :fetchpriority="prioridade ? 'high' : 'auto'"
    />
  </picture>
</template>

<script>
export default {
  name: 'Foto',
  props: {
    nome: { type: String, required: true },
    alt: { type: String, required: true },
    tamanhos: { type: String, default: '100vw' },
    largura: { type: Number, default: 820 },
    altura: { type: Number, default: 1000 },
    prioridade: Boolean,
  },
  methods: {
    fontes(tipo) {
      return [480, 820].map((l) => `/fotos/${this.nome}-${l}.${tipo} ${l}w`).join(', ')
    },
  },
}
</script>
