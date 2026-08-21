# Frontend Application / 前端应用

The frontend is a React 19 and Vite workbench for the three-stage EnterpriseFlow user journey.

前端是基于 React 19 和 Vite 构建的三阶段 EnterpriseFlow 工作台。

The interface is organized as selection, confirmation, and result tracking so users always see one clear next action.

界面按选择、处理确认和结果跟踪组织，让用户始终只看到一个清晰的下一步。

## Responsibilities / 职责

- Render the three-stage interaction flow.

  渲染三阶段交互流程。

- Call the local FastAPI API during development and the same-origin /api Function in production.

  开发环境调用本地 FastAPI，线上调用同源 /api Function。

- Display source cards, task steps, statuses, and translated execution logs.

  展示来源卡片、任务步骤、状态和中文执行记录。

## Directory Guide / 目录说明

    src/App.jsx              Application state and page orchestration
    src/App.jsx              应用状态与页面编排
    src/components/         Reusable UI sections
    src/components/         可复用 UI 区块
    src/config/api.js        API base URL resolution
    src/config/api.js        API 基础地址解析
    src/data/mockData.js     Local fallback data
    src/data/mockData.js     本地备用数据
    src/utils/format.js      Display formatting helpers
    src/utils/format.js      展示格式化工具
    src/index.css            Design tokens and responsive layout
    src/index.css            设计变量与响应式布局

## Run Locally / 本地运行

    cd frontend
    npm install
    npm run dev

Open http://127.0.0.1:5173 after the development server starts.

开发服务器启动后，在浏览器打开 http://127.0.0.1:5173。

Set VITE_API_BASE_URL=http://127.0.0.1:8000 for an explicit local backend address.

如果要明确指定本地后端地址，请设置 VITE_API_BASE_URL=http://127.0.0.1:8000。

## Build / 构建

    npm run build

Netlify builds this package with npm run build --prefix frontend and publishes frontend/dist.

Netlify 使用 npm run build --prefix frontend 构建，并发布 frontend/dist。
