import { createRouter, createWebHistory } from 'vue-router'

// 路由级别懒加载：编辑页及其较重的表单组件在进入时才加载
export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/today' },
    { path: '/today', name: 'today', component: () => import('./views/TodayView.vue') },
    { path: '/all', name: 'list', component: () => import('./views/JournalList.vue') },
    { path: '/view/:id', name: 'view', component: () => import('./views/RecordView.vue') },
    { path: '/calendar', name: 'calendar', component: () => import('./views/JournalCalendar.vue') },
    { path: '/edit/:id?', name: 'edit', component: () => import('./views/JournalEdit.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/today' },
  ],
})
