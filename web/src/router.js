import { createRouter, createWebHistory } from 'vue-router'

// 路由懒加载：每个页面单独成 chunk，首屏只加载当前页
const DayView = () => import('./views/DayView.vue')
const JournalList = () => import('./views/JournalList.vue')
const RecordView = () => import('./views/RecordView.vue')
const JournalCalendar = () => import('./views/JournalCalendar.vue')
const JournalEdit = () => import('./views/JournalEdit.vue')
const SettingsView = () => import('./views/SettingsView.vue')
const StatsView = () => import('./views/StatsView.vue')
const TagsView = () => import('./views/TagsView.vue')
const AboutView = () => import('./views/AboutView.vue')

// meta.group / meta.title 会被侧栏面包屑读取，保持与 menu.js 一致
const routes = [
  {
    path: '/day/:date?',
    name: 'day',
    component: DayView,
    meta: { group: '写作', title: '日视图' },
  },
  {
    path: '/all',
    name: 'list',
    component: JournalList,
    meta: { group: '记录', title: '全部记录' },
  },
  {
    path: '/view/:id',
    name: 'view',
    component: RecordView,
    meta: { group: '记录', title: '记录详情' },
  },
  {
    path: '/calendar',
    name: 'calendar',
    component: JournalCalendar,
    meta: { group: '记录', title: '日历视图' },
  },
  {
    path: '/edit/:id?',
    name: 'edit',
    component: JournalEdit,
    meta: { group: '写作', title: '新建记录' },
  },
  {
    path: '/settings',
    name: 'settings',
    component: SettingsView,
    meta: { group: '系统', title: '设置' },
  },
  { path: '/stats', name: 'stats', component: StatsView, meta: { group: '复盘', title: '统计' } },
  { path: '/tags', name: 'tags', component: TagsView, meta: { group: '记录', title: '标签' } },
  { path: '/about', name: 'about', component: AboutView, meta: { group: '系统', title: '关于' } },
  { path: '/', redirect: '/day' },
  { path: '/today', redirect: '/day' },
  { path: '/:pathMatch(.*)*', redirect: '/day' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
