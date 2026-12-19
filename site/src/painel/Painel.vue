<template>
  <div class="painel">
    <header class="barra-topo">
      <RouterLink to="/painel" class="marca"><img src="/logo.webp" alt="" width="165" height="168" /> Painel</RouterLink>
      <div>
        <RouterLink to="/painel/ajustes" class="so-icone" aria-label="Ajustes"><Icone nome="cog" /></RouterLink>
        <button type="button" class="so-icone" aria-label="Sair" @click="sair"><Icone nome="sign-out" /></button>
      </div>
    </header>
    <nav aria-label="Painel">
      <RouterLink v-for="i in menu" :key="i.para" :to="i.para" exact-active-class="atual" active-class=""><Icone :nome="i.icone" /><span>{{ i.nome }}</span></RouterLink>
    </nav>
    <main><RouterView /></main>
  </div>
</template>

<script>
import './painel.css'
import Icone from '../componentes/Icone.vue'
import { pedir } from '../servicos/api'

export default {
  name: 'Painel',
  components: { Icone },
  data: () => ({
    menu: [
      { para: '/painel', nome: 'Hoje', icone: 'home' },
      { para: '/painel/pedidos', nome: 'Pedidos', icone: 'list' },
      { para: '/painel/agenda', nome: 'Agenda', icone: 'calendar' },
      { para: '/painel/brinquedos', nome: 'Brinquedos', icone: 'box' },
      { para: '/painel/financeiro', nome: 'Financeiro', icone: 'wallet' },
    ],
  }),
  methods: {
    async sair() {
      await pedir('POST', '/painel/sair', {}).catch(() => {})
      this.$router.replace('/painel/entrar')
    },
  },
}
</script>

<style scoped>
.barra-topo { display: flex; justify-content: space-between; align-items: center; height: 60px; padding-inline: 20px; border-bottom: 1px solid var(--border); }
.barra-topo > div { display: flex; }
.marca { display: flex; align-items: center; gap: 10px; font: 600 var(--t-md)/1 var(--titulo); color: var(--text); text-decoration: none; min-height: 44px; }
.marca img { height: 44px; width: auto; }
.so-icone { color: var(--text); }
main { padding: 24px 20px 112px; max-width: 1080px; }
nav { position: fixed; inset: auto 0 0; z-index: 20; display: grid; grid-template-columns: repeat(5, 1fr); background: var(--text); padding-bottom: env(safe-area-inset-bottom); }
nav a { display: grid; justify-items: center; gap: 2px; padding: 9px 2px 8px; color: #fff; text-decoration: none; font-size: 0.75rem; font-weight: 600; min-height: 60px; }
nav a:focus-visible { outline-color: var(--sun); outline-offset: -3px; }
nav .atual { background: var(--accent); }
@media (min-width: 900px) {
  .painel { display: grid; grid-template-columns: 220px 1fr; grid-template-rows: 60px 1fr; background: linear-gradient(var(--text) 0 0) 0 60px / 220px 100% no-repeat var(--bg); }
  .barra-topo { grid-column: 1 / -1; }
  nav { position: sticky; top: 0; align-self: start; display: grid; grid-template-columns: 1fr; min-height: calc(100vh - 60px); align-content: start; gap: 4px; padding: 20px 12px; }
  nav a { display: flex; align-items: center; gap: 12px; min-height: 46px; padding: 8px 14px; font-size: 1rem; border-radius: var(--raio-p); }
  main { padding: 36px 48px 64px; }
}
</style>
