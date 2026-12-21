<template>
  <Topo />
  <main id="inicio">
    <section>
      <div class="hero__lona" aria-hidden="true"></div>
      <div class="faixa hero__grade">
        <div class="hero__texto">
          <h1>Aluguel de brinquedos para a sua festa</h1>
          <p class="hero__sub">Pula-pula, tobogã e casa de bolinhas em Nova Iguaçu. A gente entrega e monta antes dos convidados chegarem.</p>
          <CampoData id="data-hero" @definida="irAoCatalogo" />
        </div>
        <div class="hero__foto">
          <Foto nome="local:pula-pula-festa" alt="Pula-pula montado em um gramado com bandeirinhas de festa" tamanhos="(min-width: 900px) 600px, 100vw" :altura="957" prioridade />
        </div>
      </div>
    </section>

    <section id="brinquedos" class="faixa catalogo" aria-labelledby="t-brinquedos">
      <div class="catalogo__topo">
        <div>
          <h2 id="t-brinquedos" ref="tituloCatalogo" tabindex="-1">{{ tituloCatalogo }}</h2>
          <p class="catalogo__sub">{{ subCatalogo }}</p>
        </div>
        <CampoData v-if="data" id="data-catalogo" rotulo="Trocar data" class="catalogo__data" />
      </div>
      <p role="status" :class="{ catalogo__aviso: aviso }">{{ aviso }}</p>

      <div v-if="carregando" role="status">
        <span class="so-leitor">Carregando os brinquedos</span>
        <div class="grade" aria-hidden="true"><div v-for="n in 3" :key="n" class="espera"></div></div>
      </div>
      <div v-else-if="falhou" class="falha">
        <p>A lista não carregou agora. Chame no WhatsApp que a gente passa os brinquedos e os preços.</p>
        <button type="button" class="botao" @click="carregar">Tentar de novo</button>
      </div>
      <div v-else-if="!brinquedos.length" class="falha">
        <p>Estamos atualizando a lista de brinquedos. Chame no WhatsApp que a gente passa o que está livre e os preços.</p>
      </div>
      <ul v-else class="grade">
        <CartaoBrinquedo v-for="(b, i) in vitrine" :key="b.id" :brinquedo="b" :destaque="i === 0" />
      </ul>

      <div v-if="emBreve.length" class="breve">
        <h3>Chegando em breve</h3>
        <ul><li v-for="nome in emBreve" :key="nome">{{ nome }}</li></ul>
        <a :href="linkBreve" target="_blank" rel="noopener noreferrer">Perguntar sobre um deles</a>
      </div>
    </section>

    <section id="como-funciona" class="passos" aria-labelledby="t-como">
      <div class="faixa passos__grade">
        <h2 id="t-como">Da escolha à festa montada</h2>
        <ol>
          <li><h3>Escolha a data e os brinquedos</h3><p>O total aparece na hora. Você envia o pedido em um minuto, sem criar conta.</p></li>
          <li><h3>A gente confirma e você paga</h3><p>PIX, transferência, cartão de crédito ou dinheiro. A data fica reservada depois do pagamento.</p></li>
          <li><h3>No dia, chega e fica montado</h3><p>A entrega e a montagem são feitas com antecedência. O transporte está incluso dentro da cidade.</p></li>
        </ol>
      </div>
    </section>

    <section id="duvidas" class="faixa duvidas" aria-labelledby="t-duvidas">
      <h2 id="t-duvidas">Antes de reservar</h2>
      <div>
        <details v-for="(d, i) in duvidas" :key="d.p" :open="i === 0">
          <summary>{{ d.p }}<Icone nome="plus" /></summary>
          <p>{{ d.r }}</p>
        </details>
      </div>
    </section>

    <section class="historia escuro" aria-labelledby="t-historia">
      <div class="faixa historia__grade">
        <div>
          <h2 id="t-historia">A Castro nasceu do sonho da Carol</h2>
          <p>Ela sempre quis empreender com algo que alegrasse as crianças, e escolheu os brinquedos. Desde 2022, a Castro monta festas em Nova Iguaçu cuidando de cada detalhe.</p>
        </div>
        <div class="historia__acao">
          <p>Já sabe o dia da festa?</p>
          <a class="botao botao--sol" href="#brinquedos">Escolher os brinquedos</a>
        </div>
      </div>
    </section>
  </main>
  <Rodape :class="{ 'com-barra': totalItens }" />
  <BarraPedido />
</template>

<script>
import { mapActions, mapState } from 'pinia'
import BarraPedido from '../componentes/BarraPedido.vue'
import CampoData from '../componentes/CampoData.vue'
import CartaoBrinquedo from '../componentes/CartaoBrinquedo.vue'
import Foto from '../componentes/Foto.vue'
import Icone from '../componentes/Icone.vue'
import Rodape from '../componentes/Rodape.vue'
import Topo from '../componentes/Topo.vue'
import { linkWhatsapp } from '../dados/empresa'
import { dataPorExtenso } from '../servicos/formato'
import { usePedido } from '../stores/pedido'

