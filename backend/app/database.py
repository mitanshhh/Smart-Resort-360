import os
from typing import Generator
from dotenv import load_dotenv
load_dotenv()
from sqlmodel import create_engine, Session

# Get DATABASE_URL from env or use a default localhost sqlite
DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    "sqlite:///./resort.db"
)

# Convert normal postgresql:// to postgresql+psycopg:// if needed
if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

# Create standard sync engine
connect_args = {"check_same_thread": False, "timeout": 30} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, echo=False, connect_args=connect_args)


def get_db() -> Generator[Session, None, None]:
    with Session(engine) as session:
        yield session

