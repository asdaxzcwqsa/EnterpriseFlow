def chunk_text(
    content: str, chunk_size: int = 600, overlap: int = 100
) -> list[dict[str, int | str]]:
    """Splits text by character length while preserving chunk order."""
    text = content.strip()
    if not text:
        return []

    if chunk_size <= 0:
        raise ValueError("chunk_size must be greater than 0")
    if overlap < 0:
        raise ValueError("overlap must be 0 or greater")
    if overlap >= chunk_size:
        raise ValueError("overlap must be smaller than chunk_size")

    chunks: list[dict[str, int | str]] = []
    start = 0
    chunk_index = 0
    step = chunk_size - overlap

    while start < len(text):
        end = start + chunk_size
        chunk_content = text[start:end].strip()
        if chunk_content:
            chunks.append({"chunk_index": chunk_index, "content": chunk_content})
            chunk_index += 1
        start += step

    return chunks
