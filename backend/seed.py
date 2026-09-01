from sqlmodel import SQLModel, Session, select
from app.models import User, RoleName
from app.database import engine
from app.core.security import get_password_hash

def init_db():
    print("Creating tables...")
    SQLModel.metadata.create_all(engine)
    print("Tables created.")
    
    with Session(engine) as session:
        admin_email = "admin@resort.demo"
        statement = select(User).where(User.email == admin_email)
        results = session.exec(statement)
        admin_user = results.first()
        
        if not admin_user:
            print("Seeding admin user...")
            hashed_password = get_password_hash("demo123")
            admin_user = User(
                email=admin_email,
                passwordHash=hashed_password,
                role=RoleName.ADMIN
            )
            session.add(admin_user)
            
            # Seed other users
            frontdesk = User(
                email="frontdesk@resort.demo",
                passwordHash=hashed_password,
                role=RoleName.FRONT_DESK
            )
            session.add(frontdesk)
            
            session.commit()
            print("Users seeded successfully.")
        else:
            print("Admin user already exists.")

if __name__ == "__main__":
    init_db()
