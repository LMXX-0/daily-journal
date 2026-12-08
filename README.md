# 每日记录 Daily Journal

一个轻量的「每日记录」Web 应用。用 Vue 3 + Vite 写前端，记录以「服务端文件为权威、浏览器 localStorage 为缓存」双层存储，支持自动同步与一键导出 / 导入 JSON；Node + Express 提供静态托管与记录 API。

## 特性

- **按日期记录**：每条记录含日期、标题、正文、心情、标签。
- **列表视图**：按日期倒序展示，关键词搜索标题与正文。
- **编辑 / 删除**：删除有二次确认，避免误删。
- **导出 / 导入**：全部记录导出为 JSON；导入采用合并策略，同 `id` 保留较新版本，不会清空现有数据。
- **双层存储不丢数据**：记录既写浏览器缓存（离线秒开），又持久化到服务端 `server/data/journal.json`，清缓存 / 换浏览器也能从服务端恢复；个人数据不入 git、不上传 GitHub。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3 + Vite + Element Plus + vue-router |
| 后端 | Node.js 24 + Express 4（静态托管 + 记录 CRUD API + `/api/health`、`/api/version`） |
| 存储 | 服务端 `server/data/journal.json`（权威）+ 浏览器 localStorage（缓存，键 `daily-journal:records`） |

## 目录结构

```text
daily-journal/
├── web/                  前端（Vue 3 + Vite）
│   ├── src/
│   │   ├── main.js       入口：挂载 Element Plus 与路由
│   │   ├── App.vue       整体布局
│   │   ├── router.js     路由：列表页 / 编辑页
│   │   ├── store/
│   │   │   ├── journal.js  本地缓存读写 + 同步/写穿/墓碑（唯一数据入口）
│   │   │   └── server.js   服务端记录 API 封装
│   │   ├── views/
│   │   │   ├── JournalList.vue   列表、搜索、删除、导出/导入
│   │   │   └── JournalEdit.vue   新建/编辑表单
│   │   └── style.css     全局基础样式
│   ├── index.html
│   ├── vite.config.js    dev 时把 /api 代理到 :3000
│   └── package.json
├── server/               后端（Express 4）
│   ├── src/index.js      记录 CRUD API、/api/health、/api/version、静态托管、SPA 回退
│   ├── src/store.js      记录文件读写（data/journal.json，原子写）
│   ├── data/journal.json 权威数据文件（.gitignore 已排除，不入库）
│   └── package.json
├── .gitignore
└── README.md
```

## 快速开始（开发）

```powershell
cd web
npm install
npm run dev          # 打开 http://localhost:5173
```

后端用于数据持久化与同步，**建议一并启动**（前端已通过 Vite 代理访问 `/api`）；不启动后端时应用以「离线本地缓存」模式运行，数据仅存浏览器：

```powershell
cd server
npm install
npm start            # http://localhost:3000
```

## 构建与生产运行

```powershell
cd web
npm run build        # 产物输出到 web/dist
cd ..\server
npm start            # Express 托管 web/dist，打开 http://localhost:3000
```

自检：`curl http://localhost:3000/api/health` 应返回 `{"status":"up","storage":"server-file","records":0,...}`。

## 单元测试

```powershell
cd web
npm test             # Vitest + happy-dom，运行 src/store/journal.test.js
npm run test:watch   # 监听模式
```

覆盖：本地读写、按日期排序、损坏数据回退、导入/导出往返、导入合并/覆盖与非法输入。

## 数据与备份

- 记录**双层存储**：浏览器 localStorage（缓存，离线可用）+ 服务端 `server/data/journal.json`（权威，清缓存 / 换浏览器都能恢复）。
- 启动时自动同步：本地与服务端按「更新时间较新者」合并，离线期间的删除也会在恢复后生效。
- 右上角状态提示当前同步状态：`已同步 · N 条` / `离线 · 本地缓存`（点击可重新同步）。
- 仍建议定期在「列表页 → 导出 JSON」做离线备份；换机器时也可用「导入 JSON」恢复。
- 仓库只含代码与文档；`server/data/` 已加入 `.gitignore`，个人记录数据不会提交到 git。

## 部署（Docker）

```powershell
docker compose up -d --build
# 访问 http://localhost:3000
```

- 多阶段构建：`server/Dockerfile` 先构建前端，再由 Node 运行后端静态托管；
- 数据卷：`./server/data:/app/server/data`，记录持久化在宿主机（不进镜像）。

## 安全与自动备份

- **安全**：helmet 安全响应头 + CSP、`/api/` 限流（300 次/分）、记录字段长度与数量上限校验。
- **自动备份**：服务端启动时及每 24 小时把 `server/data/journal.json` 复制到 `server/data/backups/`，保留最近 14 份（同样不入 git）。
- **CI**：`.github/workflows/ci.yml` 在 push / PR 时执行 安装 → lint → 测试 → 构建。

## 推送到 GitHub

```powershell
git remote add origin https://github.com/LMXX-0/daily-journal.git
git push -u origin main
```

## 开发约定

- 组件不直接访问 `localStorage`，所有读写走 `web/src/store/journal.js`；同步走 `syncWithServer()`。
- 记录结构：`{ id, date: 'YYYY-MM-DD', title, content, tags, createdAt, updatedAt }`。
- 同步模型：`GET /api/records` 拉取、`PUT /api/records` 合并写穿、`DELETE /api/records/:id` 删除、`POST /api/records/replace` 全量替换。
- 前端 Element Plus **按需引入**（`unplugin-vue-components`），新增 `<el-*>` 组件无需手动注册；程序式 `ElMessage` / `ElMessageBox` 的样式在 `main.js` 显式引入。
- 路由**懒加载**：编辑页组件进入时才加载，首屏只加载列表页所需组件。
- 后端保持轻量：文件存储，不引入数据库。
