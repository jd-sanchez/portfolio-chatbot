"""FastAPI entry point for the portfolio chatbot backend.

The API owns application startup, CORS, health checks, and the streaming chat
endpoint. RAG-specific behavior stays in ingest.py and rag.py.
"""

import asyncio
import json
import logging
import os
from contextlib import asynccontextmanager
from typing import Literal

from dotenv import load_dotenv
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

load_dotenv()

from ingest import get_or_create_vector_store
from limits import limit_requests
from rag import stream_rag_response

logger = logging.getLogger("uvicorn.error")

# Keep in step with MAX_QUESTION_LENGTH in the frontend's InputBar.
MAX_MESSAGE_CHARS = 2000
MAX_HISTORY_TURNS = 10
MAX_TURN_CHARS = 4000

vector_store = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize the vector store once before serving requests."""
    global vector_store
    print("[startup] Initializing vector store...")
    # Loading or building Chroma can touch disk and run embedding work, so keep
    # it out of FastAPI's event loop.
    loop = asyncio.get_event_loop()
    vector_store = await loop.run_in_executor(None, get_or_create_vector_store)
    print("[startup] Ready.")
    yield


app = FastAPI(title="Ask Jerico API", lifespan=lifespan)

ALLOWED_ORIGINS = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:3000,http://frontend:3000",
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    """Request body for a chat turn.

    history is sent back from the frontend so the model can keep conversational
    context while the latest message is still grounded by retrieved documents.
    """

    message: str = Field(min_length=1, max_length=MAX_MESSAGE_CHARS)
    history: list[ChatTurn] = []


@app.get("/health")
async def health():
    """Report whether startup finished and the vector store is available."""
    return {"status": "ok", "vector_store_ready": vector_store is not None}


@app.post("/chat", dependencies=[Depends(limit_requests)])
async def chat(request: ChatRequest):
    """Stream a grounded assistant response as server-sent events."""
    # Long chats are trimmed rather than rejected, so visitors can keep going.
    recent_history = [
        {"role": turn.role, "content": turn.content[:MAX_TURN_CHARS]}
        for turn in request.history[-MAX_HISTORY_TURNS:]
    ]

    async def event_generator():
        try:
            async for event in stream_rag_response(
                query=request.message,
                history=recent_history,
                vector_store=vector_store,
            ):
                # SSE frames must be separated by a blank line.
                yield f"data: {json.dumps(event)}\n\n"
        except Exception:
            # Provider errors include account details, so they stay in the logs.
            logger.exception("Chat reply failed")
            error_payload = json.dumps({"error": "The assistant is unavailable right now."})
            yield f"data: {error_payload}\n\n"
        finally:
            yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
