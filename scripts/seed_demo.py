from __future__ import annotations

import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from sqlmodel import Session  # noqa: E402

from app.database import engine, init_db  # noqa: E402
from app.services.document_service import DocumentService  # noqa: E402


def main() -> int:
    demo_dir = ROOT_DIR / "demo_docs"
    if not demo_dir.exists():
        print(f"[seed_demo] demo_docs does not exist: {demo_dir}")
        return 1

    files = sorted(
        path
        for path in demo_dir.iterdir()
        if path.is_file() and path.suffix.lower() in {".md", ".txt", ".pdf"}
    )
    if not files:
        print("[seed_demo] No demo documents were found to import.")
        return 1

    init_db()
    document_service = DocumentService()
    print(f"[seed_demo] Importing {len(files)} demo documents...")

    with Session(engine) as session:
        for file_path in files:
            document, chunk_count = document_service.import_document_from_path(session, file_path)
            print(
                f"  - {document.filename} | status={document.status} | chunk_count={chunk_count} | document_id={document.id}"
            )

    print("[seed_demo] Demo document import completed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
