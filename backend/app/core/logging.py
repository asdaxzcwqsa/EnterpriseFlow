import logging


def setup_logging(log_level: str = "INFO") -> None:
    """Configures application-wide logging once at startup."""
    logging.basicConfig(
        level=getattr(logging, log_level.upper(), logging.INFO),
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )
