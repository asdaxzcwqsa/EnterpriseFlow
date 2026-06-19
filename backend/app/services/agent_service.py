import json
import logging
import re
import time
from typing import Any, Callable

from fastapi import HTTPException, status
from sqlmodel import Session

from app.models import AgentLog, Conversation, Message
from app.schemas import FlowTaskRead, TaskStepRead
from app.services.rag_service import RAGService
from app.tools.document_search_tool import DocumentSearchTool
from app.tools.task_create_tool import TaskCreateTool
from app.tools.task_status_tool import TaskStatusTool

logger = logging.getLogger(__name__)


class AgentService:
    """
    Rule-based Agent for three stable intents.

    Current rules are intentionally simple and explicit so they are easy to
    explain in interviews and easy for new teammates to maintain.
    """

    CREATE_KEYWORDS = ["创建", "生成", "发起", "办理任务", "创建任务", "帮我创建", "帮我生成"]
    STATUS_KEYWORDS = ["状态", "进度", "到哪一步", "流程进度", "查询任务", "当前流程", "现在到哪一步"]
    DOMAIN_KEYWORDS = ["报销", "请假", "采购", "入职", "流程", "任务"]

    def __init__(self) -> None:
        self.rag_service = RAGService()
        self.document_search_tool = DocumentSearchTool()
        self.task_create_tool = TaskCreateTool()
        self.task_status_tool = TaskStatusTool()

    def handle_message(
        self, session: Session, message: str, conversation_id: int | None = None
    ) -> dict[str, Any]:
        clean_message = message.strip()
        if not clean_message:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="message 不能为空。",
            )

        conversation = self._get_or_create_conversation(session, clean_message, conversation_id)
        intent = self._detect_intent(clean_message)
        logger.info("Agent detected intent=%s", intent)
        self._log(
            session=session,
            conversation_id=conversation.id,
            step_name="intent_detection",
            tool_name="rule_intent_classifier",
            input_payload={"message": clean_message},
            output_payload={"intent": intent},
            status_value="success",
        )

        if intent == "policy_qa":
            return self._handle_policy_qa(session, conversation.id, clean_message, intent)
        if intent == "create_flow_task":
            return self._handle_create_task(session, conversation.id, clean_message, intent)
        if intent == "query_task_status":
            return self._handle_query_task_status(session, conversation.id, clean_message, intent)

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="无法识别的意图。",
        )

    def _handle_policy_qa(
        self, session: Session, conversation_id: int, message: str, intent: str
    ) -> dict[str, Any]:
        search_result, search_latency = self._run_tool(
            session=session,
            conversation_id=conversation_id,
            step_name="tool_call",
            tool_name="document_search_tool",
            input_payload={"query": message, "top_k": 5},
            runner=lambda: self.document_search_tool.run(session=session, query=message, top_k=5),
        )
        retrieved_chunks = search_result["results"]

        rag_result, rag_latency = self._run_tool(
            session=session,
            conversation_id=conversation_id,
            step_name="tool_call",
            tool_name="rag_service",
            input_payload={"query": message, "retrieved_chunk_count": len(retrieved_chunks)},
            runner=lambda: self.rag_service.answer_question(
                session=session,
                user_query=message,
                conversation_id=conversation_id,
                retrieved_chunks=retrieved_chunks,
            ),
        )

        self._log(
            session=session,
            conversation_id=conversation_id,
            step_name="final_answer",
            tool_name=None,
            input_payload={"intent": intent},
            output_payload={
                "answer_preview": rag_result["answer"][:150],
                "tool_latencies": {
                    "document_search_tool": search_latency,
                    "rag_service": rag_latency,
                },
            },
            status_value="success",
        )
        return {
            "conversation_id": conversation_id,
            "intent": intent,
            "answer": rag_result["answer"],
            "tool_calls": [
                {
                    "tool_name": "document_search_tool",
                    "input": {"query": message, "top_k": 5},
                    "output": {"result_count": len(retrieved_chunks)},
                },
                {
                    "tool_name": "rag_service",
                    "input": {"query": message, "retrieved_chunk_count": len(retrieved_chunks)},
                    "output": {
                        "answer_generated": bool(rag_result["answer"]),
                        "source_count": len(rag_result["sources"]),
                    },
                },
            ],
            "sources": rag_result["sources"],
            "task": None,
        }

    def _handle_create_task(
        self, session: Session, conversation_id: int, message: str, intent: str
    ) -> dict[str, Any]:
        self._save_message(session, conversation_id, "user", message)
        flow_type = self._resolve_flow_type(message)
        task_title = self._derive_task_title(flow_type)

        template_result, template_latency = self._run_tool(
            session=session,
            conversation_id=conversation_id,
            step_name="tool_call",
            tool_name="flow_template_tool",
            input_payload={"message": message},
            runner=lambda: {"flow_type": flow_type},
        )
        create_result, create_latency = self._run_tool(
            session=session,
            conversation_id=conversation_id,
            step_name="tool_call",
            tool_name="task_create_tool",
            input_payload={"flow_type": flow_type, "title": task_title},
            runner=lambda: self.task_create_tool.run(
                session=session, flow_type=flow_type, title=task_title
            ),
        )

        task = create_result["task"]
        steps = create_result["steps"]
        answer = (
            f"已为你创建{task.title}，当前正在执行第 1 步：{steps[0].title}。"
            f"后续你可以继续查询任务 {task.id} 的状态。"
        )
        self._save_message(session, conversation_id, "assistant", answer)
        self._log(
            session=session,
            conversation_id=conversation_id,
            task_id=task.id,
            step_name="final_answer",
            tool_name=None,
            input_payload={"intent": intent},
            output_payload={
                "answer_preview": answer[:150],
                "tool_latencies": {
                    "flow_template_tool": template_latency,
                    "task_create_tool": create_latency,
                },
            },
            status_value="success",
        )
        return {
            "conversation_id": conversation_id,
            "intent": intent,
            "answer": answer,
            "tool_calls": [
                {
                    "tool_name": "flow_template_tool",
                    "input": {"message": message},
                    "output": template_result,
                },
                {
                    "tool_name": "task_create_tool",
                    "input": {"flow_type": flow_type, "title": task_title},
                    "output": {"task_id": task.id, "step_count": len(steps)},
                },
            ],
            "sources": [],
            "task": {
                "task": FlowTaskRead.model_validate(task),
                "steps": [TaskStepRead.model_validate(step) for step in steps],
            },
        }

    def _handle_query_task_status(
        self, session: Session, conversation_id: int, message: str, intent: str
    ) -> dict[str, Any]:
        self._save_message(session, conversation_id, "user", message)
        task_id = self._extract_task_id(message)
        flow_type = self._resolve_flow_type(message, allow_general=True)

        status_result, status_latency = self._run_tool(
            session=session,
            conversation_id=conversation_id,
            step_name="tool_call",
            tool_name="task_status_tool",
            input_payload={"task_id": task_id, "flow_type": flow_type},
            runner=lambda: self.task_status_tool.run(
                session=session,
                task_id=task_id,
                flow_type=flow_type,
            ),
        )

        if not status_result:
            answer = "当前没有找到可查询的任务。你可以先创建一个流程任务再来查询进度。"
            self._save_message(session, conversation_id, "assistant", answer)
            self._log(
                session=session,
                conversation_id=conversation_id,
                step_name="final_answer",
                tool_name=None,
                input_payload={"intent": intent},
                output_payload={"answer_preview": answer},
                status_value="success",
            )
            return {
                "conversation_id": conversation_id,
                "intent": intent,
                "answer": answer,
                "tool_calls": [
                    {
                        "tool_name": "task_status_tool",
                        "input": {"task_id": task_id, "flow_type": flow_type},
                        "output": {"found": False},
                    }
                ],
                "sources": [],
                "task": None,
            }

        current_step = status_result["current_step"]
        next_step = status_result["next_step"]
        answer = (
            f"任务 {status_result['task_id']} 当前状态为 {status_result['status']}。"
            f"当前步骤：{current_step.title if current_step else '已全部完成'}。"
            f"{'下一步建议：' + next_step.title if next_step else '该任务已经完成。'}"
        )
        self._save_message(session, conversation_id, "assistant", answer)
        self._log(
            session=session,
            conversation_id=conversation_id,
            task_id=status_result["task_id"],
            step_name="final_answer",
            tool_name=None,
            input_payload={"intent": intent},
            output_payload={
                "answer_preview": answer[:150],
                "tool_latencies": {"task_status_tool": status_latency},
            },
            status_value="success",
        )

        task, steps = self.task_create_tool.task_service.get_task(session, status_result["task_id"])
        return {
            "conversation_id": conversation_id,
            "intent": intent,
            "answer": answer,
            "tool_calls": [
                {
                    "tool_name": "task_status_tool",
                    "input": {"task_id": task_id, "flow_type": flow_type},
                    "output": {
                        "task_id": status_result["task_id"],
                        "status": status_result["status"],
                        "current_step_index": status_result["current_step_index"],
                    },
                }
            ],
            "sources": [],
            "task": {
                "task": FlowTaskRead.model_validate(task),
                "steps": [TaskStepRead.model_validate(step) for step in steps],
            },
        }

    def _run_tool(
        self,
        session: Session,
        conversation_id: int,
        step_name: str,
        tool_name: str,
        input_payload: dict[str, Any],
        runner: Callable[[], Any],
        task_id: int | None = None,
    ) -> tuple[Any, int]:
        start_time = time.perf_counter()
        try:
            result = runner()
            latency_ms = int((time.perf_counter() - start_time) * 1000)
            self._log(
                session=session,
                conversation_id=conversation_id,
                task_id=task_id,
                step_name=step_name,
                tool_name=tool_name,
                input_payload=input_payload,
                output_payload=self._summarize_output(result),
                status_value="success",
                latency_ms=latency_ms,
            )
            self._log(
                session=session,
                conversation_id=conversation_id,
                task_id=task_id,
                step_name="tool_result",
                tool_name=tool_name,
                input_payload=input_payload,
                output_payload=self._summarize_output(result),
                status_value="success",
                latency_ms=latency_ms,
            )
            return result, latency_ms
        except HTTPException as exc:
            latency_ms = int((time.perf_counter() - start_time) * 1000)
            self._log(
                session=session,
                conversation_id=conversation_id,
                task_id=task_id,
                step_name=step_name,
                tool_name=tool_name,
                input_payload=input_payload,
                output_payload={"error": exc.detail},
                status_value="failed",
                latency_ms=latency_ms,
            )
            raise
        except Exception as exc:
            latency_ms = int((time.perf_counter() - start_time) * 1000)
            self._log(
                session=session,
                conversation_id=conversation_id,
                task_id=task_id,
                step_name=step_name,
                tool_name=tool_name,
                input_payload=input_payload,
                output_payload={"error": str(exc)},
                status_value="failed",
                latency_ms=latency_ms,
            )
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"{tool_name} 执行失败。",
            ) from exc

    def _detect_intent(self, message: str) -> str:
        if any(keyword in message for keyword in self.CREATE_KEYWORDS) and any(
            keyword in message for keyword in self.DOMAIN_KEYWORDS
        ):
            return "create_flow_task"

        if any(keyword in message for keyword in self.STATUS_KEYWORDS) or re.search(
            r"任务\s*\d+", message
        ):
            return "query_task_status"

        return "policy_qa"

    def _resolve_flow_type(self, message: str, allow_general: bool = False) -> str | None:
        if "报销" in message or "出差" in message:
            return "reimbursement"
        if any(keyword in message for keyword in ["请假", "年假", "病假", "事假"]):
            return "leave"
        if "采购" in message or "办公用品" in message:
            return "purchase"
        if "入职" in message or "新员工" in message:
            return "onboarding"
        return None if allow_general else "reimbursement"

    def _derive_task_title(self, flow_type: str | None) -> str:
        defaults = {
            "reimbursement": "差旅报销办理任务",
            "leave": "请假审批任务",
            "purchase": "办公用品采购任务",
            "onboarding": "新员工入职任务",
        }
        return defaults.get(flow_type or "", "通用流程任务")

    def _extract_task_id(self, message: str) -> int | None:
        match = re.search(r"任务\s*(\d+)", message)
        if match:
            return int(match.group(1))
        match = re.search(r"\b(\d+)\b", message)
        if match:
            return int(match.group(1))
        return None

    def _get_or_create_conversation(
        self, session: Session, message: str, conversation_id: int | None
    ) -> Conversation:
        if conversation_id is not None:
            conversation = session.get(Conversation, conversation_id)
            if not conversation:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="conversation_id 不存在。",
                )
            return conversation

        conversation = Conversation(title=message[:30])
        session.add(conversation)
        session.commit()
        session.refresh(conversation)
        return conversation

    def _save_message(
        self, session: Session, conversation_id: int, role: str, content: str
    ) -> None:
        session.add(Message(conversation_id=conversation_id, role=role, content=content))
        session.commit()

    def _summarize_output(self, result: Any) -> dict[str, Any]:
        if isinstance(result, dict):
            summary: dict[str, Any] = {}
            for key, value in result.items():
                if key == "results" and isinstance(value, list):
                    summary["result_count"] = len(value)
                    summary["documents"] = [item.get("filename") for item in value[:3]]
                elif key == "sources" and isinstance(value, list):
                    summary["source_count"] = len(value)
                    summary["source_documents"] = [item.get("document") for item in value[:3]]
                elif key == "task" and hasattr(value, "id"):
                    summary["task_id"] = getattr(value, "id", None)
                elif key == "steps" and isinstance(value, list):
                    summary["step_count"] = len(value)
                elif key in {"answer", "message"} and isinstance(value, str):
                    summary[f"{key}_preview"] = value[:120]
                elif isinstance(value, (str, int, float, bool)) or value is None:
                    summary[key] = value
            return summary
        if hasattr(result, "id"):
            return {"id": getattr(result, "id", None)}
        return {"result_type": type(result).__name__}

    def _sanitize_payload(self, payload: dict[str, Any]) -> dict[str, Any]:
        sensitive_markers = ("api_key", "key", "token", "secret", "password")

        def sanitize(value: Any) -> Any:
            if isinstance(value, dict):
                sanitized: dict[str, Any] = {}
                for key, nested_value in value.items():
                    if any(marker in key.lower() for marker in sensitive_markers):
                        sanitized[key] = "***"
                    else:
                        sanitized[key] = sanitize(nested_value)
                return sanitized
            if isinstance(value, list):
                return [sanitize(item) for item in value]
            return value

        return sanitize(payload)

    def _log(
        self,
        session: Session,
        conversation_id: int,
        step_name: str,
        tool_name: str | None,
        input_payload: dict[str, Any],
        output_payload: dict[str, Any],
        task_id: int | None = None,
        status_value: str = "success",
        latency_ms: int | None = None,
    ) -> None:
        safe_input = self._sanitize_payload(input_payload)
        safe_output = self._sanitize_payload(output_payload)
        session.add(
            AgentLog(
                conversation_id=conversation_id,
                task_id=task_id,
                step_name=step_name,
                tool_name=tool_name,
                input_json=json.dumps(safe_input, ensure_ascii=False),
                output_json=json.dumps(safe_output, ensure_ascii=False),
                status=status_value,
                latency_ms=latency_ms,
            )
        )
        session.commit()
