from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.database import get_session
from app.schemas import AgentChatRequest, AgentChatResponse, ChatRagRequest, ChatRagResponse
from app.services.agent_service import AgentService
from app.services.rag_service import RAGService

router = APIRouter()
rag_service = RAGService()
agent_service = AgentService()


@router.get("/")
def chat_placeholder() -> dict[str, str]:
    return {"message": "Chat router is ready."}


@router.post("/rag", response_model=ChatRagResponse)
def rag_chat(
    request: ChatRagRequest,
    session: Session = Depends(get_session),
) -> ChatRagResponse:
    result = rag_service.answer_question(
        session=session,
        user_query=request.message,
        conversation_id=request.conversation_id,
    )
    return ChatRagResponse(**result)


@router.post("/agent", response_model=AgentChatResponse)
def agent_chat(
    request: AgentChatRequest,
    session: Session = Depends(get_session),
) -> AgentChatResponse:
    result = agent_service.handle_message(
        session=session,
        message=request.message,
        conversation_id=request.conversation_id,
    )
    return AgentChatResponse(**result)
