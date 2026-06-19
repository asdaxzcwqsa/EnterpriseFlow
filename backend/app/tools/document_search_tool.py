from sqlmodel import Session

from app.services.retrieval_service import RetrievalService


class DocumentSearchTool:
    """Searches policy document chunks for policy QA requests."""

    def __init__(self) -> None:
        self.retrieval_service = RetrievalService()

    def run(self, session: Session, query: str, top_k: int = 5) -> dict:
        results = self.retrieval_service.retrieve(session=session, query=query, top_k=top_k)
        return {
            "query": query,
            "top_k": top_k,
            "results": results,
        }
