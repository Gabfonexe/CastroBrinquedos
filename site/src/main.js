import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { rotas } from './rotas'
import './estilos/base.css'

createApp(App).use(createPinia()).use(rotas).mount('#app')
