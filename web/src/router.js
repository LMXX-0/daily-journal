import { createRouter, createWebHistory } from 'vue-router'
import JournalList from './views/JournalList.vue'
import JournalEdit from './views/JournalEdit.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'list', component: JournalList },
    { path: '/edit/:id?', name: 'edit', component: JournalEdit }
  ]
})
