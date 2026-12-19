<template>
  <div>
    <div class="cabeca"><h1>Agenda</h1><SeletorMes v-model="mes" /></div>
    <p v-if="erro && !diaAberto" class="alerta" role="alert">{{ erro }}</p>
    <div class="calendario" :aria-busy="ocupado">
      <span v-for="d in ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']" :key="d" class="semana">{{ d }}</span>
      <button
        v-for="(d, i) in dias" :key="d.data" type="button" class="dia"
        :class="{ 'dia--hoje': d.data === hoje(), 'dia--bloqueado': d.fechado }" :style="i ? null : { gridColumnStart: d.coluna }"
        :aria-label="`${dataPorExtenso(d.data)}: ${d.resumo}`" @click="abrirDia(d.data)"
      >
        <span class="num">{{ Number(d.data.slice(8)) }}</span>
        <span v-if="d.festas" class="festas num">{{ d.festas }}<span class="so-estreito"> {{ d.festas === 1 ? 'festa' : 'festas' }}</span></span>
        <Icone v-if="d.fechado" nome="ban" />
        <span v-else-if="d.pendentes" class="pendente" aria-hidden="true"></span>
      </button>
    </div>
    <ul class="legenda discreto">
      <li><span class="festas num">1</span> festas confirmadas</li>
      <li><span class="pendente"></span> pedido sem confirmação</li>
      <li><Icone nome="ban" /> dia fechado</li>
    </ul>

    <Dialogo v-if="diaAberto && !pedidoAberto" :titulo="dataPorExtenso(diaAberto)" @fechar="fecharDia">
      <p v-if="!doDia.length" class="nada">Nenhum pedido nesse dia.</p>
      <ul v-else class="lista"><li v-for="p in doDia" :key="p.id"><ItemPedido :pedido="p" sem-data @abrir="aberto = $event" /></li></ul>
      <ul v-if="bloqueiosDoDia.length" class="lista">
        <li v-for="b in bloqueiosDoDia" :key="b.id" class="linha">
          <span><strong>{{ b.brinquedoId ? nomeDe(b.brinquedoId) : 'Dia todo' }} bloqueado</strong><br /><span class="discreto">{{ b.motivo }}</span></span>
          <button type="button" class="botao botao--linha" :disabled="ocupado" @click="liberar(b.id)">Liberar</button>
        </li>
      </ul>
      <form v-if="diaAberto >= hoje()" class="secao" novalidate @submit.prevent="bloquear">
        <h3>Bloquear</h3>
        <div class="campo"><label for="bl-q">O quê</label><select id="bl-q" v-model="novo.brinquedoId"><option value="">O dia todo</option><option v-for="b in brinquedos" :key="b.id" :value="b.id">{{ b.nome }}</option></select></div>
        <div class="campo"><label for="bl-m">Motivo (só você vê)</label><input id="bl-m" v-model="novo.motivo" maxlength="80" /></div>
        <Afetados v-model="ciente" :erro="erro" :codigo="codigoErro" :detalhes="detalhesErro" />
        <button class="botao" :disabled="ocupado">Bloquear</button>
      </form>
    </Dialogo>
    <DetalhePedido v-if="pedidoAberto" :pedido="pedidoAberto" :recarregar="carregar" @fechar="aberto = ''" />
  </div>
</template>

<script>
import Icone from '../componentes/Icone.vue'
import { pedir } from '../servicos/api'
import { dataPorExtenso } from '../servicos/formato'
import Afetados from './Afetados.vue'
import { comTentativa, hoje, mesAtual } from './comum'
import DetalhePedido from './DetalhePedido.vue'
import Dialogo from './Dialogo.vue'
import ItemPedido from './ItemPedido.vue'
import SeletorMes from './SeletorMes.vue'

