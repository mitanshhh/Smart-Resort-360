import os
from dotenv import load_dotenv
load_dotenv('.env')

from sqlmodel import Session, select
from app.database import engine
from app.models import User
from app.core.security import get_password_hash

with Session(engine) as session:
    users = session.exec(select(User)).all()
    new_hash = get_password_hash("demo123")
    for u in users:
        u.passwordHash = new_hash
        session.add(u)
    session.commit()
    print("Updated all user passwords to 'demo123'")
