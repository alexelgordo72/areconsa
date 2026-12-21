from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    db_url: str = ""
    internal_token: str = ""
    llm_provider: str = "none"
    llm_model: str = ""
    llm_api_key: str = ""
    ollama_url: str = "http://127.0.0.1:11434"
    liters_per_gallon: float = 3.785411784

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
