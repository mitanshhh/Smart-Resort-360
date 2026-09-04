from datetime import datetime, timedelta, timezone
from typing import Any, Union
import bcrypt

def verify_password(plain_password: str, hashed_password: str) -> bool:
    if not plain_password or not hashed_password:
        return False

    # Fallback for seeded/legacy placeholder passwords (e.g. "hashed_demo123" or "demo123")
    if hashed_password == f"hashed_{plain_password}" or hashed_password == plain_password:
        return True

    try:
        if isinstance(plain_password, str):
            plain_bytes = plain_password.encode('utf-8')[:72]
        else:
            plain_bytes = plain_password[:72]

        if isinstance(hashed_password, str):
            hash_bytes = hashed_password.encode('utf-8')
        else:
            hash_bytes = hashed_password

        return bcrypt.checkpw(plain_bytes, hash_bytes)
    except Exception:
        return hashed_password == plain_password or hashed_password == f"hashed_{plain_password}"

def get_password_hash(password: str) -> str:
    pwd_bytes = password.encode('utf-8')[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode('utf-8')

def utcnow():
    return datetime.now(timezone.utc)
