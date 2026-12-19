<template>
  <Topo />
  <main class="faixa orcamento">
    <h1>Seu orçamento</h1>

    <p v-if="carregando" role="status">Carregando seu pedido...</p>
    <div v-else-if="!itens.length" class="vazio">
      <p>{{ aviso || 'Você ainda não escolheu nenhum brinquedo.' }}</p>
      <RouterLink class="botao" :to="{ path: '/', hash: '#brinquedos' }">Escolher os brinquedos</RouterLink>
    </div>

    <div v-else class="orcamento__grade">
      <form novalidate @submit.prevent="enviar">
        <h2>Para quem é a entrega</h2>
        <p class="nota">A gente responde pelo WhatsApp. Nada é cobrado agora.</p>

        <div v-for="c in campos" :key="c.id" class="campo">
          <label :for="c.id">{{ c.rotulo }} <span v-if="!c.obrigatorio" class="opcional">(opcional)</span></label>
          <textarea v-if="c.id === 'mensagem'" :id="c.id" v-model="cliente.mensagem" rows="3" maxlength="500"></textarea>
          <input
            v-else :id="c.id" v-model="cliente[c.id]" :type="c.tipo" :autocomplete="c.auto" :inputmode="c.teclado" :maxlength="c.max" :placeholder="c.exemplo"
            :aria-invalid="erros[c.id] ? 'true' : undefined" :aria-describedby="erros[c.id] ? c.id + '-erro' : undefined" @input="erros[c.id] = ''"
          />
          <p v-if="erros[c.id]" :id="c.id + '-erro'" class="campo__erro">{{ erros[c.id] }}</p>
        </div>

        <div class="so-leitor" aria-hidden="true">
          <label for="site">Não preencha</label><input id="site" v-model="armadilha" type="text" tabindex="-1" autocomplete="off" />
        </div>

        <p class="nota">Usamos seus dados só para responder este orçamento. <RouterLink to="/privacidade">Como cuidamos deles</RouterLink>.</p>

        <div v-if="erroEnvio" class="falhou" role="alert">
          <p>{{ erroEnvio }}</p>
          <a :href="linkPedido" target="_blank" rel="noopener noreferrer"><Icone nome="whatsapp" /> Enviar este pedido pelo WhatsApp</a>
        </div>
        <button class="botao enviar" type="submit" :disabled="enviando">{{ enviando ? 'Enviando...' : 'Enviar pedido' }}</button>
      </form>

      <aside class="resumo" aria-labelledby="t-resumo">
        <div class="resumo__lona" aria-hidden="true"></div>
        <div class="resumo__corpo">
          <h2 id="t-resumo">{{ tituloResumo }}</h2>
          <CampoData id="data-orcamento" :rotulo="data ? 'Trocar data' : 'Conferir data'" />
          <p v-if="erros.data" class="campo__erro" role="alert">{{ erros.data }}</p>
          <p role="status" :class="{ aviso }">{{ aviso }}</p>
          <ul>
            <li v-for="i in itens" :key="i.id">
              <div><strong>{{ i.nome }}</strong><span class="num">{{ dinheiro(i.precoCentavos) }} por dia</span></div>
              <Passo :brinquedo="i" />
            </li>
          </ul>
          <p class="total num"><span>Total</span><strong>{{ dinheiro(totalCentavos) }}</strong></p>
          <p class="nota">Transporte incluso dentro da cidade. Fora dela pode haver uma taxa, combinada antes.</p>
          <RouterLink :to="{ path: '/', hash: '#brinquedos' }">Adicionar outro brinquedo</RouterLink>
        </div>
      </aside>
    </div>
  </main>
  <Rodape />
</template>

<script>
import { mapActions, mapState } from 'pinia'
import CampoData from '../componentes/CampoData.vue'
import Icone from '../componentes/Icone.vue'
import Passo from '../componentes/Passo.vue'
import Rodape from '../componentes/Rodape.vue'
import Topo from '../componentes/Topo.vue'
import { dataPorExtenso, dinheiro } from '../servicos/formato'
import { usePedido } from '../stores/pedido'

const CAMPOS = [
  { id: 'nome', rotulo: 'Seu nome', tipo: 'text', auto: 'name', max: 80, obrigatorio: true },
  { id: 'telefone', rotulo: 'Celular com WhatsApp', tipo: 'tel', auto: 'tel-national', teclado: 'tel', max: 20, exemplo: '(21) 99999-9999', obrigatorio: true },
  { id: 'bairro', rotulo: 'Bairro e cidade da festa', tipo: 'text', auto: 'off', max: 80, exemplo: 'Centro, Nova Iguaçu', obrigatorio: true },
  { id: 'email', rotulo: 'E-mail', tipo: 'email', auto: 'email', max: 120 },
  { id: 'mensagem', rotulo: 'Algo que a gente precise saber?' },
]

