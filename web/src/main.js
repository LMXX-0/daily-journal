import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style.css'
// 程序式 API（ElMessage / ElMessageBox）的样式；模板组件样式由 unplugin-vue-components 按需注入
import 'element-plus/theme-chalk/el-message.css'
import 'element-plus/theme-chalk/el-message-box.css'
// 深色模式变量（配合 html.dark）
import 'element-plus/theme-chalk/dark/css-vars.css'

createApp(App).use(router).mount('#app')

// PWA：仅生产环境注册 Service Worker（避免干扰开发热更新）
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.warn('[journal] Service Worker 注册失败', err)
    })
  })
}
