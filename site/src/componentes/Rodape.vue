<template>
  <footer class="rodape escuro">
    <div class="faixa rodape__grade">
      <div>
        <p class="rodape__nome">Castro Brinquedos</p>
        <p>Aluguel de brinquedos para festas de aniversário, escolas e empresas.</p>
      </div>
      <div>
        <h2>Atendimento</h2>
        <ul><li v-for="h in empresa.horarios" :key="h">{{ h }}</li></ul>
      </div>
      <div>
        <h2>Contato</h2>
        <ul>
          <li><Icone nome="map-marker" /> {{ empresa.cidade }}</li>
          <li><a :href="whats" target="_blank" rel="noopener noreferrer"><Icone nome="whatsapp" /> {{ telefone }}</a></li>
          <li><a :href="empresa.instagram" target="_blank" rel="noopener noreferrer"><Icone nome="instagram" /> @castrobrinquedos</a></li>
        </ul>
      </div>
    </div>
    <p class="faixa rodape__fim">© {{ ano }} Castro Brinquedos. Site por Gabriel Fonseca. <RouterLink to="/privacidade">Privacidade</RouterLink></p>
  </footer>
</template>

<script>
import { empresa, linkWhatsapp, telefoneBonito } from '../dados/empresa'
import Icone from './Icone.vue'

export default {
  name: 'Rodape',
  components: { Icone },
  data: () => ({ empresa, ano: new Date().getFullYear(), }),
  computed: {
    telefone() { return telefoneBonito(empresa.whatsapp) },
    whats() { return linkWhatsapp('Olá! Vim pelo site da Castro Brinquedos.') },
  },
}
</script>

<style scoped>
.rodape { background: var(--text); color: #fff; padding-block: 56px 28px; }
.rodape.com-barra { padding-bottom: 124px; }
.rodape__grade { display: grid; gap: 32px; }
.rodape__nome { font: 600 var(--t-xl)/1.1 var(--titulo); margin-bottom: 10px; }
.rodape__grade > div:first-child { max-width: 36ch; }
h2 { font-size: var(--t-md); margin-bottom: 8px; }
li { display: flex; align-items: center; gap: 8px; min-height: 32px; }
a { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; color: #fff; }
.rodape__fim { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ffffff33; font-size: var(--t-sm); }
@media (min-width: 900px) { .rodape__grade { grid-template-columns: 1.7fr 1fr 1fr; gap: 64px; } }
</style>
