# Backend Service / 后端服务

The backend is a FastAPI application for local development, API debugging, and business-service verification.

后端是一个 FastAPI 应用，用于本地开发、接口调试和业务服务验证。

The public Netlify deployment uses the lightweight equivalent in netlify/functions/api.mjs.

线上 Netlify 部署使用 netlify/functions/api.mjs 中的轻量等价实现。

## Responsibilities / 职责

- Expose document ingestion, retrieval, chat, task, and log APIs.

  提供文档导入、检索、问答、任务和日志接口。

- Coordinate the agent, RAG, document, and task services.

  协调 Agent、RAG、文档和任务服务。

- Persist local development data with SQLModel and SQLite.

  使用 SQLModel 和 SQLite 保存本地开发数据。

- Provide a deterministic mock LLM path for repeatable tests.

  提供可重复测试的确定性 mock LLM 链路。

## Directory Guide / 目录说明

    app/main.py                 FastAPI application entrypoint
    app/main.py                 FastAPI 应用入口
    app/routers/                HTTP route modules
    app/routers/                HTTP 路由模块
    app/services/               Business and retrieval services
    app/services/               业务与检索服务
    app/tools/                  Agent tool implementations
    app/tools/                  Agent 工具实现
    app/models.py               SQLModel persistence models
    app/models.py               SQLModel 持久化模型
    app/schemas.py              Request and response schemas
    app/schemas.py              请求与响应结构
    tests/test_app.py           End-to-end backend tests
    tests/test_app.py           后端闭环测试

## Run Locally / 本地运行

    cd backend
    python -m venv .venv
    .venv\Scripts\activate
    pip install -r requirements.txt
    uvicorn app.main:app --reload --port 8000

The local Swagger interface is available at http://127.0.0.1:8000/docs.

本地 Swagger 地址是 http://127.0.0.1:8000/docs。

## Test Locally / 本地测试

    cd backend
    python -m unittest discover tests -v

The tests cover health, document upload, search, RAG answers, task creation, sequential progression, and agent status queries.

测试覆盖健康检查、文档上传、检索、RAG 回答、任务创建、顺序推进和 Agent 状态查询。
