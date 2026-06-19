from fastapi import APIRouter, Depends, File, UploadFile
from sqlmodel import Session

from app.database import get_session
from app.schemas import (
    DocumentChunkListResponse,
    DocumentChunkRead,
    DocumentListResponse,
    DocumentRead,
    DocumentUploadResponse,
    RetrievalResultListResponse,
)
from app.services.document_service import DocumentService
from app.services.retrieval_service import RetrievalService

router = APIRouter()
document_service = DocumentService()
retrieval_service = RetrievalService()


@router.post("/upload", response_model=DocumentUploadResponse)
def upload_document(
    file: UploadFile = File(...),
    session: Session = Depends(get_session),
) -> DocumentUploadResponse:
    document, chunk_count = document_service.upload_document(session, file)
    return DocumentUploadResponse(
        document=DocumentRead.model_validate(document),
        chunk_count=chunk_count,
        message="文档上传、解析和切分成功。",
    )


@router.get("/search", response_model=RetrievalResultListResponse)
def search_documents(
    query: str,
    top_k: int = 5,
    session: Session = Depends(get_session),
) -> RetrievalResultListResponse:
    items = retrieval_service.retrieve(session=session, query=query, top_k=top_k)
    return RetrievalResultListResponse(items=items)


@router.get("", response_model=DocumentListResponse)
@router.get("/", response_model=DocumentListResponse)
def list_documents(session: Session = Depends(get_session)) -> DocumentListResponse:
    items = [
        DocumentRead.model_validate(document)
        for document in document_service.list_documents(session)
    ]
    return DocumentListResponse(items=items)


@router.get("/{document_id}/chunks", response_model=DocumentChunkListResponse)
def list_document_chunks(
    document_id: int,
    session: Session = Depends(get_session),
) -> DocumentChunkListResponse:
    items = [
        DocumentChunkRead.model_validate(chunk)
        for chunk in document_service.list_chunks(session, document_id)
    ]
    return DocumentChunkListResponse(items=items)
