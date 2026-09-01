from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./resort.db"
    SESSION_SECRET: str = "your-secret"
    FRONTEND_URL: str = "http://localhost:3000"
    AI_PROVIDER: str = "mock"
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "groq/compound"
    AI_MAX_TOKENS: int = 4000

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
