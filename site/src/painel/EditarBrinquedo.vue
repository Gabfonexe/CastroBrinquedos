<template>
  <Dialogo :titulo="brinquedo.id ? brinquedo.nome : 'Novo brinquedo'" @fechar="$emit('fechar')">
    <section v-if="brinquedo.id" class="foto">
      <div class="quadro"><Foto :nome="brinquedo.foto" :alt="brinquedo.nome" tamanhos="200px" /></div>
      <div>
        <label class="botao botao--linha" for="arquivo">{{ enviandoFoto ? 'Enviando...' : 'Trocar foto' }}</label>
        <input id="arquivo" class="so-leitor" type="file" accept="image/jpeg,image/png,image/webp" :disabled="enviandoFoto" @change="trocarFoto" />
        <p class="discreto">JPEG, PNG ou WebP. O tamanho é ajustado sozinho.</p>
        <p v-if="erroFoto" class="campo__erro" role="alert">{{ erroFoto }}</p>
      </div>
    </section>

    <form novalidate @submit.prevent="salvar">
      <div class="campo"><label for="b-nome">Nome</label><input id="b-nome" v-model="f.nome" maxlength="60" /></div>
      <div class="dupla">
        <CampoDinheiro id="b-preco" v-model="f.precoCentavos" rotulo="Preço por dia" />
        <div class="campo"><label for="b-idade">Idade indicada</label><input id="b-idade" v-model="f.idade" maxlength="40" placeholder="De 3 a 10 anos" /></div>
      </div>
      <div class="campo"><label for="b-desc">Descrição curta</label><textarea id="b-desc" v-model="f.descricao" rows="2" maxlength="180"></textarea></div>
      <div class="dupla">
        <div v-if="!brinquedo.id" class="campo"><label for="b-est">Quantas unidades tem</label><input id="b-est" v-model.number="f.estoqueInicial" type="number" min="0" inputmode="numeric" /></div>
        <div class="campo"><label for="b-man">Em manutenção</label><input id="b-man" v-model.number="f.emManutencao" type="number" min="0" inputmode="numeric" /></div>
        <div class="campo"><label for="b-ord">Posição no site</label><input id="b-ord" v-model.number="f.ordem" type="number" min="0" inputmode="numeric" /></div>
      </div>
      <div class="campo"><label for="b-sit">Situação</label><select id="b-sit" v-model="f.situacao"><option value="publicado">No site, pode alugar</option><option value="em_breve">Em breve, só o nome aparece</option><option value="oculto">Oculto, não aparece</option></select></div>
      <Afetados v-model="ciente" :erro="erro" :codigo="codigoErro" :detalhes="detalhesErro" />
      <p v-if="salvo" role="status" class="salvo">Salvo. O site atualiza em até 1 minuto.</p>
      <button class="botao" :disabled="ocupado">{{ brinquedo.id ? 'Salvar' : 'Cadastrar' }}</button>
    </form>

    <AjustarEstoque v-if="brinquedo.id" :brinquedo="brinquedo" @mudou="$emit('mudou')" />
  </Dialogo>
</template>

<script>
import Foto from '../componentes/Foto.vue'
import { pedir } from '../servicos/api'
import Afetados from './Afetados.vue'
import AjustarEstoque from './AjustarEstoque.vue'
import CampoDinheiro from './CampoDinheiro.vue'
import { comTentativa } from './comum'
import Dialogo from './Dialogo.vue'
import { prepararFoto } from './foto'

export default {
  name: 'EditarBrinquedo',
  components: { Afetados, AjustarEstoque, CampoDinheiro, Dialogo, Foto },
  mixins: [comTentativa],
  props: { brinquedo: { type: Object, required: true }, proximaOrdem: { type: Number, default: 1 } },
  emits: ['fechar', 'mudou'],
  data() {
    const b = this.brinquedo
    return {
      f: {
        nome: b.nome ?? '', descricao: b.descricao ?? '', idade: b.idade ?? '', precoCentavos: b.precoCentavos ?? 0,
        emManutencao: b.emManutencao ?? 0, situacao: b.situacao ?? 'oculto', ordem: b.ordem ?? this.proximaOrdem,
        ...(b.id ? {} : { estoqueInicial: 1 }),
      },
      ciente: false, salvo: false, enviandoFoto: false, erroFoto: '',
    }
  },
  methods: {
    async salvar() {
      this.salvo = false
      const { id } = this.brinquedo
      const ok = await this.tentar(() => pedir(id ? 'PATCH' : 'POST', '/painel/brinquedos' + (id ? '/' + id : ''), { ...this.f, ciente: this.ciente }))
      if (!ok) return
      this.ciente = false
      this.salvo = true
      this.$emit('mudou')
      if (!id) this.$emit('fechar')
    },
    async trocarFoto(ev) {
      const [arquivo] = ev.target.files
      ev.target.value = ''
      if (!arquivo) return
      this.enviandoFoto = true
      this.erroFoto = ''
      try {
        await pedir('POST', `/painel/brinquedos/${this.brinquedo.id}/foto`, { base64: await prepararFoto(arquivo) })
        this.$emit('mudou')
      } catch (e) {
        this.erroFoto = e.message
      } finally {
        this.enviandoFoto = false
      }
    },
  },
}
</script>

<style scoped>
.foto { display: grid; grid-template-columns: 140px 1fr; gap: 16px; align-items: center; margin-bottom: 20px; }
.quadro { width: 140px; height: 140px; border-radius: var(--raio-p); overflow: hidden; background: var(--surface); }
.quadro :deep(picture) { display: block; height: 100%; }
.quadro :deep(img) { width: 100%; height: 100%; object-fit: cover; }
.foto label { cursor: pointer; }
.foto div:last-child { position: relative; }
.foto div:has(:focus-visible) > label { outline: 3px solid var(--accent); outline-offset: 3px; }
.foto .discreto { margin-top: 8px; }
.salvo { font-weight: 600; color: var(--accent); margin-bottom: 12px; }
</style>
