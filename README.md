# EnterpriseFlow Copilot

EnterpriseFlow Copilot is a full-stack enterprise policy Q&A and workflow execution workbench.

EnterpriseFlow Copilot 是一个前后端一体化的企业制度问答与流程执行工作台。

The project turns an employee question or process request into a source-backed answer, a traceable task, and a visible next action.

项目把员工的问题或流程请求，转化为带依据的回答、可跟踪的任务和清晰的下一步动作。

## Production Status / 生产状态

The public application is deployed at [https://enterpriseflow-copilot-demo.netlify.app](https://enterpriseflow-copilot-demo.netlify.app).

线上应用地址是 [https://enterpriseflow-copilot-demo.netlify.app](https://enterpriseflow-copilot-demo.netlify.app)。

The public frontend and the /api backend are served by the same Netlify site, so the browser does not depend on a private localhost service.

线上前端和 /api 后端由同一个 Netlify 站点提供，不依赖用户电脑上的本地服务。

The public health endpoint is [https://enterpriseflow-copilot-demo.netlify.app/api/health](https://enterpriseflow-copilot-demo.netlify.app/api/health).

线上健康检查地址是 [https://enterpriseflow-copilot-demo.netlify.app/api/health](https://enterpriseflow-copilot-demo.netlify.app/api/health)。

## Product Capabilities / 产品能力

- Search enterprise policies and process documents with source references.

  检索企业制度和流程文档，并返回对应来源依据。

- Answer policy questions through a rule-based agent and lightweight retrieval pipeline.

  通过规则型 Agent 和轻量检索链路回答制度问题。

- Create reimbursement, leave, procurement, and onboarding workflow tasks.

  支持创建报销、请假、采购和入职流程任务。

- Enforce sequential task progression so users cannot skip required steps.

  强制任务按顺序推进，避免用户跳过必需步骤。

- Display execution logs in clear Chinese labels instead of raw tool payloads.

  使用清晰的中文标签展示执行记录，不直接展示难读的原始工具数据。

- Upload .md and .txt policy documents from the public workbench.

  可以在线上工作台上传 .md 和 .txt 制度文档。

## Architecture / 系统架构

The React and Vite frontend is built into static assets and served by Netlify CDN.

React + Vite 前端会构建成静态资源，并由 Netlify CDN 提供访问。

The Netlify Function at netlify/functions/api.mjs exposes the same-origin /api application interface.

netlify/functions/api.mjs 提供同源 /api 应用接口。

The local FastAPI service remains available for local development, Swagger, PDF parsing, and heavier workloads.

本地 FastAPI 服务继续用于本地开发、Swagger 调试、PDF 解析和更重的工作负载。

The public Function uses Netlify Blobs for site-scoped persistence of documents, tasks, conversations, and execution logs.

线上 Function 使用 Netlify Blobs 持久化站点级别的制度、任务、会话和执行记录。

See the detailed architecture note in [docs/architecture.md](docs/architecture.md).

详细架构说明请查看 [docs/architecture.md](docs/architecture.md)。

## Repository Layout / 仓库目录

    backend/                 Local FastAPI backend and Python tests
    backend/                 本地 FastAPI 后端和 Python 测试
    frontend/                React + Vite frontend source
    frontend/                React + Vite 前端源码
    netlify/functions/       Public Netlify Function API
    netlify/functions/       线上 Netlify Function API
    demo_docs/               Seed policy and process documents
    demo_docs/               示例制度和流程文档
    scripts/                 Local seed and smoke-test scripts
    scripts/                 本地初始化和冒烟测试脚本
    docs/                    Architecture and engineering notes
    docs/                    架构和工程说明
    .github/workflows/       Continuous integration workflow
    .github/workflows/       持续集成工作流
    netlify.toml             Full-stack Netlify build configuration
    netlify.toml             全栈 Netlify 构建配置

The frontend and backend boundaries are documented separately in frontend/README.md and backend/README.md.

前端和后端边界分别记录在 frontend/README.md 与 backend/README.md 中。

## Requirements / 环境要求

Use Node.js 22 or a compatible current LTS release for the frontend and Netlify build.

前端和 Netlify 构建建议使用 Node.js 22 或兼容的当前 LTS 版本。

Use Python 3.11 or newer for the local FastAPI backend.

本地 FastAPI 后端需要 Python 3.11 或更高版本。

Use Git and GitHub CLI when you want to publish or maintain the repository.

如果需要发布或维护仓库，请准备 Git 和 GitHub CLI。

## Quick Start / 快速开始

### 1. Clone the repository / 第一步：克隆仓库

    git clone https://github.com/asdaxzcwqsa/EnterpriseFlow.git
    cd EnterpriseFlow

### 2. Install frontend and Netlify dependencies / 第二步：安装前端和 Netlify 依赖

    npm install
    npm ci --prefix frontend

The root package installs the Netlify Blobs runtime, while the frontend lockfile installs the React application dependencies.

根目录依赖负责安装 Netlify Blobs 运行时，前端锁文件负责安装 React 应用依赖。

### 3. Install local backend dependencies / 第三步：安装本地后端依赖

    cd backend
    python -m venv .venv
    .venv\Scripts\activate
    pip install -r requirements.txt
    cd ..

### 4. Configure local environment / 第四步：配置本地环境

Copy .env.example to .env and adjust values for your machine.

复制 .env.example 为 .env，再根据本机环境调整配置。

The default local configuration uses the mock LLM provider and does not require an external model key.

默认本地配置使用 mock LLM，不需要额外的模型密钥。

### 5. Start the local backend / 第五步：启动本地后端

    cd backend
    .venv\Scripts\activate
    uvicorn app.main:app --reload --port 8000

The local backend health endpoint is http://127.0.0.1:8000/health.

本地后端健康检查地址是 http://127.0.0.1:8000/health。

### 6. Start the local frontend / 第六步：启动本地前端

    cd frontend
    npm run dev

Open http://127.0.0.1:5173 in a browser.

在浏览器打开 http://127.0.0.1:5173。

The local frontend uses VITE_API_BASE_URL when it is set and otherwise falls back to the local backend.

本地前端优先使用 VITE_API_BASE_URL，未设置时默认访问本地后端。

## User Workflow / 用户操作闭环

The first page is the entry point for choosing a policy question, a workflow task, or an existing task.

第一个页面用于选择制度问答、流程任务或已有任务。

The second page collects only the information required for the selected action.

第二个页面只收集当前操作真正需要的信息。

The third page shows the answer, sources, task status, next step, and execution timeline.

第三个页面展示回答、来源、任务状态、下一步和执行时间线。

For policy Q&A, the system retrieves matching document chunks before generating an answer.

制度问答会先检索匹配的文档片段，再生成回答。

For workflow tasks, the system creates a task and enables only the current step.

流程任务会创建任务，并且只开放当前步骤。

For every action, the execution log records intent recognition, retrieval, task actions, and result generation.

每次操作都会在执行记录中记录意图识别、检索、任务动作和结果生成。

## API Overview / API 概览

The public API uses the /api prefix and is available from the same hostname as the frontend.

线上 API 使用 /api 前缀，与前端使用同一个域名。

    GET  /api/health
    GET  /api/documents
    GET  /api/documents/search?query=...
    POST /api/documents/upload
    POST /api/chat/agent
    POST /api/chat/rag
    GET  /api/tasks
    POST /api/tasks
    GET  /api/tasks/{id}
    GET  /api/tasks/{id}/status
    POST /api/tasks/{id}/steps/{stepIndex}/complete
    GET  /api/logs

The local FastAPI service exposes equivalent business routes without the /api prefix.

本地 FastAPI 服务提供对应业务路由，但不使用 /api 前缀。

## Tests and Quality Checks / 测试与质量检查

Run the backend unit tests from the backend directory.

在 backend 目录执行后端单元测试。

    cd backend
    python -m unittest discover tests -v

Build the frontend exactly as Netlify does.

按照 Netlify 的方式构建前端。

    npm run build --prefix frontend

Validate the Netlify full-stack build and Function bundling locally.

在本地验证 Netlify 全栈构建和 Function 打包。

    npx netlify build

Run the smoke test against a running local backend.

对正在运行的本地后端执行冒烟测试。

    python scripts\smoke_test.py http://127.0.0.1:8000

The GitHub Actions workflow runs the frontend build, Function syntax check, and backend tests on every push and pull request.

GitHub Actions 会在每次 push 和 pull request 时执行前端构建、Function 语法检查和后端测试。

## Netlify Deployment / Netlify 部署

The repository is already linked to the Netlify project enterpriseflow-copilot-demo.

当前仓库已经关联 Netlify 项目 enterpriseflow-copilot-demo。

Run the following commands from the repository root to deploy a new production version.

在仓库根目录执行以下命令即可发布新的生产版本。

    npm install
    npx netlify status
    npx netlify deploy --prod

The build command installs frontend dependencies, builds frontend/dist, and bundles netlify/functions.

构建命令会安装前端依赖、生成 frontend/dist，并打包 netlify/functions。

The public Function persists lightweight site data with Netlify Blobs, while large-scale deployments should use a managed database and dedicated backend service.

线上 Function 使用 Netlify Blobs 保存轻量站点数据，更大规模的部署应使用托管数据库和独立后端服务。

## GitHub Publishing / GitHub 发布

The canonical repository is [https://github.com/asdaxzcwqsa/EnterpriseFlow](https://github.com/asdaxzcwqsa/EnterpriseFlow).

正式代码仓库是 [https://github.com/asdaxzcwqsa/EnterpriseFlow](https://github.com/asdaxzcwqsa/EnterpriseFlow)。

Use the following commands to publish a reviewed local state.

使用以下命令发布经过检查的本地版本。

    git status
    git add -- README.md .env.example .gitignore .github backend frontend netlify netlify.toml package.json package-lock.json docs demo_docs scripts INTERVIEW.md
    git commit -m "release: publish full-stack EnterpriseFlow"
    git push origin main

Never commit .env, API keys, database files, node_modules, or generated build output.

不要提交 .env、API 密钥、数据库文件、node_modules 或构建产物。

## Security and Data Notes / 安全与数据说明

The public site is intentionally open for demonstration and does not provide user authentication yet.

线上站点目前为了演示而公开访问，暂时没有用户身份认证。

All users of the public site share the site-level demo data store.

所有线上用户共用站点级别的演示数据存储。

Do not upload confidential enterprise documents until authentication, authorization, audit policy, and a managed database have been added.

在补充认证、授权、审计策略和托管数据库之前，不要上传涉密企业文档。

The retrieval and agent layers are lightweight demo implementations and should be reviewed before handling high-volume or high-stakes business decisions.

检索和 Agent 层目前是轻量演示实现，在处理大规模或高风险业务决策前需要进一步评审。

## License / 许可证

This repository is currently intended for personal project and demonstration use.

当前仓库用于个人项目和演示用途。

Add a formal open-source license before distributing it as a reusable product.

如果要作为可复用产品分发，请补充正式的开源许可证。
