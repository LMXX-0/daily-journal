# 变更记录（Changelog）

> 每次改动在此追加一条记录，便于回溯。

## 2026-12-01

### 测试数据
- 新增 `scripts/seed-demo.mjs`：向 `server/data/journal.json` **幂等追加**一批演示记录（覆盖近几个月、带标签），便于测试列表、日历、统计与标签筛选；不会覆盖已有记录。用法：`node scripts/seed-demo.mjs`。

### 一天一篇 + 最近删除
- 改为「一天一篇」：同一天只保留一篇记录，新建时若该日期已有记录则直接进入编辑；编辑时改到已被占用的日期会提示冲突；
- 新增「最近删除」：删除改为移入回收站（支持恢复 / 彻底删除 / 清空），删除确认与提示文案同步更新；
- 数据层新增 getRecordByDate / listTrash / softDeleteLocal / restoreLocal / purgeRecord / clearTrash / restoreAndSync；
- 单元测试补充「一天一篇」与「回收站」用例。

### 4.2 日历视图 + 统计 + 标签筛选

- 新增「日历」页（`/calendar`）：月历展示每日是否有记录；点击有记录日期可编辑、点击空白日期可新建当天记录；支持上月/下月/回到今天；
- 统计：总记录数、本月记录数、连续记录天数；
- 列表页新增标签筛选下拉，与搜索、分页联动；
- 顶栏新增「记录 / 日历」导航。

### 列表性能：搜索防抖 + 分页

- 搜索输入 300ms 防抖，避免每次按键都全量过滤；
- 记录超过 200 条时启用分页（每页 20 条），控制同时渲染的卡片数量；
- 筛选结果走 `computed` 缓存，搜索/同步后自动回到第 1 页。

### 移除心情模块
- 编辑页移除心情选择，列表页移除心情图标；
- 数据模型去掉 `mood` 字段，删除 `web/src/utils/mood.js`；
- 历史记录中的旧 `mood` 字段不影响使用（展示忽略，重新保存时会自动去掉）。

### 工程化：ESLint + Prettier + 提交钩子

- 根目录引入 ESLint（flat config，eslint-plugin-vue + prettier 兼容）与 Prettier；
- 新增 `npm run lint` / `npm run lint:fix` / `npm run format`；
- husky + lint-staged：`pre-commit` 钩子对暂存文件自动 `eslint --fix` + `prettier --write`；
- 现有代码一次性格式规范化（文档 md 除外）。

### 写入容错 + 导入导出体验 + 行尾统一

- 保存/删除失败（如 localStorage 配额超限）不再静默：给出明确提示、保留编辑内容，不再误报「已保存」；
- 导入前弹出确认：展示有效/无效条数，并可选「合并」或「覆盖」；
- 导出空数据时提示「暂无记录可导出」；
- 新增 `.gitattributes` 统一 LF 换行，消除提交时的 CRLF 警告。

### 心情改为小图标点选式
- 编辑页心情从单选框改为三个小图标（😊 😐 😔），点击点选；
- 再次点击已选中的图标即取消，保持「可选」；
- 列表页心情展示同步改为小图标（悬停显示文字）。

### 列表操作悬停显示；心情可选
- 记录卡片的「编辑 / 删除」默认隐藏，鼠标悬停或聚焦时淡入；触屏设备常显；
- 心情标注为「（可选）」，并可清除。

### M1：包体积与单元测试
- Element Plus 按需引入 + 路由懒加载 + vue-vendor 分包；
  首屏 JS 由 ~1049 KB 降至 ~256 KB（gzip 355→98 KB），编辑页 205 KB 独立懒加载；
- 引入 Vitest + happy-dom，11 个用例覆盖 store 读写 / 排序 / 导入导出 / 容错。

### 记录持久化（解决数据丢失）
- 服务端 `server/data/journal.json` 为权威存储，浏览器 localStorage 为缓存；
- 启动自动同步、保存/删除写穿、离线删除墓碑；顶栏同步状态提示；
- `server/data/` 加入 `.gitignore`，个人数据不入库。

### 初始版本
- Vue 3 + Vite + Element Plus 前端；Express 后端（静态托管 + 健康检查）；
- 每日记录：列表 / 搜索 / 新建 / 编辑 / 删除 / 导出导入 JSON；
- 推送到 GitHub：`LMXX-0/daily-journal`。
