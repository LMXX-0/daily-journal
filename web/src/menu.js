/**
 * 侧边导航的单一配置源。
 * 新增页面时只需：router.js 加路由（带 meta.title/meta.group）+ 这里加一项，
 * 侧栏与面包屑会自动跟随，无需改动 App.vue。
 */
import {
  Calendar,
  Clock,
  DataAnalysis,
  Delete,
  EditPen,
  InfoFilled,
  List,
  PriceTag,
  Setting,
} from '@element-plus/icons-vue'

export const menuGroups = [
  {
    title: '写作',
    items: [
      { title: '日视图', path: '/day', icon: Calendar },
      { title: '新建记录', path: '/edit', icon: EditPen },
    ],
  },
  {
    title: '记录',
    items: [
      { title: '全部记录', path: '/all', icon: List },
      { title: '日历视图', path: '/calendar', icon: Clock },
      { title: '标签', path: '/tags', icon: PriceTag },
    ],
  },
  {
    title: '复盘',
    items: [{ title: '统计', path: '/stats', icon: DataAnalysis }],
  },
  {
    title: '系统',
    items: [
      { title: '设置', path: '/settings', icon: Setting },
      { title: '关于', path: '/about', icon: InfoFilled },
    ],
  },
  {
    title: '回收站',
    items: [{ title: '最近删除', path: '/all?trash=1', icon: Delete, danger: true }],
  },
]

/** 按完整路径（含 query）查找菜单项，供测试与面包屑兜底使用 */
export function findMenuItem(fullPath) {
  for (const group of menuGroups) {
    for (const item of group.items) {
      if (item.path === fullPath) return { group: group.title, ...item }
    }
  }
  return null
}
