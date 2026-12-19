<template>
  <Topo />
  <main class="faixa texto">
    <h1>Política de privacidade</h1>
    <p>Esta página explica o que a Castro Brinquedos faz com os dados que você informa ao pedir um orçamento. Atualizada em 19 de dezembro de 2026.</p>
    <h2>O que coletamos</h2>
    <p>Nome, celular, bairro e cidade da festa, data, brinquedos escolhidos e, se você quiser, e-mail e observações. Para evitar abuso, o endereço de internet vira um código que não permite identificar você e é descartado em até 1 hora.</p>
    <h2>Para que usamos</h2>
    <p>Só para responder o orçamento, combinar a entrega e manter o histórico das locações. Não vendemos nem usamos seus dados para anúncios.</p>
    <h2>Onde ficam</h2>
    <p>Em uma planilha privada na conta Google da empresa. O site é servido pela Cloudflare, que processa o acesso às páginas. Se você escolher falar pelo WhatsApp, vale também a política do WhatsApp.</p>
    <h2>Por quanto tempo</h2>
    <p>Pedidos que não viram locação perdem os dados pessoais depois de cerca de 12 meses. Os de locações realizadas são mantidos para o controle financeiro da empresa.</p>
    <h2>Cookies</h2>
    <p>Não usamos cookies de anúncio nem de medição. Os brinquedos que você escolhe ficam guardados no seu navegador até você fechar a aba.</p>
    <h2>Seus direitos</h2>
    <p>Você pode pedir para ver, corrigir ou apagar seus dados. <a :href="link" target="_blank" rel="noopener noreferrer">Chame no WhatsApp</a> e informe o protocolo do pedido, se tiver.</p>
  </main>
  <Rodape />
</template>

<script>
import Rodape from '../componentes/Rodape.vue'
import Topo from '../componentes/Topo.vue'
import { linkWhatsapp } from '../dados/empresa'

export default {
  name: 'Privacidade',
  components: { Rodape, Topo },
  computed: { link() { return linkWhatsapp('Olá! Quero falar sobre os meus dados pessoais.') } },
}
</script>

<style scoped>
.texto { padding-block: 40px 88px; max-width: 760px; }
h1 { font-size: var(--t-2xl); margin-bottom: 20px; }
h2 { font-size: var(--t-lg); margin: 32px 0 8px; }
</style>
