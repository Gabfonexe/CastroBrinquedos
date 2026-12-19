<template>
  <div>
    <div class="cabeca">
      <h1>Brinquedos</h1>
      <button type="button" class="botao" @click="aberto = {}"><Icone nome="plus" /> Novo brinquedo</button>
    </div>
    <p v-if="erro" class="alerta" role="alert">{{ erro }}</p>
    <p v-if="!pronto && !erro" role="status" class="nada">Carregando...</p>
    <p v-if="pronto && !brinquedos.length" class="nada">Cadastre o primeiro brinquedo para ele aparecer no site.</p>
    <ul class="lista">
      <li v-for="b in brinquedos" :key="b.id">
        <button type="button" class="linha brinquedo" @click="aberto = b">
          <span class="miniatura"><Foto v-if="b.foto" :nome="b.foto" alt="" tamanhos="64px" :largura="64" :altura="64" /><img v-else class="sem-miniatura" src="/favicon.png" alt="" width="36" height="36" /></span>
          <span><strong>{{ b.nome }}</strong><br /><span class="discreto num">{{ estoque(b) }}</span></span>
          <span class="fim"><strong class="num">{{ b.precoCentavos ? dinheiro(b.precoCentavos) : 'Sem preço' }}</strong><br /><span class="selo" :class="'selo--' + b.situacao">{{ SITUACOES[b.situacao] }}</span></span>
        </button>
      </li>
    </ul>
    <EditarBrinquedo v-if="aberto" :brinquedo="aberto" :proxima-ordem="brinquedos.length + 1" @mudou="carregar" @fechar="aberto = null" />
  </div>
</template>

<script>
import Foto from '../componentes/Foto.vue'
import Icone from '../componentes/Icone.vue'
import { pedir } from '../servicos/api'
import { dinheiro } from '../servicos/formato'
import { comTentativa, SITUACOES } from './comum'
import EditarBrinquedo from './EditarBrinquedo.vue'

export default {
  name: 'Brinquedos',
  components: { EditarBrinquedo, Foto, Icone },
  mixins: [comTentativa],
  data: () => ({ SITUACOES, brinquedos: [], pronto: false, aberto: null }),
  created() { this.carregar() },
  methods: {
    dinheiro,
    estoque(b) {
      const un = `${b.estoqueTotal} ${b.estoqueTotal === 1 ? 'unidade' : 'unidades'}`
      return b.emManutencao ? `${un}, ${b.emManutencao} em manutenção` : un
    },
    async carregar() {
      await this.tentar(async () => {
        this.brinquedos = (await pedir('GET', '/painel/brinquedos')).brinquedos
        this.pronto = true
        if (this.aberto?.id) this.aberto = this.brinquedos.find((b) => b.id === this.aberto.id) ?? null
      })
    },
  },
}
</script>

<style scoped>
.brinquedo { grid-template-columns: 64px 1fr auto; }
.miniatura { width: 64px; height: 64px; border-radius: var(--raio-p); overflow: hidden; background: var(--surface); }
.miniatura :deep(img) { width: 64px; height: 64px; object-fit: cover; }
.miniatura .sem-miniatura { width: 36px; height: 36px; margin: 14px; object-fit: contain; }
</style>
