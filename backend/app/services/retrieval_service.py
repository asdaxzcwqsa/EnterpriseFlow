import math
import logging
import re
from collections import Counter

from sqlmodel import Session, select

from app.models import Document, DocumentChunk

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity

    SKLEARN_AVAILABLE = True
except Exception:
    SKLEARN_AVAILABLE = False

logger = logging.getLogger(__name__)


class BaseVectorStore:
    """Placeholder interface for future ChromaDB or FAISS integration."""

    def search(self, query: str, top_k: int = 5) -> list[dict]:
        raise NotImplementedError


class RetrievalService:
    """Retrieves relevant document chunks from the local database."""

    def retrieve(self, session: Session, query: str, top_k: int = 5) -> list[dict]:
        clean_query = query.strip()
        if not clean_query:
            return []

        chunk_rows = session.exec(
            select(DocumentChunk, Document)
            .join(Document, DocumentChunk.document_id == Document.id)
            .where(Document.status.in_(["parsed", "indexed"]))
            .order_by(Document.created_at.desc(), DocumentChunk.chunk_index)
        ).all()
        if not chunk_rows:
            logger.info("Knowledge base is empty for query: %s", clean_query)
            return []

        if SKLEARN_AVAILABLE:
            tfidf_results = self._retrieve_with_tfidf(chunk_rows, clean_query, top_k)
            if tfidf_results:
                logger.info("TF-IDF retrieval returned %s chunks", len(tfidf_results))
                return tfidf_results

        fallback_results = self._retrieve_with_keyword_fallback(chunk_rows, clean_query, top_k)
        logger.info("Keyword retrieval returned %s chunks", len(fallback_results))
        return fallback_results

    def _retrieve_with_tfidf(
        self,
        chunk_rows: list[tuple[DocumentChunk, Document]],
        query: str,
        top_k: int,
    ) -> list[dict]:
        contents = [chunk.content for chunk, _ in chunk_rows]
        vectorizer = TfidfVectorizer(analyzer=self._tokenize_text)
        matrix = vectorizer.fit_transform(contents)
        query_vector = vectorizer.transform([query])
        similarities = cosine_similarity(query_vector, matrix).flatten()

        results: list[dict] = []
        for index, similarity in enumerate(similarities):
            keyword_score = self._keyword_overlap_score(query, contents[index])
            final_score = float(similarity) * 0.8 + keyword_score * 0.2
            if final_score <= 0:
                continue

            chunk, document = chunk_rows[index]
            results.append(
                {
                    "chunk_id": chunk.id,
                    "document_id": document.id,
                    "filename": document.filename,
                    "content": chunk.content,
                    "score": round(final_score, 6),
                }
            )

        results.sort(key=lambda item: item["score"], reverse=True)
        return results[: max(0, top_k)]

    def _retrieve_with_keyword_fallback(
        self,
        chunk_rows: list[tuple[DocumentChunk, Document]],
        query: str,
        top_k: int,
    ) -> list[dict]:
        results: list[dict] = []
        for chunk, document in chunk_rows:
            score = self._keyword_overlap_score(query, chunk.content)
            if score <= 0:
                continue
            results.append(
                {
                    "chunk_id": chunk.id,
                    "document_id": document.id,
                    "filename": document.filename,
                    "content": chunk.content,
                    "score": round(score, 6),
                }
            )

        results.sort(key=lambda item: item["score"], reverse=True)
        return results[: max(0, top_k)]

    def _keyword_overlap_score(self, query: str, content: str) -> float:
        query_tokens = self._tokenize_text(query)
        content_tokens = self._tokenize_text(content)
        if not query_tokens or not content_tokens:
            return 0.0

        query_counter = Counter(query_tokens)
        content_counter = Counter(content_tokens)
        overlap = sum(
            min(query_count, content_counter[token])
            for token, query_count in query_counter.items()
        )
        if overlap == 0:
            return 0.0

        normalization = math.sqrt(len(query_tokens) * len(content_tokens))
        return overlap / normalization

    def _tokenize_text(self, text: str) -> list[str]:
        normalized = text.lower().strip()
        if not normalized:
            return []

        ascii_tokens = re.findall(r"[a-z0-9_]+", normalized)
        cjk_chars = [char for char in normalized if "\u4e00" <= char <= "\u9fff"]
        cjk_bigrams = [
            "".join(cjk_chars[index : index + 2])
            for index in range(len(cjk_chars) - 1)
        ]
        tokens = ascii_tokens + cjk_chars + cjk_bigrams
        return [token for token in tokens if token.strip()]
