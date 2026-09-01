import os
from dotenv import load_dotenv
load_dotenv('.env')

from sqlmodel import Session, select, text
from app.database import engine
from app.models import User

with Session(engine) as session:
    print('--- Database Tables ---')
    result = session.exec(text("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"))
    tables = result.fetchall()
    for t in tables:
        count = session.exec(text(f'SELECT count(*) FROM "{t[0]}"')).first()
        print(f"Table: {t[0]}, Rows: {count[0] if count else 0}")
        
    print('\n--- Users in DB ---')
    users = session.exec(select(User)).all()
    for u in users:
        print(f"Email: {u.email}, Role: {u.role}, PasswordHash: {u.passwordHash[:10]}...")
