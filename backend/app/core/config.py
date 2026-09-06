from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./resort.db"
    SESSION_SECRET: str = "your-secret"
    FRONTEND_URL: str = "http://localhost:3000"
    AI_PROVIDER: str = "groq"
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    AI_MAX_TOKENS: int = 4000

    # SMTP Configuration
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    EMAIL_FROM: str = "Smart Resort 360 <noreply@resort.com>"
    TEST_EMAIL_RECIPIENT: str = "darkgaming48w@gmail.com"

    class Config:
        env_file = [".env", "../.env"]
        extra = "ignore"

settings = Settings()
