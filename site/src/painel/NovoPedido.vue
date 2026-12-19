<template>
  <Dialogo titulo="Novo pedido" @fechar="$emit('fechar')">
    <p class="discreto">Para quem pediu por telefone ou WhatsApp.</p>
    <form novalidate @submit.prevent="salvar">
      <div class="campo"><label for="np-data">Dia da festa</label><input id="np-data" v-model="f.data" type="date" :min="hoje()" /></div>
      <fieldset>
        <legend>Brinquedos</legend>
        <p v-if="!brinquedos.length" class="nada">{{ erro ? '' : 'Carregando...' }}</p>
        <div v-for="b in brinquedos" :key="b.id" class="item">
          <label :for="'np-' + b.id">{{ b.nome }} <span class="discreto num">{{ dinheiro(b.precoCentavos) }}</span></label>
          <input :id="'np-' + b.id" v-model.number="qtd[b.id]" type="number" min="0" :max="b.estoqueTotal" inputmode="numeric" />
        </div>
      </fieldset>
      <div class="dupla">
        <div class="campo"><label for="np-nome">Nome</label><input id="np-nome" v-model="f.nome" maxlength="80" /></div>
        <div class="campo"><label for="np-tel">Celular</label><input id="np-tel" v-model="f.telefone" type="tel" maxlength="20" /></div>
      </div>
      <div class="campo"><label for="np-bairro">Bairro e cidade</label><input id="np-bairro" v-model="f.bairro" maxlength="80" /></div>
      <div class="campo"><label for="np-obs">Observação</label><input id="np-obs" v-model="f.mensagem" maxlength="500" /></div>
      <p v-if="erro" class="alerta" role="alert">{{ erro }}</p>
      <div class="acoes"><button class="botao" :disabled="ocupado">Criar pedido</button></div>
    </form>
  </Dialogo>
</template>

<script>
import { pedir } from '../servicos/api'
import { dinheiro } from '../servicos/formato'
import { comTentativa, hoje } from './comum'
import Dialogo from './Dialogo.vue'

export default {
  name: 'NovoPedido',
  components: { Dialogo },
  mixins: [comTentativa],
  emits: ['criado', 'fechar'],
  data: () => ({ brinquedos: [], qtd: {}, f: { data: '', nome: '', telefone: '', email: '', bairro: '', mensagem: '' } }),
  created() {
    this.tentar(async () => { this.brinquedos = (await pedir('GET', '/painel/brinquedos')).brinquedos.filter((b) => b.situacao === 'publicado') })
  },
  methods: {
    dinheiro, hoje,
    async salvar() {
      const itens = Object.entries(this.qtd).filter(([, q]) => q > 0).map(([id, quantidade]) => ({ id, quantidade }))
      if (await this.tentar(() => pedir('POST', '/painel/pedidos', { ...this.f, itens }))) {
        this.$emit('criado')
        this.$emit('fechar')
      }
    },
  },
}
</script>

<style scoped>
form { margin-top: 16px; }
fieldset { border: 0; padding: 0; margin: 0 0 18px; }
legend { font-weight: 600; padding: 0; margin-bottom: 4px; }
.item { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-block: 6px; border-top: 1px solid var(--border); }
.item input { width: 76px; min-height: 44px; text-align: center; border: 1.5px solid var(--campo-borda); border-radius: var(--raio-p); }
</style>