export default {
  name: 'Agenda',
  components: { Afetados, DetalhePedido, Dialogo, Icone, ItemPedido, SeletorMes },
  mixins: [comTentativa],
  data: () => ({ mes: mesAtual(), pedidos: [], bloqueios: [], brinquedos: [], diaAberto: '', aberto: '', novo: { brinquedoId: '', motivo: '' }, ciente: false }),
  computed: {
    dias() {
      const [a, m] = this.mes.split('-').map(Number)
      return Array.from({ length: new Date(a, m, 0).getDate() }, (_, i) => {
        const data = `${this.mes}-${String(i + 1).padStart(2, '0')}`
        const ps = this.pedidos.filter((p) => p.data === data)
        const festas = ps.filter((p) => ['confirmado', 'concluido'].includes(p.status)).length
        const pendentes = ps.filter((p) => ['novo', 'em_contato'].includes(p.status)).length
        const fechado = this.bloqueios.some((b) => b.data === data && !b.brinquedoId)
        const resumo = [festas && `${festas} confirmadas`, pendentes && `${pendentes} pendentes`, fechado && 'fechado'].filter(Boolean).join(', ') || 'livre'
        return { data, festas, pendentes, fechado, resumo, coluna: new Date(a, m - 1, i + 1).getDay() + 1 }
      })
    },
    doDia() { return this.pedidos.filter((p) => p.data === this.diaAberto && p.status !== 'cancelado') },
    bloqueiosDoDia() { return this.bloqueios.filter((b) => b.data === this.diaAberto) },
    pedidoAberto() { return this.pedidos.find((p) => p.id === this.aberto) },
  },
  watch: { mes() { this.pedidos = []; this.bloqueios = []; this.carregar() } },
  async created() {
    await this.carregar()
    await this.tentar(async () => { this.brinquedos = (await pedir('GET', '/painel/brinquedos')).brinquedos.filter((b) => b.situacao === 'publicado') })
  },
  methods: {
    dataPorExtenso, hoje,
    nomeDe(id) { return this.brinquedos.find((b) => b.id === id)?.nome ?? 'Brinquedo' },
    async carregar() {
      const { mes } = this
      return this.tentar(async () => {
        const [p, b] = await Promise.all([pedir('GET', '/painel/pedidos?mes=' + mes), pedir('GET', '/painel/bloqueios?mes=' + mes)])
        if (mes === this.mes) { this.pedidos = p.pedidos; this.bloqueios = b.bloqueios }
      })
    },
    abrirDia(data) { this.limparErro(); this.ciente = false; this.novo = { brinquedoId: '', motivo: '' }; this.diaAberto = data },
    fecharDia() { if (!this.aberto) this.diaAberto = '' },
    async bloquear() {
      if (await this.tentar(() => pedir('POST', '/painel/bloqueios', { data: this.diaAberto, ...this.novo, ciente: this.ciente }))) {
        this.abrirDia(this.diaAberto)
        await this.carregar()
      }
    },
    async liberar(id) { if (await this.tentar(() => pedir('DELETE', '/painel/bloqueios/' + id))) await this.carregar() },
  },
}
</script>

<style scoped>
.calendario { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.calendario[aria-busy='true'] { opacity: 0.6; }
.semana { text-align: center; font-size: var(--t-sm); font-weight: 600; color: var(--muted); padding-block: 6px; }
.dia { display: grid; align-content: space-between; justify-items: start; min-height: 64px; padding: 6px; border: 1px solid var(--border); border-radius: var(--raio-p); background: #fff; line-height: 1.2; min-width: 0; }
@media (hover: hover) { .dia:hover { border-color: var(--accent); } }
.dia--hoje { border: 2px solid var(--accent); font-weight: 700; }
.dia--bloqueado { background: var(--surface); color: var(--muted); }
.festas { display: inline-block; background: var(--accent); color: #fff; border-radius: 4px; padding: 1px 7px; font-size: var(--t-sm); font-weight: 700; }
.pendente { display: inline-block; width: 12px; height: 12px; border-radius: 50%; background: var(--sun); box-shadow: inset 0 0 0 1.5px var(--text); }
.so-estreito { display: none; }
.legenda { display: flex; flex-wrap: wrap; gap: 6px 20px; margin-top: 16px; }
.legenda li { display: flex; align-items: center; gap: 6px; }
h3 { font-size: var(--t-md); margin-bottom: 12px; }
@media (min-width: 900px) { .dia { min-height: 92px; padding: 10px; } .so-estreito { display: inline; margin-left: 4px; } }
</style>
