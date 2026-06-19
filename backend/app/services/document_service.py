from hashlib import sha256
import json
import logging
from pathlib import Path

from fastapi import HTTPException, UploadFile, status
from sqlmodel import Session, select

from app.config import get_settings
from app.models import Document, DocumentChunk
from app.services.chunk_service import chunk_text
from app.services.file_parser import (
    parse_markdown,
    parse_pdf_with_fallback,
    parse_txt,
)

logger = logging.getLogger(__name__)


class DocumentService:
    """Handles document upload, parsing, chunking, and persistence."""

    allowed_extensions = {".md", ".txt", ".pdf"}

    def __init__(self) -> None:
        self.settings = get_settings()
        self.upload_dir = Path(self.settings.upload_dir)

    def upload_document(
        self, session: Session, upload_file: UploadFile
    ) -> tuple[Document, int]:
        filename = upload_file.filename or "uploaded_file"
        file_bytes = upload_file.file.read()
        return self.import_document_bytes(session, filename, file_bytes)

    def import_document_from_path(
        self, session: Session, file_path: Path
    ) -> tuple[Document, int]:
        resolved_path = Path(file_path)
        if not resolved_path.exists():
            raise FileNotFoundError(f"文档不存在: {resolved_path}")
        return self.import_document_bytes(
            session=session,
            filename=resolved_path.name,
            file_bytes=resolved_path.read_bytes(),
        )

    def import_document_bytes(
        self, session: Session, filename: str, file_bytes: bytes
    ) -> tuple[Document, int]:
        suffix = Path(filename).suffix.lower()
        if suffix not in self.allowed_extensions:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="仅支持 .md、.txt、.pdf 文件上传。",
            )
        if not file_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="上传文件为空，请检查文件内容。",
            )

        content_hash = sha256(file_bytes).hexdigest()
        existing_document = session.exec(
            select(Document).where(Document.content_hash == content_hash)
        ).first()
        if existing_document:
            logger.info("Document already exists, reuse indexed record: %s", filename)
            return existing_document, self._count_document_chunks(session, existing_document.id)

        saved_path = self._save_uploaded_file(filename, content_hash, file_bytes)
        parsed_content = self._parse_file(saved_path, suffix)
        chunks = chunk_text(parsed_content)
        if not chunks:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="文档解析成功，但没有得到可用文本内容。",
            )

        document = Document(
            filename=filename,
            file_type=suffix.lstrip("."),
            content_hash=content_hash,
            status="uploaded",
        )
        session.add(document)
        session.commit()
        session.refresh(document)

        for chunk in chunks:
            session.add(
                DocumentChunk(
                    document_id=document.id,
                    chunk_index=int(chunk["chunk_index"]),
                    content=str(chunk["content"]),
                    metadata_json=json.dumps(
                        {
                            "source_filename": filename,
                            "file_type": suffix.lstrip("."),
                            "chunk_index": int(chunk["chunk_index"]),
                        },
                        ensure_ascii=False,
                    ),
                )
            )

        document.status = "parsed"
        session.add(document)
        session.commit()
        session.refresh(document)
        logger.info("Imported document %s with %s chunks", document.filename, len(chunks))
        return document, len(chunks)

    def list_documents(self, session: Session) -> list[Document]:
        return session.exec(select(Document).order_by(Document.created_at.desc())).all()

    def list_chunks(self, session: Session, document_id: int) -> list[DocumentChunk]:
        document = session.get(Document, document_id)
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="文档不存在。",
            )
        return session.exec(
            select(DocumentChunk)
            .where(DocumentChunk.document_id == document_id)
            .order_by(DocumentChunk.chunk_index)
        ).all()

    def _save_uploaded_file(
        self, filename: str, content_hash: str, file_bytes: bytes
    ) -> Path:
        self.upload_dir.mkdir(parents=True, exist_ok=True)
        safe_name = f"{content_hash[:12]}_{Path(filename).name}"
        saved_path = self.upload_dir / safe_name
        saved_path.write_bytes(file_bytes)
        return saved_path

    def _parse_file(self, file_path: Path, suffix: str) -> str:
        if suffix == ".md":
            return parse_markdown(file_path)
        if suffix == ".txt":
            return parse_txt(file_path)
        if suffix == ".pdf":
            text, warning_message = parse_pdf_with_fallback(file_path)
            if warning_message:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=warning_message,
                )
            return text
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="暂不支持该文件类型。",
        )

    def _count_document_chunks(self, session: Session, document_id: int) -> int:
        return len(
            session.exec(
                select(DocumentChunk).where(DocumentChunk.document_id == document_id)
            ).all()
        )
