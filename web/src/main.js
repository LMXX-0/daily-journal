import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './style.css'
// 程序式 API（ElMessage / ElMessageBox）的样式；模板组件样式由 unplugin-vue-components 按需注入
import 'element-plus/theme-chalk/el-message.css'
import 'element-plus/theme-chalk/el-message-box.css'

createApp(App).use(router).mount('#app')
