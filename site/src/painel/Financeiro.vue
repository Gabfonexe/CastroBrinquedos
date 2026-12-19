<template>
  <div>
    <div class="cabeca"><h1>Financeiro</h1><SeletorMes v-model="mes" /></div>
    <p v-if="erro && !editando" class="alerta" role="alert">{{ erro }}</p>
    <p v-if="!f && !erro" role="status" class="nada">Carregando...</p>
    <template v-if="f">
      <div class="numeros num" :aria-busy="ocupado">
        <dl class="lucro"><dt>Lucro do mês</dt><dd>{{ dinheiro(f.lucro) }}</dd><dd class="discreto">{{ comparacao }}</dd></dl>
        <dl><dt>Recebido</dt><dd>{{ dinheiro(f.recebido) }}</dd></dl>
        <dl><dt>Despesas</dt><dd>{{ dinheiro(f.despesas) }}</dd></dl>
        <dl><dt>A receber</dt><dd>{{ dinheiro(f.aReceber.total) }}</dd><dd class="discreto">de festas confirmadas, em qualquer mês</dd></dl>
        <dl><dt>Previsto</dt><dd>{{ dinheiro(f.previsto) }}</dd><dd class="discreto">pedidos ainda sem confirmação</dd></dl>
      </div>

      <section class="secao"><h2>Últimos 6 meses</h2><GraficoMeses :meses="f.meses" /></section>

      <section class="secao">
        <div class="cabeca sem-margem"><h2>Despesas do mês</h2><button type="button" class="botao" @click="editar()"><Icone nome="plus" /> Lançar despesa</button></div>
        <p v-if="!despesas.length" class="nada">Nenhuma despesa lançada. Sem elas, o lucro mostrado fica maior do que o real.</p>
        <ul class="lista">
          <li v-for="d in despesas" :key="d.id">
            <button type="button" class="linha" @click="editar(d)">
              <strong>{{ CATEGORIAS[d.categoria] }}</strong><strong class="num fim">{{ dinheiro(d.valorCentavos) }}</strong>
              <span class="discreto">{{ [dataCurta(d.data), d.descricao, nomeDe(d.brinquedoId)].filter(Boolean).join(' · ') }}</span>
            </button>
          </li>
        </ul>
      </section>

      <div class="lado">
        <section class="secao">
          <h2>Quem falta pagar</h2>
          <p v-if="!f.aReceber.pedidos.length" class="nada">Ninguém está devendo.</p>
          <ul class="lista"><li v-for="p in f.aReceber.pedidos" :key="p.id" class="linha"><span><strong>{{ p.nome }}</strong><br /><span class="discreto">festa em {{ dataCurta(p.data_evento) }}</span></span><strong class="num fim">{{ dinheiro(p.falta) }}</strong></li></ul>
        </section>
        <section class="secao">
          <h2>Mais alugados no mês</h2>
          <p v-if="!f.ranking.length" class="nada">Nenhuma festa confirmada nesse mês.</p>
          <ul class="lista"><li v-for="r in f.ranking" :key="r.nome" class="linha"><span><strong>{{ r.nome }}</strong><br /><span class="discreto num">{{ r.vezes }} {{ r.vezes === 1 ? 'locação' : 'locações' }}</span></span><strong class="num fim">{{ dinheiro(r.valor) }}</strong></li></ul>
        </section>
      </div>
      <p class="discreto rodape-nota">O lucro é o que entrou menos o que saiu no mês. Não inclui impostos nem substitui a contabilidade.</p>
    </template>

    <Dialogo v-if="editando" :titulo="editando.id ? 'Despesa' : 'Lançar despesa'" @fechar="editando = null">
      <form novalidate @submit.prevent="salvar">
        <CampoDinheiro id="d-valor" v-model="editando.valorCentavos" rotulo="Valor" />
        <div class="dupla">
          <div class="campo"><label for="d-cat">Categoria</label><select id="d-cat" v-model="editando.categoria"><option v-for="(n, k) in CATEGORIAS" :key="k" :value="k">{{ n }}</option></select></div>
          <div class="campo"><label for="d-data">Data</label><input id="d-data" v-model="editando.data" type="date" /></div>
        </div>
        <div class="campo"><label for="d-desc">Descrição (opcional)</label><input id="d-desc" v-model="editando.descricao" maxlength="120" /></div>
        <div class="campo"><label for="d-b">Brinquedo (opcional)</label><select id="d-b" v-model="editando.brinquedoId"><option value="">Nenhum</option><option v-for="b in brinquedos" :key="b.id" :value="b.id">{{ b.nome }}</option></select></div>
        <p v-if="erro" class="alerta" role="alert">{{ erro }}</p>
        <div class="acoes">
          <button class="botao" :disabled="ocupado || !editando.valorCentavos">Salvar</button>
          <button v-if="editando.id" type="button" class="botao botao--perigo" :disabled="ocupado" @click="apagar">{{ certeza ? 'Toque de novo para apagar' : 'Apagar' }}</button>
        </div>
      </form>
    </Dialogo>
  </div>
