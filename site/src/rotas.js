import { createRouter, createWebHistory } from 'vue-router'
import Inicio from './paginas/Inicio.vue'

export const rotas = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Inicio },
    { path: '/:resto(.*)*', redirect: '/' },
  ],
  scrollBehavior(para, _de, salvo) {
    if (salvo) return salvo
    if (para.hash) return { el: para.hash }
    return { top: 0 }
  },
})
