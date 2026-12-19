<template>
  <main class="entrar">
    <form novalidate @submit.prevent="entrar">
      <img src="/logo.webp" alt="Castro Brinquedos" width="165" height="168" />
      <h1>Painel</h1>
      <div class="campo">
        <label for="senha">Senha</label>
        <input id="senha" v-model="senha" type="password" autocomplete="current-password" :aria-invalid="erro ? 'true' : undefined" aria-describedby="erro-senha" />
        <p id="erro-senha" class="campo__erro" role="alert">{{ erro }}</p>
      </div>
      <button class="botao" type="submit" :disabled="ocupado">{{ ocupado ? 'Entrando...' : 'Entrar' }}</button>
      <RouterLink to="/">Ver o site</RouterLink>
    </form>
  </main>
</template>

<script>
import { pedir } from '../servicos/api'
import { comTentativa } from './comum'

export default {
  name: 'Entrar',
  mixins: [comTentativa],
  data: () => ({ senha: '' }),
  methods: {
    async entrar() {
      if (!this.senha) { this.erro = 'Digite a senha.'; return }
      const ok = await this.tentar(() => pedir('POST', '/painel/entrar', { senha: this.senha }))
      this.senha = ''
      if (ok) this.$router.replace('/painel')
    },
  },
}
</script>

<style scoped>
.entrar { min-height: 100vh; display: grid; place-items: center; padding: 24px; background: var(--surface); }
form { width: min(380px, 100%); display: grid; gap: 14px; background: #fff; padding: 32px; border-radius: var(--raio); }
img { height: 96px; width: auto; justify-self: center; }
h1 { font-size: var(--t-xl); }
.campo { margin: 0; }
form > a { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; }
</style>
