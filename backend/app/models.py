from datetime import datetime, timezone
from typing import Optional

from sqlmodel import Field, SQLModel


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Document(SQLModel, table=True):
    """Stores uploaded enterprise policy documents."""

    id: Optional[int] = Field(default=None, primary_key=True)
    filename: str
    file_type: str
    content_hash: str = Field(index=True)
    status: str = "uploaded"
    created_at: datetime = Field(default_factory=utc_now)


class DocumentChunk(SQLModel, table=True):
    """Stores chunked document content for later retrieval and indexing."""

    id: Optional[int] = Field(default=None, primary_key=True)
    document_id: int = Field(foreign_key="document.id", index=True)
    chunk_index: int
    content: str
    metadata_json: str = "{}"
    created_at: datetime = Field(default_factory=utc_now)


class Conversation(SQLModel, table=True):
    """Represents a chat session between the user and the copilot."""

    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    created_at: datetime = Field(default_factory=utc_now)


class Message(SQLModel, table=True):
    """Stores user and assistant messages under one conversation."""

    id: Optional[int] = Field(default=None, primary_key=True)
    conversation_id: int = Field(foreign_key="conversation.id", index=True)
    role: str
    content: str
    created_at: datetime = Field(default_factory=utc_now)


class FlowTask(SQLModel, table=True):
    """Represents a business workflow task created by the agent."""

    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    flow_type: str
    status: str = "pending"
    current_step_index: int = 0
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)


class TaskStep(SQLModel, table=True):
    """Represents one executable step within a workflow task."""

    id: Optional[int] = Field(default=None, primary_key=True)
    task_id: int = Field(foreign_key="flowtask.id", index=True)
    step_index: int
    title: str
    description: str
    status: str = "pending"


class AgentLog(SQLModel, table=True):
    """Stores agent reasoning checkpoints and tool execution logs."""

    id: Optional[int] = Field(default=None, primary_key=True)
    conversation_id: int = Field(foreign_key="conversation.id", index=True)
    task_id: Optional[int] = Field(default=None, foreign_key="flowtask.id", index=True)
    step_name: str
    tool_name: Optional[str] = None
    input_json: str = "{}"
    output_json: str = "{}"
    status: str
    latency_ms: Optional[int] = None
    created_at: datetime = Field(default_factory=utc_now)
