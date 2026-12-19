import os
from pathlib import Path

from dotenv import load_dotenv


load_dotenv(Path(__file__).parent / ".env")

STORAGE_DIR = Path(
    os.getenv("STORAGE_DIR", str(Path(__file__).parent / "storage"))
).expanduser()
