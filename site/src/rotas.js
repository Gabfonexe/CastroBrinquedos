import { createRouter, createWebHistory } from 'vue-router'
import Inicio from './paginas/Inicio.vue'

const TITULO = 'Castro Brinquedos'

export const rotas = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Inicio, meta: { titulo: 'Aluguel de brinquedos para festa em Nova Iguaçu' } },
    { path: '/orcamento', component: () => import('./paginas/Orcamento.vue'), meta: { titulo: 'Seu orçamento' } },
    { path: '/pedido-enviado', component: () => import('./paginas/PedidoEnviado.vue'), meta: { titulo: 'Pedido enviado' } },
    { path: '/privacidade', component: () => import('./paginas/Privacidade.vue'), meta: { titulo: 'Política de privacidade' } },
    { path: '/painel/entrar', component: () => import('./painel/Entrar.vue'), meta: { titulo: 'Entrar no painel' } },
    {
      path: '/painel',
      component: () => import('./painel/Painel.vue'),
      children: [
        { path: '', component: () => import('./painel/Hoje.vue'), meta: { titulo: 'Hoje' } },
        { path: 'pedidos', component: () => import('./painel/Pedidos.vue'), meta: { titulo: 'Pedidos' } },
        { path: 'agenda', component: () => import('./painel/Agenda.vue'), meta: { titulo: 'Agenda' } },
        { path: 'brinquedos', component: () => import('./painel/Brinquedos.vue'), meta: { titulo: 'Brinquedos' } },
        { path: 'financeiro', component: () => import('./painel/Financeiro.vue'), meta: { titulo: 'Financeiro' } },
        { path: 'ajustes', component: () => import('./painel/Ajustes.vue'), meta: { titulo: 'Ajustes' } },
      ],
    },
    { path: '/:resto(.*)*', redirect: '/' },
  ],
  scrollBehavior(para, de, salvo) {
    if (salvo) return salvo
    if (para.hash) return { el: para.hash }
    return { top: 0 }
  },
})

rotas.afterEach((para) => { document.title = `${para.meta.titulo} | ${TITULO}` })
