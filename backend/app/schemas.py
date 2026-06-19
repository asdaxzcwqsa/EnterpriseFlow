from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    status: str
    app: str


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    filename: str
    file_type: str
    content_hash: str
    status: str
    created_at: datetime


class DocumentChunkRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    document_id: int
    chunk_index: int
    content: str
    metadata_json: str
    created_at: datetime


class DocumentListResponse(BaseModel):
    items: list[DocumentRead]


class DocumentChunkListResponse(BaseModel):
    items: list[DocumentChunkRead]


class DocumentUploadResponse(BaseModel):
    document: DocumentRead
    chunk_count: int
    message: str


class RetrievalResultRead(BaseModel):
    chunk_id: int
    document_id: int
    filename: str
    content: str
    score: float


class RetrievalResultListResponse(BaseModel):
    items: list[RetrievalResultRead]


class ChatRagRequest(BaseModel):
    conversation_id: int | None = None
    message: str


class ChatRagSource(BaseModel):
    document: str
    chunk_id: int
    content: str
    score: float


class ChatRagResponse(BaseModel):
    conversation_id: int
    answer: str
    sources: list[ChatRagSource]


class AgentChatRequest(BaseModel):
    conversation_id: int | None = None
    message: str


class AgentToolCallRead(BaseModel):
    tool_name: str
    input: dict
    output: dict


class AgentChatResponse(BaseModel):
    conversation_id: int
    intent: str
    answer: str
    tool_calls: list[AgentToolCallRead]
    sources: list[ChatRagSource] = []
    task: FlowTaskDetailResponse | None = None


class TaskStepRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    task_id: int
    step_index: int
    title: str
    description: str
    status: str


class FlowTaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    flow_type: str
    status: str
    current_step_index: int
    created_at: datetime
    updated_at: datetime


class FlowTaskDetailResponse(BaseModel):
    task: FlowTaskRead
    steps: list[TaskStepRead]


class FlowTaskListResponse(BaseModel):
    items: list[FlowTaskRead]


class CreateTaskRequest(BaseModel):
    flow_type: str
    title: str | None = None


class CompleteTaskStepResponse(BaseModel):
    task: FlowTaskRead
    steps: list[TaskStepRead]
    message: str


class TaskStatusResponse(BaseModel):
    task_id: int
    title: str
    flow_type: str
    status: str
    current_step_index: int
    current_step: TaskStepRead | None
    next_step: TaskStepRead | None


class AgentLogRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    conversation_id: int
    task_id: int | None = None
    step_name: str
    tool_name: str | None = None
    input_json: str
    output_json: str
    status: str
    latency_ms: int | None = None
    created_at: datetime


class AgentLogListResponse(BaseModel):
    items: list[AgentLogRead]