</template>

<script>
import Icone from '../componentes/Icone.vue'
import { pedir } from '../servicos/api'
import { dataCurta, dinheiro } from '../servicos/formato'
import CampoDinheiro from './CampoDinheiro.vue'
import { CATEGORIAS, comTentativa, hoje, mesAtual, mesPorExtenso } from './comum'
import Dialogo from './Dialogo.vue'
import GraficoMeses from './GraficoMeses.vue'
import SeletorMes from './SeletorMes.vue'

export default {
  name: 'Financeiro',
  components: { CampoDinheiro, Dialogo, GraficoMeses, Icone, SeletorMes },
  mixins: [comTentativa],
  data: () => ({ CATEGORIAS, mes: mesAtual(), f: null, despesas: [], brinquedos: [], editando: null, certeza: false }),
  computed: {
    comparacao() {
      const antes = this.f.meses.at(-2)
      const dif = this.f.lucro - antes.lucro
      const nome = mesPorExtenso(antes.mes).split(' ')[0]
      return dif ? `${dinheiro(Math.abs(dif))} ${dif > 0 ? 'a mais' : 'a menos'} que em ${nome}` : `igual a ${nome}`
    },
  },
  watch: { mes() { this.carregar() } },
  async created() {
    await this.carregar()
    await this.tentar(async () => { this.brinquedos = (await pedir('GET', '/painel/brinquedos')).brinquedos })
  },
  methods: {
    dataCurta, dinheiro,
    nomeDe(id) { return this.brinquedos.find((b) => b.id === id)?.nome ?? '' },
    async carregar() {
      const { mes } = this
      await this.tentar(async () => {
        const [f, d] = await Promise.all([pedir('GET', '/painel/financeiro?mes=' + mes), pedir('GET', '/painel/despesas?mes=' + mes)])
        if (mes === this.mes) { this.f = f; this.despesas = d.despesas }
      })
    },
    editar(d) {
      this.limparErro()
      this.certeza = false
      this.editando = d ? { ...d } : { data: this.mes === mesAtual() ? hoje() : this.mes + '-01', categoria: 'combustivel', descricao: '', brinquedoId: '', valorCentavos: 0 }
    },
    async salvar() {
      const { id, ...corpo } = this.editando
      if (await this.tentar(() => pedir(id ? 'PATCH' : 'POST', '/painel/despesas' + (id ? '/' + id : ''), corpo))) this.fim()
    },
    async apagar() {
      if (!this.certeza) { this.certeza = true; return }
      if (await this.tentar(() => pedir('DELETE', '/painel/despesas/' + this.editando.id))) this.fim()
    },
    fim() { this.editando = null; this.carregar() },
  },
}
</script>

<style scoped>
.numeros { display: grid; grid-template-columns: 1fr 1fr; gap: 20px 24px; }
.numeros[aria-busy='true'] { opacity: 0.6; }
dl, dd { margin: 0; }
dt { font-weight: 600; color: var(--muted); }
dd:nth-of-type(1) { font: 600 var(--t-xl)/1.2 var(--titulo); }
.discreto { line-height: 1.35; }
.lucro { grid-column: 1 / -1; background: var(--surface); border-radius: var(--raio); padding: 18px 20px; }
.lucro dd:nth-of-type(1) { font-size: var(--t-2xl); font-weight: 700; }
.sem-margem { margin-bottom: 8px; }
.rodape-nota { margin-top: 32px; }
@media (min-width: 900px) {
  .numeros { grid-template-columns: 1.5fr 1fr 1fr; column-gap: 40px; }
  .lucro { grid-column: 1; grid-row: span 2; padding: 24px 28px; align-content: center; display: grid; }
  .lucro dd:nth-of-type(1) { font-size: 3.5rem; line-height: 1.1; }
  .lado { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; }
}
</style>
