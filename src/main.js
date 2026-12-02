import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import store from './store'
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { VApp, VBtn, VContainer, VMain, VTextarea } from 'vuetify/components'

const vuetify = createVuetify({
  theme: {
    defaultTheme: 'light'
  },
  components: {
    VApp,
    VBtn,
    VContainer,
    VMain,
    VTextarea
  }
})

createApp(App).use(store).use(router).use(vuetify).mount('#app')
