from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from app.database import get_session
from app.models import AgentLog
from app.schemas import AgentLogListResponse, AgentLogRead

router = APIRouter()


@router.get("", response_model=AgentLogListResponse)
@router.get("/", response_model=AgentLogListResponse)
def list_logs(session: Session = Depends(get_session)) -> AgentLogListResponse:
    logs = session.exec(
        select(AgentLog).order_by(AgentLog.created_at.desc()).limit(50)
    ).all()
    return AgentLogListResponse(items=[AgentLogRead.model_validate(log) for log in logs])


@router.get("/conversations/{conversation_id}", response_model=AgentLogListResponse)
def list_conversation_logs(
    conversation_id: int,
    session: Session = Depends(get_session),
) -> AgentLogListResponse:
    logs = session.exec(
        select(AgentLog)
        .where(AgentLog.conversation_id == conversation_id)
        .order_by(AgentLog.created_at.asc())
    ).all()
    return AgentLogListResponse(
        items=[AgentLogRead.model_validate(log) for log in logs]
    )