export default {
  name: 'Orcamento',
  components: { CampoData, Icone, Passo, Rodape, Topo },
  data: () => ({ campos: CAMPOS, erros: {}, armadilha: '', enviando: false, erroEnvio: '' }),
  computed: {
    ...mapState(usePedido, ['carregando', 'itens', 'data', 'aviso', 'totalCentavos', 'linkPedido', 'cliente']),
    tituloResumo() { return this.data ? `Festa: ${dataPorExtenso(this.data)}` : 'Seus brinquedos' },
  },
  watch: { data() { this.erros.data = '' } },
  created() { this.carregar() },
  methods: {
    ...mapActions(usePedido, { carregar: 'carregar', mandar: 'enviar' }),
    dinheiro,
    conferir() {
      const c = this.cliente
      const digitos = c.telefone.replace(/\D/g, '')
      const e = {}
      if (c.nome.trim().length < 2) e.nome = 'Diga seu nome.'
      if (!/^(55)?[1-9]{2}\d{8,9}$/.test(digitos)) e.telefone = 'Informe o DDD e o número.'
      if (c.bairro.trim().length < 2) e.bairro = 'Diga onde vai ser a festa.'
      if (c.email.trim() && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(c.email.trim())) e.email = 'Confira o e-mail.'
      if (!this.data) e.data = 'Escolha o dia da festa.'
      this.erros = e
      return Object.keys(e)[0]
    },
    async enviar() {
      if (this.enviando) return
      this.erroEnvio = ''
      const primeiro = this.conferir()
      if (primeiro) {
        document.getElementById(primeiro === 'data' ? 'data-orcamento' : primeiro).focus()
        return
      }
      this.enviando = true
      try {
        await this.mandar(this.armadilha)
        this.$router.replace('/pedido-enviado')
      } catch (e) {
        this.erroEnvio = e.message
      } finally {
        this.enviando = false
      }
    },
  },
}
</script>

<style scoped>
.orcamento { padding-block: 40px 88px; min-height: 60vh; }
h1 { font-size: var(--t-2xl); margin-bottom: 28px; }
h2 { font-size: var(--t-lg); }
.vazio { display: grid; gap: 16px; justify-items: start; }
.orcamento__grade { display: grid; gap: 40px; }
.nota { color: var(--muted); font-size: var(--t-sm); margin-block: 6px 20px; }
.opcional { font-weight: 400; color: var(--muted); }
.enviar { width: 100%; min-height: 56px; font-size: var(--t-md); }
.falhou { border: 1.5px solid var(--danger); border-radius: var(--raio-p); padding: 14px 16px; margin-bottom: 16px; }
.falhou p { font-weight: 600; color: var(--danger); }
.falhou a { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600; }
.resumo { background: var(--surface); border-radius: var(--raio); overflow: hidden; align-self: start; order: -1; }
.resumo__lona { height: 24px; background: url('../assets/lona.svg') 0 0 / 120px 24px repeat-x; }
.resumo__corpo { padding: 20px; }
.resumo h2 { margin-bottom: 16px; }
.resumo :deep(form label) { font: 600 var(--t-sm)/1.2 var(--corpo); }
.resumo :deep(form .botao) { background: transparent; color: var(--text); box-shadow: inset 0 0 0 1.5px var(--campo-borda); flex-basis: 120px; }
.aviso { font-weight: 600; margin-top: 14px; }
.resumo ul { margin-top: 16px; }
.resumo li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding-block: 12px; border-top: 1px solid var(--border); }
.resumo li span { color: var(--muted); font-size: var(--t-sm); }
.resumo li > div:first-child { display: grid; line-height: 1.4; }
.total { display: flex; justify-content: space-between; align-items: baseline; padding-top: 16px; border-top: 1px solid var(--border); font-weight: 600; }
.total strong { font: 600 var(--t-xl)/1 var(--titulo); }
.resumo .nota { margin-bottom: 8px; }
.resumo a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; }
@media (min-width: 900px) {
  .orcamento__grade { grid-template-columns: 1.25fr 1fr; gap: 72px; }
  .resumo { order: 0; position: sticky; top: 96px; }
}
</style>
