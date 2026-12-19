<template>
  <Dialogo :titulo="pedido.nome" @fechar="$emit('fechar')">
    <p><span class="selo" :class="'selo--' + pedido.status">{{ STATUS[pedido.status] }}</span> <span class="discreto">{{ pedido.protocolo }}</span></p>
    <p class="quando">{{ dataPorExtenso(pedido.data) }}<br />{{ pedido.bairro }}</p>
    <p v-if="pedido.mensagem" class="recado">{{ pedido.mensagem }}</p>
    <a v-if="pedido.telefone" class="botao botao--whats" :href="whats" target="_blank" rel="noopener noreferrer"><Icone nome="whatsapp" /> {{ telefoneBonito(pedido.telefone) }}</a>
    <p v-if="pedido.email" class="discreto">{{ pedido.email }}</p>

    <table class="num">
      <tbody>
        <tr v-for="i in pedido.itens" :key="i.nome"><td>{{ i.quantidade }}x {{ i.nome }}</td><td>{{ dinheiro(i.quantidade * i.precoCentavos) }}</td></tr>
        <tr v-if="pedido.ajusteCentavos"><td>{{ pedido.ajusteMotivo }}</td><td>{{ dinheiro(pedido.ajusteCentavos) }}</td></tr>
        <tr class="forte"><td>Total</td><td>{{ dinheiro(pedido.totalCentavos) }}</td></tr>
        <tr v-for="(x, n) in pedido.pagamentos" :key="n"><td>{{ x.tipo === 'estorno' ? 'Devolvido' : 'Pago' }} em {{ dataCurta(x.data) }}, {{ FORMAS[x.forma] }}</td><td>{{ dinheiro(x.tipo === 'estorno' ? x.valorCentavos : -x.valorCentavos) }}</td></tr>
        <tr v-if="pedido.status !== 'cancelado'" class="forte"><td>Falta receber</td><td>{{ dinheiro(falta) }}</td></tr>
      </tbody>
    </table>

    <p v-if="erro" class="alerta" role="alert">{{ erro }}</p>

    <form v-if="modo === 'confirmar'" novalidate @submit.prevent="confirmar">
      <h3>Confirmar reserva</h3>
      <div v-if="falta > 0" class="dupla">
        <CampoDinheiro id="recebido" v-model="valor" rotulo="Recebido agora" />
        <div class="campo"><label for="forma-c">Forma</label><select id="forma-c" v-model="forma"><option v-for="(n, k) in FORMAS" :key="k" :value="k">{{ n }}</option></select></div>
      </div>
      <label v-if="!valor && !pedido.pagoCentavos && falta > 0" class="marcar"><input v-model="semPagamento" type="checkbox" /> Reservar sem ter recebido nada</label>
      <div class="acoes"><button class="botao" :disabled="ocupado">Confirmar reserva</button><button type="button" class="botao botao--linha" @click="modo = ''">Voltar</button></div>
    </form>

    <form v-else-if="modo === 'pagamento' || modo === 'estorno'" novalidate @submit.prevent="pagar">
      <h3>{{ modo === 'estorno' ? 'Registrar devolução' : 'Registrar pagamento' }}</h3>
      <CampoDinheiro id="valor-pg" v-model="valor" rotulo="Valor" />
      <div class="dupla">
        <div class="campo"><label for="data-pg">Data</label><input id="data-pg" v-model="dia" type="date" :max="hoje()" /></div>
        <div class="campo"><label for="forma-pg">Forma</label><select id="forma-pg" v-model="forma"><option v-for="(n, k) in FORMAS" :key="k" :value="k">{{ n }}</option></select></div>
      </div>
      <div class="acoes"><button class="botao" :disabled="ocupado || !valor">Registrar</button><button type="button" class="botao botao--linha" @click="modo = ''">Voltar</button></div>
    </form>

    <form v-else-if="modo === 'ajuste'" novalidate @submit.prevent="ajustar">
      <h3>Taxa ou desconto</h3>
      <div class="dupla">
        <div class="campo"><label for="sinal">Tipo</label><select id="sinal" v-model="sinal"><option :value="1">Taxa (soma)</option><option :value="-1">Desconto (tira)</option></select></div>
        <CampoDinheiro id="valor-aj" v-model="valor" rotulo="Valor" />
      </div>
      <div class="campo"><label for="motivo-aj">Motivo</label><input id="motivo-aj" v-model="motivo" maxlength="80" placeholder="Entrega fora da cidade" /></div>
      <div class="acoes"><button class="botao" :disabled="ocupado">Salvar</button><button type="button" class="botao botao--linha" @click="modo = ''">Voltar</button></div>
    </form>

    <div v-else-if="modo === 'cancelar'">
      <h3>Cancelar este pedido?</h3>
      <p>O brinquedo volta a ficar livre na data. <template v-if="pedido.pagoCentavos">O cliente já pagou {{ dinheiro(pedido.pagoCentavos) }}: se devolver, registre a devolução depois.</template></p>
      <div class="acoes"><button type="button" class="botao botao--perigo" :disabled="ocupado" @click="mudar('cancelado')">Cancelar pedido</button><button type="button" class="botao botao--linha" @click="modo = ''">Voltar</button></div>
    </div>

    <div v-else class="acoes">
      <button v-if="pendente" type="button" class="botao" @click="abrir('confirmar')">Confirmar reserva</button>
      <button v-if="pedido.status === 'confirmado' && pedido.data <= hoje()" type="button" class="botao" :disabled="ocupado" @click="mudar('concluido')">Concluir</button>
      <button v-if="pedido.status === 'novo'" type="button" class="botao botao--linha" :disabled="ocupado" @click="mudar('em_contato')">Já chamei</button>
      <button v-if="falta > 0 && pedido.status !== 'cancelado'" type="button" class="botao botao--linha" @click="abrir('pagamento')">Registrar pagamento</button>
      <button v-if="aberto" type="button" class="botao botao--linha" @click="abrir('ajuste')">Taxa ou desconto</button>
      <button v-if="pedido.pagoCentavos > 0" type="button" class="botao botao--linha" @click="abrir('estorno')">Registrar devolução</button>
      <button v-if="aberto" type="button" class="botao botao--perigo" @click="abrir('cancelar')">Cancelar</button>
    </div>
  </Dialogo>
