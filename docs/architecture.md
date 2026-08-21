# Architecture Notes / 架构说明

EnterpriseFlow is split into a local Python service and a public serverless runtime that share the same business contract.

EnterpriseFlow 分为本地 Python 服务和线上无服务器运行时，两者共享同一套业务契约。

## Runtime Boundaries / 运行边界

The React application owns page state, user input, rendering, and progressive navigation.

React 应用负责页面状态、用户输入、页面渲染和渐进式导航。

The local FastAPI application owns development persistence, PDF parsing, Swagger, and Python service composition.

本地 FastAPI 应用负责开发数据持久化、PDF 解析、Swagger 和 Python 服务编排。

The Netlify Function owns public same-origin API requests and lightweight persistent state.

Netlify Function 负责线上同源 API 请求和轻量持久化状态。

## Request Flow / 请求流程

    Browser -> React frontend -> /api -> Netlify Function -> Netlify Blobs
    浏览器 -> React 前端 -> /api -> Netlify Function -> Netlify Blobs

    Browser -> React frontend -> localhost:8000 -> FastAPI -> SQLite
    浏览器 -> React 前端 -> localhost:8000 -> FastAPI -> SQLite

The frontend chooses the API base URL from VITE_API_BASE_URL.

前端通过 VITE_API_BASE_URL 选择 API 基础地址。

Netlify sets this value to /api, while local development can point it to http://127.0.0.1:8000.

Netlify 将该值设置为 /api，本地开发可以指向 http://127.0.0.1:8000。

## Business Flow / 业务流程

The agent classifies the request as policy question, task creation, or task status query.

Agent 将请求识别为制度问答、任务创建或任务状态查询。

The retrieval service searches document chunks and returns source references.

检索服务搜索文档片段并返回来源依据。

The task service creates a task with one active step and rejects skipped-step completion.

任务服务创建只有一个当前步骤可操作的任务，并拒绝跳步完成。

The execution log records each meaningful tool and result transition for user-visible traceability.

执行记录保存每个重要工具动作和结果变化，便于用户查看完整链路。

## Scaling Boundary / 扩展边界

The current public Function is designed for a lightweight demonstration and small shared workbench.

当前线上 Function 面向轻量演示和小规模共享工作台。

For enterprise production, replace the blob state adapter with a managed database, add authentication and authorization, and move long-running jobs to a queue-backed worker.

如果用于企业生产环境，应将 Blob 状态适配器替换为托管数据库，补充认证授权，并将长任务迁移到队列 Worker。
