# database.py
# Sets up the SQLAlchemy database engine and session factory.
# Every router/service imports `get_db` to obtain a DB session per request.

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings

DATABASE_URL = settings.database_url

# The engine is the connection to the database
engine = create_engine(DATABASE_URL)

# SessionLocal is a factory — calling it creates a new DB session
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for all ORM models
Base = declarative_base()


# Dependency: used in FastAPI routes via `Depends(get_db)`
# Automatically closes the session after the request completes
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
