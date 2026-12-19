<template>
  <svg class="icone" aria-hidden="true"><use :href="`/icones.svg#${nome}`" /></svg>
</template>

<script>
export default {
  name: 'Icone',
  props: { nome: { type: String, required: true } },
}
</script>
