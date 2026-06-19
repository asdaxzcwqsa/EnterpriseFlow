import json
import logging
import time
from typing import Any

from fastapi import HTTPException, status
from sqlmodel import Session

from app.models import AgentLog, Conversation, Message
from app.services.llm_service import LLMService
from app.services.retrieval_service import RetrievalService

logger = logging.getLogger(__name__)


class RAGService:
    """Combines retrieval results with LLM generation and persistence."""

    def __init__(self) -> None:
        self.retrieval_service = RetrievalService()
        self.llm_service = LLMService()

    def answer_question(
        self,
        session: Session,
        user_query: str,
        conversation_id: int | None = None,
        top_k: int = 5,
        retrieved_chunks: list[dict[str, Any]] | None = None,
    ) -> dict[str, Any]:
        clean_query = user_query.strip()
        if not clean_query:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="message 不能为空。",
            )

        conversation = self._get_or_create_conversation(session, clean_query, conversation_id)
        self._save_message(session, conversation.id, "user", clean_query)

        start_time = time.perf_counter()
        if retrieved_chunks is None:
            retrieved_chunks = self.retrieval_service.retrieve(
                session=session, query=clean_query, top_k=top_k
            )
        prompt = self._build_prompt(clean_query, retrieved_chunks)
        answer = self.llm_service.generate_answer(
            user_query=clean_query,
            prompt=prompt,
            retrieved_chunks=retrieved_chunks,
        )
        latency_ms = int((time.perf_counter() - start_time) * 1000)
        logger.info("RAG answered query with %s sources in %sms", len(retrieved_chunks), latency_ms)

        self._save_message(session, conversation.id, "assistant", answer)
        self._save_rag_log(
            session=session,
            conversation_id=conversation.id,
            query=clean_query,
            retrieved_chunks=retrieved_chunks,
            answer=answer,
            latency_ms=latency_ms,
        )

        sources = [
            {
                "document": item["filename"],
                "chunk_id": item["chunk_id"],
                "content": item["content"],
                "score": item["score"],
            }
            for item in retrieved_chunks
        ]
        return {
            "conversation_id": conversation.id,
            "answer": answer,
            "sources": sources,
        }

    def _build_prompt(self, user_query: str, retrieved_chunks: list[dict[str, Any]]) -> str:
        if not retrieved_chunks:
            context_text = "未检索到相关知识库片段。"
        else:
            context_blocks = []
            for item in retrieved_chunks:
                context_blocks.append(
                    f"[来源文档: {item['filename']} | chunk_id: {item['chunk_id']} | score: {item['score']}]\n"
                    f"{item['content']}"
                )
            context_text = "\n\n".join(context_blocks)

        return (
            "请严格按照以下要求回答：\n"
            "1. 只能基于给定上下文回答，不要使用外部知识。\n"
            "2. 如果上下文中没有明确依据，请直接回答“知识库中没有找到明确依据”。\n"
            "3. 回答要结构化，尽量使用“结论 / 依据 / 建议”格式。\n"
            "4. 回答末尾必须指出引用来源。\n\n"
            f"用户问题：{user_query}\n\n"
            f"知识库上下文：\n{context_text}"
        )

    def _get_or_create_conversation(
        self, session: Session, user_query: str, conversation_id: int | None
    ) -> Conversation:
        if conversation_id is not None:
            conversation = session.get(Conversation, conversation_id)
            if not conversation:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="conversation_id 不存在。",
                )
            return conversation

        conversation = Conversation(title=user_query[:30])
        session.add(conversation)
        session.commit()
        session.refresh(conversation)
        return conversation

    def _save_message(
        self, session: Session, conversation_id: int, role: str, content: str
    ) -> None:
        session.add(Message(conversation_id=conversation_id, role=role, content=content))
        session.commit()

    def _save_rag_log(
        self,
        session: Session,
        conversation_id: int,
        query: str,
        retrieved_chunks: list[dict[str, Any]],
        answer: str,
        latency_ms: int,
    ) -> None:
        session.add(
            AgentLog(
                conversation_id=conversation_id,
                task_id=None,
                step_name="rag_retrieval_and_answer",
                tool_name="retrieval_service.retrieve",
                input_json=json.dumps({"query": query}, ensure_ascii=False),
                output_json=json.dumps(
                    {
                        "matched_documents": [item["filename"] for item in retrieved_chunks],
                        "matched_chunk_ids": [item["chunk_id"] for item in retrieved_chunks],
                        "answer_preview": answer[:120],
                    },
                    ensure_ascii=False,
                ),
                status="success",
                latency_ms=latency_ms,
            )
        )
        session.commit()
