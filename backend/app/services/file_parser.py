from pathlib import Path


def parse_markdown(file_path: Path) -> str:
    """Read markdown content as UTF-8 text."""
    return file_path.read_text(encoding="utf-8")


def parse_txt(file_path: Path) -> str:
    """Read plain text content with a simple UTF-8 fallback strategy."""
    try:
        return file_path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return file_path.read_text(encoding="utf-8-sig")


def parse_pdf_with_fallback(file_path: Path) -> tuple[str, str | None]:
    """
    Parse PDF content using whatever local libraries are available.

    Returns:
        A tuple of (text, warning_message). warning_message is set when
        no PDF parser is available or parsing produces no usable text.
    """
    try:
        from pypdf import PdfReader

        reader = PdfReader(str(file_path))
        text = "\n".join((page.extract_text() or "") for page in reader.pages).strip()
        if text:
            return text, None
    except Exception:
        pass

    try:
        import fitz  # PyMuPDF

        with fitz.open(file_path) as pdf_document:
            text = "\n".join(page.get_text() for page in pdf_document).strip()
        if text:
            return text, None
    except Exception:
        pass

    return (
        "",
        "Unable to extract readable text from this PDF in the current environment. Please use a .md or .txt file for the demo, or install a local PDF parser dependency.",
    )
