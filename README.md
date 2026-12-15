# 每日记录 Daily Journal

一个轻量的「每日记录」Web 应用。前端 Vue 3 + Vite，后端 Node + Express + MySQL；记录以「MySQL 为权威、浏览器 localStorage 为缓存」双层存储，支持自动同步、Markdown、AI 评论 / 润色、多主题切换、文本云备份与一键导出 / 导入 JSON。

## 特性

- **按日期记录**：每条记录含日期、标题、正文、标签（一天一篇，标签最多 4 个）。
- **列表视图**：按日期倒序展示，关键词搜索标题与正文。
- **编辑 / 删除**：删除有二次确认，避免误删。
- **导出 / 导入**：在「设置 → 存储与备份 → 数据备份」导出全部记录为 JSON，或从 JSON 导入；合并导入同 `id` 保留较新版本。
- **双层存储不丢数据**：记录既写浏览器缓存（离线秒开），又持久化到服务端 MySQL，清缓存 / 换浏览器也能从服务端恢复；个人数据不入 git、不上传 GitHub。
- **文本云备份**：数据变更后 5 分钟内合并一次、启动与每日各一次，把记录 + 周报月报备份到对象存储；「设置 → 存储与备份 → 云备份」可手动触发并查看最近状态。
- **AI 评论**：编辑页一键生成评论，**独立存为 `comment` 字段**，在正文下方以「评论」区块展示、可收起（日视图 / 阅读页各有一块「评论」）；未配置模型时降级为规则评论。
- **AI 润色**：正文一键润色，弹窗里可再修改，确认后替换正文；未配置模型时只做空白整理。
- **AI 提示词自定义**：设置 → AI 提示词，评论 / 润色 / 标签 / 周报四类指令都能改，留空恢复默认。
- **Markdown 标签开关**：设置 → Markdown 标签，标题 / 加粗 / 图片等 11 项可逐项启用或禁用；关闭后只是不再渲染，不改动已保存内容。
- **主题**：设置 → 编辑与阅读 → 外观主题，6 套配色可选（靛蓝 / 晨雾 / 暖阳 / 薄荷 / 暮紫 / 石墨），纯色或渐变背景，深浅色模式独立生效，选择会被记住。
- **写记录模板**：默认「每日三问」，可在「设置 → 写记录模板」自定义或清空；编辑页一键插入 / 取消，模板启用时按钮高亮。
- **设置中接入 AI 与图片存储**：网页「设置」里填写自己的 AI 模型（接口地址 / API Key / 模型名）与 S3 兼容存储（缤纷云等），无需改代码或环境变量。
- **图片上传**：编辑页「插入图片」把图片传到 S3，自动插入 Markdown 图片链接。
- **左侧分组导航**：写作（日视图 / 新建记录）、记录（全部记录 / 日历视图 / 标签）、复盘（统计）、系统（设置 / 关于）、回收站（最近删除，选中时图标变红）五组菜单，由 `web/src/menu.js` 一处配置驱动；面包屑与菜单高亮随路由联动，窄屏自动收纳为抽屉菜单。
- **视图切换**：默认进入「日视图」；日视图可切换任意日期预览（日期面板按「今天=主题色 / 有记录浅色 / 无记录白色 / 当前查看圆环」着色，颜色跟随主题）；日历支持月/周视图，周视图显示 ISO 周序号并提供「AI 周报」，月视图提供「AI 月报」，报告手动生成、可编辑并单独保存到 `journal_report`。
- **统计与标签**：统计页汇总总记录 / 总字数 / 本月 / 当前连续 / 最长连续，并给出 17 周打卡热力图、标签分布与按星期分布；标签页列出全部标签的条数与最近一条记录，点击即可筛选。
- **批量操作**：全部列表可多选记录后批量删除（进「最近删除」，可恢复）。
- **阅读页**：点开任意记录以只读方式查看全文与配图，可按「前一天 / 后一天」逐条浏览。

## 界面预览

| 日视图 | 编辑页（AI 工具与评论） |
|---|---|
| ![日视图](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/day.png) | ![编辑页](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/edit.png) |

