# 每日记录 Daily Journal

一个轻量的「每日记录」Web 应用。用 Vue 3 + Vite 写前端，记录保存在浏览器 `localStorage`，支持一键导出 / 导入 JSON 备份；Node + Express 提供静态托管与轻量 API。

## 特性

- **按日期记录**：每条记录含日期、标题、正文、心情、标签。
- **列表视图**：按日期倒序展示，关键词搜索标题与正文。
- **编辑 / 删除**：删除有二次确认，避免误删。
- **导出 / 导入**：全部记录导出为 JSON；导入采用合并策略，同 `id` 保留较新版本，不会清空现有数据。
- **本地优先**：记录只存在浏览器，不写数据库、不上传 GitHub。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Vue 3 + Vite + Element Plus + vue-router |
| 后端 | Node.js 24 + Express 4（静态托管 + `/api/health`、`/api/version`） |
| 存储 | 浏览器 localStorage（键 `daily-journal:records`） |

## 目录结构

```text
daily-journal/
├── web/                  前端（Vue 3 + Vite）
│   ├── src/
│   │   ├── main.js       入口：挂载 Element Plus 与路由
│   │   ├── App.vue       整体布局
│   │   ├── router.js     路由：列表页 / 编辑页
│   │   ├── store/
│   │   │   └── journal.js  localStorage 读写与导出/导入（唯一数据入口）
│   │   ├── views/
│   │   │   ├── JournalList.vue   列表、搜索、删除、导出/导入
│   │   │   └── JournalEdit.vue   新建/编辑表单
│   │   └── style.css     全局基础样式
│   ├── index.html
│   ├── vite.config.js    dev 时把 /api 代理到 :3000
│   └── package.json
├── server/               后端（Express 4）
│   ├── src/index.js      /api/health、/api/version、静态托管、SPA 回退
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

后端在开发阶段可选（前端已通过 Vite 代理访问 `/api`）；需要联调时：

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

自检：`curl http://localhost:3000/api/health` 应返回 `{"status":"up","storage":"localStorage",...}`。

## 数据与备份

- 记录存于浏览器 `localStorage`，**清理浏览器缓存会丢失**，请定期在「列表页 → 导出 JSON」备份。
- 换浏览器或换机器时用「导入 JSON」恢复；导入为合并策略，不会覆盖已有记录。
- 仓库只含代码与文档，个人记录数据不会提交到 git。

## 推送到 GitHub

```powershell
git remote add origin https://github.com/LMXX-0/daily-journal.git
git push -u origin main
```

## 开发约定

- 组件不直接访问 `localStorage`，所有读写走 `web/src/store/journal.js`。
- 记录结构：`{ id, date: 'YYYY-MM-DD', title, content, mood, tags, createdAt, updatedAt }`。
- 后端保持轻量：只做静态托管与健康检查，不引入数据库。
