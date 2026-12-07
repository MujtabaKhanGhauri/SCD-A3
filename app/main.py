import os
import time
from enum import Enum

from fastapi import FastAPI, HTTPException, Depends
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, String, Text, Integer, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker, Session

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://tickets_user:tickets_password@localhost:5432/tickets_db",
)

# Retry briefly while PostgreSQL starts.
engine = None
for attempt in range(15):
    try:
        engine = create_engine(DATABASE_URL, pool_pre_ping=True)
        with engine.connect() as connection:
            connection.exec_driver_sql("SELECT 1")
        break
    except Exception:
        if attempt == 14:
            raise
        time.sleep(2)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


class Ticket(Base):
    __tablename__ = "tickets"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    requester_name: Mapped[str] = mapped_column(String(100))
    title: Mapped[str] = mapped_column(String(150))
    description: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(30), default="Pending")


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="IT Support Ticket System",
    description="A simple service-request application for the DevOps Docker assignment.",
    version="1.0.0",
)

app.mount("/static", StaticFiles(directory="app/static"), name="static")


class TicketCreate(BaseModel):
    requester_name: str = Field(min_length=2, max_length=100)
    title: str = Field(min_length=3, max_length=150)
    description: str = Field(min_length=5)


class TicketStatusUpdate(BaseModel):
    status: str


class TicketResponse(BaseModel):
    id: int
    requester_name: str
    title: str
    description: str
    status: str

    class Config:
        from_attributes = True


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@app.get("/", include_in_schema=False)
def home():
    return FileResponse("app/static/index.html")


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/tickets", response_model=TicketResponse, status_code=201)
def create_ticket(ticket_data: TicketCreate, db: Session = Depends(get_db)):
    ticket = Ticket(
        requester_name=ticket_data.requester_name,
        title=ticket_data.title,
        description=ticket_data.description,
        status="Pending",
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket


@app.get("/tickets", response_model=list[TicketResponse])
def list_tickets(db: Session = Depends(get_db)):
    return db.scalars(select(Ticket).order_by(Ticket.id)).all()


@app.patch("/tickets/{ticket_id}/status", response_model=TicketResponse)
def update_ticket_status(
    ticket_id: int,
    update: TicketStatusUpdate,
    db: Session = Depends(get_db),
):
    allowed_statuses = {"Pending", "In Progress", "Completed"}
    if update.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Status must be Pending, In Progress, or Completed.",
        )

    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail="Ticket not found.")

    ticket.status = update.status
    db.commit()
    db.refresh(ticket)
    return ticket