export default {
  name: 'Inicio',
  components: { BarraPedido, CampoData, CartaoBrinquedo, Foto, Icone, Rodape, Topo },
  data: () => ({
    duvidas: [
      { p: 'Com quanta antecedência preciso reservar?', r: 'Recomendamos pelo menos 1 dia antes do evento, para garantir a disponibilidade.' },
      { p: 'O transporte está incluso no valor?', r: 'Sim, para eventos dentro da cidade. Fora da cidade pode haver uma taxa, que a gente informa antes de você fechar.' },
      { p: 'Quando a data fica garantida?', r: 'Depois da confirmação do pagamento. Até lá, o brinquedo continua livre para outras pessoas.' },
      { p: 'Como posso pagar?', r: 'PIX, transferência bancária, cartão de crédito ou dinheiro.' },
    ],
  }),
  computed: {
    ...mapState(usePedido, ['brinquedos', 'vitrine', 'emBreve', 'carregando', 'falhou', 'data', 'livres', 'aviso', 'totalItens']),
    linkBreve() { return linkWhatsapp('Olá! Vi no site os brinquedos que estão chegando e queria saber mais.') },
    tituloCatalogo() { return this.data ? `Sua festa: ${dataPorExtenso(this.data)}` : 'Os brinquedos' },
    subCatalogo() {
      if (!this.data) return 'Escolha a data para ver o que está livre.'
      return this.livres ? 'Veja o que está livre nessa data.' : 'Não deu para consultar a agenda agora. A gente confirma a data no atendimento.'
    },
  },
  created() { this.carregar() },
  methods: {
    ...mapActions(usePedido, ['carregar']),
    async irAoCatalogo() {
      await this.$nextTick()
      this.$refs.tituloCatalogo.focus({ preventScroll: true })
      document.getElementById('brinquedos').scrollIntoView()
    },
  },
}
</script>

<style scoped>
.hero__lona { position: relative; z-index: 1; height: 64px; background: url('../assets/lona.svg') 0 0 / 320px 64px repeat-x; }
.hero__grade { display: grid; gap: 32px; padding-block: 28px 64px; }
h1 { font-size: var(--t-display); font-weight: 700; line-height: 1.02; letter-spacing: -0.01em; }
.hero__sub { font-size: var(--t-md); color: var(--muted); margin: 18px 0 28px; max-width: 46ch; }
.hero__foto :deep(img) { width: 100%; height: auto; aspect-ratio: 5 / 4; object-fit: cover; border-radius: var(--raio); }

.catalogo { padding-block: 24px 88px; }
.catalogo__topo { display: grid; gap: 20px; margin-bottom: 28px; }
.catalogo__topo h2:focus { outline: none; }
.catalogo__sub { color: var(--muted); margin-top: 8px; }
.catalogo__data :deep(label) { font: 600 var(--t-sm)/1.2 var(--corpo); margin-bottom: 6px; }
.catalogo__aviso { background: var(--surface); border-radius: var(--raio-p); padding: 12px 16px; margin-bottom: 24px; font-weight: 600; }
.grade { display: grid; gap: 36px 24px; }
.espera { aspect-ratio: 4 / 3; border-radius: var(--raio); background: var(--surface); }
.falha { background: var(--surface); padding: 24px; border-radius: var(--raio); display: grid; gap: 16px; justify-items: start; }
.breve { margin-top: 56px; padding-top: 24px; border-top: 1px solid var(--border); }
.breve h3 { font-size: var(--t-lg); }
.breve ul { display: flex; flex-wrap: wrap; gap: 4px 28px; margin: 12px 0 8px; color: var(--muted); }
.breve a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; }

.passos { background: var(--surface); padding-block: 72px; }
.passos__grade { display: grid; gap: 32px; }
.passos ol { counter-reset: passo; }
.passos li { counter-increment: passo; display: grid; grid-template-columns: 64px 1fr; padding-block: 24px; border-top: 1px solid var(--border); }
.passos li:first-child { border-top: 0; padding-top: 0; }
.passos li::before { content: counter(passo); grid-row: span 2; font: 700 3.25rem/0.9 var(--titulo); color: var(--brand); }
.passos h3 { font-size: var(--t-lg); margin-bottom: 6px; }
.passos p { color: var(--muted); max-width: 56ch; }

.duvidas { display: grid; gap: 24px; padding-block: 88px; }
details { border-bottom: 1px solid var(--border); }
summary { display: flex; justify-content: space-between; align-items: center; gap: 16px; min-height: 60px; padding-block: 12px; cursor: pointer; font-size: var(--t-md); font-weight: 700; line-height: 1.3; list-style: none; }
summary::-webkit-details-marker { display: none; }
summary .icone { color: var(--accent); transition: transform 160ms var(--saida); }
details[open] summary .icone { transform: rotate(45deg); }
details p { color: var(--muted); padding: 0 40px 20px 0; max-width: 62ch; }

.historia { background: var(--accent); color: #fff; padding-block: 72px; }
.historia__grade { display: grid; gap: 36px; }
.historia h2 + p { font-size: var(--t-md); margin-top: 16px; max-width: 56ch; }
.historia__acao p { font: 600 var(--t-lg)/1.2 var(--titulo); margin-bottom: 14px; }

@media (min-width: 560px) { .grade { grid-template-columns: 1fr 1fr; } }
@media (min-width: 900px) {
  .hero__lona { height: 96px; background-size: 480px 96px; }
  .hero__grade { grid-template-columns: 1fr 1.02fr; gap: 64px; align-items: center; padding-block: 0 88px; }
  .hero__texto { padding-top: 40px; }
  /* a foto sobe e fica embaixo da lona, como o brinquedo na porta da loja */
  .hero__foto { margin-top: -40px; }
  .hero__foto :deep(img) { aspect-ratio: 1 / 1; max-height: 600px; border-radius: 0 0 var(--raio) var(--raio); }
  .catalogo__topo { grid-template-columns: 1fr 400px; align-items: end; }
  .grade { grid-template-columns: 1.1fr 1fr 1fr; }
  .passos { padding-block: 96px; }
  .passos__grade, .duvidas { grid-template-columns: 1fr 1.7fr; gap: 64px; }
  .historia__grade { grid-template-columns: 1.7fr 1fr; gap: 64px; align-items: end; }
}
</style>
