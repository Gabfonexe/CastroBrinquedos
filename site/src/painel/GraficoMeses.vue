<template>
  <figure>
    <ul class="legenda discreto"><li><span class="cor cor--a"></span> Recebido</li><li><span class="cor cor--b"></span> Despesas</li></ul>
    <div class="area" aria-hidden="true">
      <div v-for="t in marcas" :key="t" class="grade" :style="{ bottom: (t / topo) * 100 + '%' }"><span class="num">{{ curto(t) }}</span></div>
      <div class="colunas">
        <div v-for="m in meses" :key="m.mes" class="grupo" @pointerenter="ativo = m" @pointerleave="ativo = null" @click="ativo = m">
          <div class="barra cor--a" :style="{ height: altura(m.recebido) }"></div>
          <div class="barra cor--b" :style="{ height: altura(m.despesas) }"></div>
          <div v-if="ativo === m" class="dica num">
            <strong>{{ mesPorExtenso(m.mes) }}</strong>
            <span>Recebido <b>{{ dinheiro(m.recebido) }}</b></span><span>Despesas <b>{{ dinheiro(m.despesas) }}</b></span><span>Lucro <b>{{ dinheiro(m.lucro) }}</b></span>
          </div>
        </div>
      </div>
    </div>
    <div class="nomes discreto" aria-hidden="true"><span v-for="m in meses" :key="m.mes">{{ mesPorExtenso(m.mes, true) }}</span></div>
    <details>
      <summary>Ver em tabela</summary>
      <table class="num">
        <thead><tr><th scope="col">Mês</th><th scope="col">Recebido</th><th scope="col">Despesas</th><th scope="col">Lucro</th></tr></thead>
        <tbody><tr v-for="m in meses" :key="m.mes"><th scope="row">{{ mesPorExtenso(m.mes) }}</th><td>{{ dinheiro(m.recebido) }}</td><td>{{ dinheiro(m.despesas) }}</td><td>{{ dinheiro(m.lucro) }}</td></tr></tbody>
      </table>
    </details>
  </figure>
</template>

<script>
import { dinheiro } from '../servicos/formato'
import { mesPorExtenso } from './comum'

export default {
  name: 'GraficoMeses',
  props: { meses: { type: Array, required: true } },
  data: () => ({ ativo: null }),
  computed: {
    passo() {
      const maior = Math.max(10000, ...this.meses.flatMap((m) => [m.recebido, m.despesas]))
      const bruto = maior / 3
      const base = 10 ** Math.floor(Math.log10(bruto))
      return [1, 2, 2.5, 5, 10].map((n) => n * base).find((n) => n >= bruto)
    },
    topo() { return this.passo * 3 },
    marcas() { return [0, 1, 2, 3].map((n) => n * this.passo) },
  },
  methods: {
    dinheiro, mesPorExtenso,
    altura(v) { return Math.max(0, v / this.topo) * 100 + '%' },
    curto(v) { return (v / 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) },
  },
}
</script>

<style scoped>
figure { margin: 0; }
.legenda { display: flex; gap: 20px; }
.legenda li { display: flex; align-items: center; gap: 8px; }
.cor { width: 12px; height: 12px; border-radius: 3px; }
.cor--a { background: var(--accent); }
.cor--b { background: var(--coral); }
.area { position: relative; height: 220px; margin: 20px 0 0 48px; }
.grade { position: absolute; left: 0; right: 0; border-top: 1px solid var(--border); }
.grade span { position: absolute; right: calc(100% + 8px); top: -0.8em; font-size: 0.75rem; color: var(--muted); }
.colunas { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(6, 1fr); }
.grupo { position: relative; display: flex; align-items: flex-end; justify-content: center; gap: 2px; }
@media (hover: hover) { .grupo:hover { background: rgb(115 64 224 / 0.06); } }
.barra { width: min(24px, 34%); border-radius: 4px 4px 0 0; }
.dica { position: absolute; bottom: calc(100% - 28px); left: 50%; transform: translateX(-50%); z-index: 2; display: grid; gap: 2px; min-width: 180px; padding: 10px 12px; border-radius: var(--raio-p); background: var(--text); color: #fff; font-size: var(--t-sm); pointer-events: none; }
.dica span { display: flex; justify-content: space-between; gap: 12px; }
.grupo:first-child .dica { left: 0; transform: none; }
.grupo:nth-last-child(-n + 2) .dica { left: auto; right: 0; transform: none; }
.nomes { display: grid; grid-template-columns: repeat(6, 1fr); margin-left: 48px; text-align: center; padding-top: 6px; }
details { margin-top: 12px; }
summary { min-height: 44px; display: flex; align-items: center; font-weight: 600; color: var(--accent); cursor: pointer; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 8px 4px; border-top: 1px solid var(--border); text-align: right; font-size: var(--t-sm); }
th:first-child { text-align: left; }
</style>