| 日历（月 / 周） | 统计页 |
|---|---|
| ![日历](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/calendar.png) | ![统计页](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/stats.png) |

| 标签页 | 设置 · 外观主题（6 套） |
|---|---|
| ![标签页](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/tags.png) | ![设置 · 外观主题](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/theme.png) |

| 设置 · AI 模型与提示词 | 设置 · 存储与备份 |
|---|---|
| ![设置 · AI](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/settings-ai.png) | ![设置 · 存储与备份](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/settings-storage.png) |

| 设置 · 编辑与阅读 | 日历（薄荷主题） |
|---|---|
| ![设置](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/settings.png) | ![日历（薄荷主题）](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/calendar-theme.png) |

| 日视图（移动端） | 移动端抽屉菜单 |
|---|---|
| ![日视图（移动端）](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/mobile-day.png) | ![移动端抽屉菜单](https://cdn.jsdelivr.net/gh/LMXX-0/daily-journal@main/docs/images/menu-mobile-drawer.png) |

## 文档

- [系统说明书](docs/每日记录-系统说明书.docx)：需求分析、系统设计、数据库设计、功能实现、接口、测试、部署与总结（16 页，含 9 张界面图与 18 张表）。
- [演示文稿](docs/每日记录-演示.pptx)：16 页演示 PPT（背景与目标、功能总览、架构与数据流、界面演示、AI 能力、主题、测试、部署）。
- [演示视频](docs/每日记录-演示视频.mp4)：约 40 秒功能演示（日视图 / 编辑 + AI 标签 + AI 评论 / 保存 / 日历 / 统计 / 标签 / 换主题），片头片尾取自 PPT。
- 生成脚本：`scripts/docs/gen_manual.py`（Word）、`scripts/docs/gen_slides.py`（PPT）、`scripts/docs/gen_video.mjs`（CDP 驱动 Chrome 截帧 + ffmpeg 合成，需先启动 `--remote-debugging-port=9333` 的 Chrome）、`scripts/docs/reset_demo_records.mjs`（录制后恢复演示数据）。
- `docs/images/` 同时存放 README 与文档使用的界面截图。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3 + Vite + Element Plus + vue-router |
| 后端 | Node.js 24 + Express 4（静态托管 + 记录 / 报告 / 设置 / AI API + 文本云备份 + `/api/health`、`/api/version`） |
| 数据库 | MySQL 8（`journal_record` / `journal_report` / `app_setting`，脚本见 `sql/`） |
| 对象存储 | S3 兼容（缤纷云 / MinIO / R2 等）：图片上传 + 文本云备份 |
| 缓存 | 浏览器 localStorage（键 `daily-journal:records`） |

## 目录结构

```text
daily-journal/
├── web/                  前端（Vue 3 + Vite）
│   ├── src/
│   │   ├── main.js       入口：挂载 Element Plus 与路由
│   │   ├── App.vue       整体布局：侧栏 + 顶栏（面包屑 / 同步 / 主题）+ 路由出口
│   │   ├── menu.js       菜单配置：分组、图标、路由与面包屑来源
│   │   ├── router.js     路由：日视图 / 全部 / 阅读 / 日历 / 编辑 / 统计 / 标签 / 设置 / 关于
│   │   ├── components/
│   │   │   └── SideMenu.vue  左侧分组导航（桌面侧栏与移动抽屉共用）
│   │   ├── store/
│   │   │   ├── journal.js  本地缓存读写 + 同步/写穿/墓碑（唯一数据入口）
│   │   │   ├── sync.js     与服务端同步（在线合并、离线标记）
│   │   │   ├── server.js   记录 / 报告 / AI / 设置 / 云备份 API 封装
│   │   │   ├── settings.js 本地偏好：Markdown、模板、标签开关
│   │   │   ├── theme.js    主题：6 套配色 + 深浅色
│   │   │   └── config.js   AI / 存储配置与图片上传
│   │   ├── utils/
│   │   │   ├── date.js         日期工具
│   │   │   ├── draft.js        写记录模板的识别 / 插入 / 移除
│   │   │   ├── md-features.js  Markdown 标签分组（轻量，不引入渲染库）
│   │   │   ├── markdown.js     marked 渲染 + DOMPurify 消毒 + 标签开关
│   │   │   └── markdown-text.js 纯文本摘要
│   │   ├── views/
│   │   │   ├── DayView.vue         日视图（日期可切换，自绘日期面板）
│   │   │   ├── JournalList.vue     全部列表、搜索、多选删除
│   │   │   ├── JournalCalendar.vue 日历（月 / 周）+ 周报 / 月报
│   │   │   ├── RecordView.vue      阅读页（只读预览，含前后翻页）
│   │   │   ├── JournalEdit.vue     新建/编辑表单（AI 标签 / 润色 / 评论）
│   │   │   ├── StatsView.vue       统计页（连续天数 / 热力图 / 标签与星期分布）
│   │   │   ├── TagsView.vue        标签页（全部标签与最近记录）
│   │   │   ├── SettingsView.vue    设置页（编辑与阅读 / AI / 存储与备份）
│   │   │   └── AboutView.vue       关于页（版本、技术栈、功能概览）
│   │   └── style.css     全局样式 + 主题变量（`html[data-theme]`）
│   ├── index.html
│   ├── vite.config.js    dev 时把 /api 代理到 :3000
│   └── package.json
├── server/               后端（Express 4 + MySQL）
│   ├── src/index.js      路由：记录 / 报告 / 设置 / AI / 上传 / 云备份 / 健康检查
│   ├── src/db.js         MySQL 连接池、建库建表、老库字段迁移
│   ├── src/repo.js       数据访问（记录 / 报告 / 键值设置）
│   ├── src/ai.js         大模型：评论 / 润色 / 标签 / 周报（无 key 时规则降级）
│   ├── src/config.js     AI 配置、提示词、存储配置、云备份状态
│   ├── src/storage.js    S3 上传与连通性测试
│   ├── src/backup.js     本地 JSON 备份（保留 14 份）
│   ├── src/textbackup.js 文本云备份（5 分钟去抖 + 每日）
│   ├── .env.example      环境变量模板（复制为 .env）
│   └── package.json
├── sql/                  数据库脚本（01_schema.sql / 02_seed.sql）
├── scripts/              本地 MySQL / 启动 / 演示数据 / 图标生成脚本
├── demo/                 演示数据（records.json + 24 张配图）
├── docs/                 文档与截图
├── .gitignore
└── README.md
```

## 快速开始（开发）

**1. 准备数据库**（任选其一）

- 用本机已装的 MySQL：确保服务已启动，执行 `sql/01_schema.sql`（建库建表）；
- 或使用项目自带的本地实例（端口 3307，root 无密码，不影响系统 3306）：

```powershell
.\scripts\dev-mysql.ps1 -Action init     # 首次：初始化数据目录
.\scripts\dev-mysql.ps1 -Action start    # 启动
.\scripts\dev-mysql.ps1 -Action load     # 导入 01_schema.sql / 02_seed.sql
```

**2. 配置并启动后端**

```powershell
cd server
Copy-Item .env.example .env
# 按需修改 .env：本地 3307 实例填 DB_PORT=3307、DB_PASSWORD 留空
npm install
npm start            # 默认 http://localhost:3000（以 .env 的 PORT 为准）
```

> 不想创建 `.env`？用启动脚本注入同样的配置（本地 3307 免密实例，不涉及密钥）：
>
> ```powershell
> .\scripts\start-local.ps1                 # 默认 3000 端口 + 3307 实例
> .\scripts\start-local.ps1 -Port 3100      # 换端口
> .\scripts\start-local.ps1 -DbPort 3306 -DbPassword '你的密码'   # 用你自己的 MySQL
> ```

**3. 启动前端**

```powershell
cd web
npm install
npm run dev          # 打开 http://localhost:5173
```

前端通过 Vite 代理访问 `/api`，默认代理到 `http://localhost:3000`；后端换端口时用 `VITE_API_TARGET` 指定，例如 `$env:VITE_API_TARGET="http://localhost:3100"; npm run dev`。

## 构建与生产运行

```powershell
cd web
npm run build        # 产物输出到 web/dist
cd ..\server
npm start            # Express 托管 web/dist，打开 http://localhost:3000
```

自检：`curl http://localhost:3000/api/health` 应返回 `{"status":"up","storage":"mysql","records":N,...}`。

## 单元测试

```powershell
cd web
npm test             # Vitest + happy-dom
npm run test:watch   # 监听模式
```

覆盖 4 个测试文件、共 34 个用例：

- `store/journal.test.js`：本地读写、按日期排序、损坏数据回退、导入/导出往返、合并与非法输入；
- `store/settings.test.js`：Markdown 开关、模板、标签开关键；
- `utils/draft.test.js`：模板识别 / 插入 / 移除；
- `utils/markdown.test.js`：渲染、XSS 消毒、按标签开关渲染。

## 数据与备份

- 记录**双层存储**：浏览器 localStorage（缓存，离线可用）+ 服务端 MySQL（权威，清缓存 / 换浏览器都能恢复）。
- 启动时自动同步：本地与服务端按「更新时间较新者」合并，离线期间的删除也会在恢复后生效。
- 右上角状态提示当前同步状态：`已同步 · N 条` / `离线 · 本地缓存`（点击可重新同步）。
- **文本云备份**：数据变更后 5 分钟内合并一次、启动 60 秒后一次、之后每 24 小时一次，把全量记录与周报月报导出 JSON 传到对象存储的 `backups/`（`journal-<时间>.json` + `journal-latest.json`）；「设置 → 存储与备份 → 云备份」可手动「立即备份」并查看最近状态。这只是云端副本，MySQL 仍是权威数据源。
- 仍建议定期在「设置 → 存储与备份 → 导出 JSON」做离线备份；换机器时也可用「导入 JSON」恢复。
- 仓库只含代码与文档；`server/data/` 已加入 `.gitignore`，个人记录数据不会提交到 git。

### 存储位置

```mermaid
flowchart LR
  UI["浏览器页面"] --> LS["localStorage 缓存"]
  UI -->|HTTP| API["Express :3000"]
  API -->|SQL| DB[("MySQL 本机<br/>journal_record / journal_report")]
  API -->|PutObject| S3[("对象存储 backups/<br/>journal-最新.json")]
  API -->|上传图片| IMG[("对象存储 journal/<br/>日期/UUID.png")]
  DB -.->|5 分钟去抖 / 每日| S3
  classDef cloud fill:#e8f3ff,stroke:#409eff,color:#1c3d5a
  classDef local fill:#fff7e6,stroke:#e6a23c,color:#7a4b00
  class S3,IMG cloud
  class DB local
```

## 演示数据（demo/）

`demo/` 是一套可直接导入的测试数据，覆盖 100 天（2026-07-20 ~ 2026-12-08）：

- `demo/records.json`：**100 条**记录，正文 21 ~ 256 字（整体落在 10 ~ 300 字区间）：64 条纯文字 + 36 条 Markdown（标题 / 列表 / 引用 / 代码块 / 图片混排），其中 24 条带配图，标签均含「示例」；
- `demo/images/01..24.png`：24 张 800×450 示例配图，由 `scripts/gen-demo-data.py` 用 Pillow 本地生成（渐变 + 标题 + 副标题 + 编号），不依赖外部图床，可重复执行覆盖。

内容参考微博、小红书、豆瓣、V2EX 等平台公开的日常记录语感**原创改写**（非逐字抓取），涵盖工作、阅读、运动、做饭、旅行、情绪、复盘等主题，便于测试列表、日历、Markdown 渲染、阅读页和 AI 周报/月报。

导入方式：**设置 → 存储与备份 → 导入 JSON**，选择 `demo/records.json` → 合并导入（同一天已有记录时按 `id`/日期合并，保留较新者）。
图片走服务器 `/demo/images/...` 静态路由（`server/src/index.js` 中注册），无需额外配置。

## 设置（编辑 / AI / 存储与备份）

左侧导航「系统 → 设置」，按功能分成三个标签页，避免页面过长：

- **编辑与阅读**：Markdown 编辑与预览开关（关闭后 Markdown 标签开关会一并隐藏）、可展开查看**支持的 Markdown 语法**（标题 / 强调 / 列表 / 引用 / 代码 / 链接图片 / 表格，marked + DOMPurify 消毒）、逐项 Markdown 标签开关、写记录模板。
- **AI**：接口地址（OpenAI 兼容，如 `https://dashscope.aliyuncs.com/compatible-mode/v1`）、API Key、模型名，以及评论 / 润色 / 标签 / 周报四类提示词（各带「恢复默认」，存 `app_setting.ai_prompts`）。
- **存储与备份**：图片存储（S3 兼容，如缤纷云：Endpoint `https://s3.bitiful.net`、Region `cn-east-1`）、云备份（手动「立即备份」+ 最近状态）、导出 / 导入 JSON。
- **主题**在「编辑与阅读」顶部：6 套配色（靛蓝 / 晨雾 / 暖阳 / 薄荷 / 暮紫 / 石墨），主色 + 背景由 `--theme-accent` / `--page-bg` 驱动，日历、日期面板与统计热力图都跟随主色。
- AI 与图片存储都有 **「测试连接」**：AI 会发一次最小对话并返回耗时，图片存储会校验存储桶是否可访问。

配置保存在数据库 `app_setting` 表；API Key / Secret 只写不读，前端仅显示「已配置」。

## 部署（Docker）

```powershell
docker compose up -d --build
# 访问 http://localhost:3000
```

- 多阶段构建：`server/Dockerfile` 先构建前端，再由 Node 运行后端静态托管；
- 数据卷：`./server/data:/app/server/data`（本地 JSON 备份与图片缓存，不进镜像）；记录主体在 MySQL，生产建议外接数据库或给 MySQL 单独挂卷。

## 安全与备份

- **安全**：helmet 安全响应头 + CSP、`/api/` 限流（300 次/分）、记录字段长度与数量上限校验；API Key / Secret 只写不读，前端只显示「已配置」。
- **本地 JSON 备份**：服务端启动时及每 24 小时把全量记录导出到 `server/data/backups/`，保留最近 14 份（不入 git）。
- **云备份**：数据变更后 5 分钟内合并一次、启动 60 秒后一次、之后每 24 小时一次，把记录 + 周报月报上传到对象存储 `backups/`（`journal-<时间>.json` + `journal-latest.json`）；「设置 → 存储与备份 → 云备份」可手动触发并查看最近一次时间与条数。
- **CI**：`.github/workflows/ci.yml` 在 push / PR 时执行 安装 → lint → 测试 → 构建。

## 推送到 GitHub

```powershell
git remote add origin https://github.com/LMXX-0/daily-journal.git
git push -u origin main
```

## 开发约定

- 组件不直接访问 `localStorage`，所有读写走 `web/src/store/journal.js`；同步走 `syncWithServer()`。
- 记录结构：`{ id, date: 'YYYY-MM-DD', title, content, comment, tags, createdAt, updatedAt }`。
- 颜色一律走主题变量：主色用 `var(--theme-accent)`、浅色底用 `var(--page-accent-soft)`，不要在组件里写死蓝色；新增主题只需在 `style.css` 追加一段 `html[data-theme='…']`（主色 + 背景），Element Plus 主色阶由 `color-mix()` 推导。
- 同步模型：`GET /api/records` 拉取、`PUT /api/records` 合并写穿、`DELETE /api/records/:id` 删除、`POST /api/records/replace` 全量替换。
- 前端 Element Plus **按需引入**（`unplugin-vue-components`），新增 `<el-*>` 组件无需手动注册；程序式 `ElMessage` / `ElMessageBox` 的样式在 `main.js` 显式引入。
- 路由**懒加载**：编辑页组件进入时才加载，首屏只加载列表页所需组件。
- 后端保持轻量：MySQL 为权威存储，用 `mysql2` 连接池直接写 SQL，不引入 ORM。