</template>

<script>
import Icone from '../componentes/Icone.vue'
import { linkWhatsapp, telefoneBonito } from '../dados/empresa'
import { pedir } from '../servicos/api'
import { dataCurta, dataPorExtenso, dinheiro } from '../servicos/formato'
import CampoDinheiro from './CampoDinheiro.vue'
import { comTentativa, FORMAS, hoje, STATUS } from './comum'
import Dialogo from './Dialogo.vue'

export default {
  name: 'DetalhePedido',
  components: { CampoDinheiro, Dialogo, Icone },
  mixins: [comTentativa],
  props: { pedido: { type: Object, required: true }, recarregar: { type: Function, required: true } },
  emits: ['fechar'],
  data: () => ({ STATUS, FORMAS, modo: '', valor: 0, forma: 'pix', dia: hoje(), semPagamento: false, sinal: 1, motivo: '' }),
  computed: {
    falta() { return this.pedido.totalCentavos - this.pedido.pagoCentavos },
    pendente() { return ['novo', 'em_contato'].includes(this.pedido.status) },
    aberto() { return this.pendente || this.pedido.status === 'confirmado' },
    whats() { return linkWhatsapp(`Olá, ${this.pedido.nome.split(' ')[0]}! Aqui é da Castro Brinquedos, sobre o pedido ${this.pedido.protocolo} para ${dataCurta(this.pedido.data)}.`, this.pedido.telefone) },
  },
  methods: {
    dataCurta, dataPorExtenso, dinheiro, hoje, telefoneBonito,
    abrir(modo) {
      this.limparErro()
      const a = this.pedido.ajusteCentavos
      Object.assign(this, {
        modo, forma: 'pix', dia: hoje(), semPagamento: false, sinal: a < 0 ? -1 : 1, motivo: this.pedido.ajusteMotivo,
        valor: modo === 'pagamento' ? this.falta : modo === 'estorno' ? this.pedido.pagoCentavos : modo === 'ajuste' ? Math.abs(a) : 0,
      })
    },
    async gravar(metodo, caminho, corpo) {
      // Só volta aos botões com o pedido já atualizado: valor antigo na tela levaria a registrar o pagamento duas vezes.
      let atualizou
      if (!await this.tentar(async () => { await pedir(metodo, caminho, corpo); atualizou = await this.recarregar() })) return
      this.modo = ''
      if (!atualizou) this.$emit('fechar')
    },
    mudar(status, extra = {}) { return this.gravar('PATCH', `/painel/pedidos/${this.pedido.id}/status`, { status, ...extra }) },
    confirmar() {
      return this.mudar('confirmado', { recebidoCentavos: this.valor, forma: this.valor ? this.forma : '', semPagamento: this.semPagamento })
    },
    pagar() {
      return this.gravar('POST', '/painel/pagamentos', { pedidoId: this.pedido.id, tipo: this.modo === 'estorno' ? 'estorno' : 'recebimento', forma: this.forma, valorCentavos: this.valor, data: this.dia })
    },
    ajustar() {
      return this.gravar('PATCH', `/painel/pedidos/${this.pedido.id}/ajuste`, { ajusteCentavos: this.valor * this.sinal, motivo: this.valor ? this.motivo : '' })
    },
  },
}
</script>

<style scoped>
.quando { font-size: var(--t-md); font-weight: 600; margin-block: 12px 16px; }
.recado { background: var(--surface); padding: 12px 14px; border-radius: var(--raio-p); margin-bottom: 16px; white-space: pre-line; overflow-wrap: anywhere; }
table { width: 100%; border-collapse: collapse; margin-top: 20px; }
td { padding: 8px 0; border-top: 1px solid var(--border); }
td:last-child { text-align: right; white-space: nowrap; padding-left: 12px; }
.forte { font-weight: 700; }
h3 { font-size: var(--t-md); margin: 24px 0 12px; }
</style>
