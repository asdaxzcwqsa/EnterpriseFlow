import logging
from typing import Any

from app.config import get_settings

try:
    from openai import OpenAI
except Exception:  # pragma: no cover - optional import fallback
    OpenAI = None

logger = logging.getLogger(__name__)


class LLMService:
    """Wraps OpenAI-compatible calls and provides a stable mock fallback."""

    def __init__(self) -> None:
        self.settings = get_settings()

    def generate_answer(
        self,
        user_query: str,
        prompt: str,
        retrieved_chunks: list[dict[str, Any]],
    ) -> str:
        if (
            self.settings.llm_provider == "openai_compatible"
            and not self.settings.llm_api_key
        ):
            logger.warning("LLM_API_KEY missing, falling back to mock LLM")
            if not self.settings.allow_mock_llm_fallback:
                return "知识库中没有找到明确依据。当前 LLM API Key 缺失，请检查配置。"

        if self.settings.llm_api_key and self.settings.llm_base_url and OpenAI is not None:
            try:
                return self._generate_with_openai_compatible(prompt)
            except Exception as exc:
                logger.warning("OpenAI-compatible call failed, fallback to mock: %s", exc)
                return self._generate_with_mock(user_query, retrieved_chunks)

        logger.info("Using mock LLM response")
        return self._generate_with_mock(user_query, retrieved_chunks)

    def _generate_with_openai_compatible(self, prompt: str) -> str:
        client = OpenAI(
            api_key=self.settings.llm_api_key,
            base_url=self.settings.llm_base_url,
        )
        response = client.chat.completions.create(
            model=self.settings.llm_model,
            messages=[
                {
                    "role": "system",
                    "content": "你是企业制度问答助手，只能基于提供的知识库上下文回答问题。",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.2,
        )
        return (response.choices[0].message.content or "").strip()

    def _generate_with_mock(
        self, user_query: str, retrieved_chunks: list[dict[str, Any]]
    ) -> str:
        if not retrieved_chunks:
            return (
                "结论：知识库中没有找到明确依据。\n"
                "说明：当前没有检索到可支撑回答的制度片段。\n"
                "建议：请换一种问法，或先上传相关制度文档。"
            )

        top_chunk = retrieved_chunks[0]
        bullet_points = self._extract_relevant_lines(user_query, retrieved_chunks)
        bullet_text = "\n".join(f"- {item}" for item in bullet_points[:4]) or "- 请参考下方引用原文。"
        return (
            "结论：根据当前知识库，已找到与问题直接相关的制度依据。\n"
            f"要点：\n{bullet_text}\n"
            f"引用：主要依据《{top_chunk['filename']}》相关条款。"
        )

    def _extract_relevant_lines(
        self, user_query: str, retrieved_chunks: list[dict[str, Any]]
    ) -> list[str]:
        normalized_query = user_query.replace("？", " ").replace("?", " ")
        keywords = [token for token in normalized_query.split() if token]
        lines: list[str] = []
        for chunk in retrieved_chunks[:3]:
            for raw_line in chunk["content"].splitlines():
                line = raw_line.strip(" -\t")
                if not line:
                    continue
                if any(keyword in line for keyword in keywords) or "材料" in line or "审批" in line:
                    lines.append(line)
        deduplicated: list[str] = []
        seen: set[str] = set()
        for line in lines:
            if line not in seen:
                seen.add(line)
                deduplicated.append(line)
        return deduplicated
