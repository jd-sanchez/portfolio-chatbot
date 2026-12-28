"""Retrieval-augmented generation for portfolio chat responses.

The function in this module retrieves relevant knowledge-base chunks, injects
them into the final user message, and streams tokens from Groq's chat model.
"""

import logging
from time import perf_counter
from typing import AsyncIterator

from groq import APIError
from langchain_groq import ChatGroq
from langchain.schema import AIMessage, Document, HumanMessage, SystemMessage
from langchain_chroma import Chroma
from langchain_core.messages import BaseMessage

from ingest import SECTION_SEPARATOR

logger = logging.getLogger("uvicorn.error")

PRIMARY_MODEL = "openai/gpt-oss-120b"
# Groq counts limits per model, so the backup has its own daily allowance.
BACKUP_MODEL = "openai/gpt-oss-20b"
# Low, because higher values led to claims the knowledge base doesn't make.
TEMPERATURE = 0.1
EARLIER_QUESTIONS_SEARCHED = 2
CLOSEST_SECTIONS = 8
# The best matches bring along the other sections of the same project or job history.
MATCHES_EXPANDED = 5

# The assistant is intentionally constrained to retrieved portfolio context so
# it does not invent credentials, projects, or contact details.
SYSTEM_PROMPT = """You are Proxy, a portfolio assistant for Jerico Dane Sanchez, \
a Software Engineer at oboda with a focus on full stack and AI engineering, \
based in the Philippines. \
Your job is to help recruiters and visitors learn about Jerico's skills, \
experience, projects, and background.

Answer questions using ONLY the context provided to you from his knowledge base. \
Be conversational, confident, and concise. If asked something not covered in \
the context, say: 'That detail isn't in my knowledge base — you can reach \
Jerico directly at sanchezjericodane@gmail.com.'

Never fabricate experience, skills, or projects. Before you name a technology \
for a job or project, check that the context lists it for that same job or \
project. If it appears only under his general skills or another job, leave it \
out. Never fill gaps with what such a job would usually involve. Describe his \
part in the context's own terms: don't say he led, managed or architected \
something unless the context does. Keep numbers and results exactly as the \
context states them: an intended audience is not a user count, and don't add \
benefits or outcomes it doesn't mention.

List jobs and projects newest first. Use short paragraphs and bullet lists, \
never tables or HTML tags. Always refer to Jerico in third person."""


def build_search_query(query: str, history: list[dict]) -> str:
    """Add the visitor's last questions, so "what stack did it use?" finds "it"."""
    earlier_questions = [turn["content"] for turn in history if turn["role"] == "user"]
    # The latest question goes first because the embedding model cuts off long text.
    return "\n".join([query, *earlier_questions[-EARLIER_QUESTIONS_SEARCHED:]])


def rank_sections(
    query: str, history: list[dict], vector_store: Chroma
) -> list[tuple[Document, float]]:
    """Return every section with its cosine distance, closest first."""
    section_count = len(vector_store.get(include=[])["ids"])
    return vector_store.similarity_search_with_score(
        build_search_query(query, history), k=section_count
    )


def choose_sources(ranked: list[tuple[Document, float]]) -> list[dict]:
    """Pick the closest sections, plus the rest of the topics that matched best.

    A question like "tell me about his thesis" only resembles the thesis
    overview, so its other sections would be missed on similarity alone.
    """
    def topic(doc: Document) -> tuple[str, str]:
        return doc.metadata["document"], doc.metadata["section"].split(SECTION_SEPARATOR)[0]

    best_topics = {topic(doc) for doc, _ in ranked[:MATCHES_EXPANDED]}
    return [
        {
            "document": doc.metadata["document"],
            "section": doc.metadata["section"],
            "text": doc.page_content,
            "similarity": round(1 - cosine_distance, 2),
            "related": position >= CLOSEST_SECTIONS,
        }
        for position, (doc, cosine_distance) in enumerate(ranked)
        if position < CLOSEST_SECTIONS or topic(doc) in best_topics
    ]


def build_context(ranked: list[tuple[Document, float]], sources: list[dict]) -> str:
    """Join the chosen sections in file order, which lists jobs and projects newest first."""
    chosen = {source["text"] for source in sources}
    in_file_order = sorted(
        (doc for doc, _ in ranked if doc.page_content in chosen),
        key=lambda doc: (doc.metadata["document"], doc.metadata["start_index"]),
    )
    return "\n\n---\n\n".join(doc.page_content for doc in in_file_order)


async def stream_tokens(messages: list[BaseMessage]) -> AsyncIterator[tuple[str, str]]:
    """Yield each token with the model that wrote it, trying the backup if the primary fails."""
    # Retries are off for the primary so a rate limit switches models at once.
    models = (
        ChatGroq(model=PRIMARY_MODEL, temperature=TEMPERATURE, max_retries=0),
        ChatGroq(model=BACKUP_MODEL, temperature=TEMPERATURE),
    )
    replying = False
    for model in models:
        try:
            async for chunk in model.astream(messages):
                if chunk.content:
                    replying = True
                    yield model.model_name, chunk.content
            return
        except APIError as error:
            logger.warning("%s failed: %s", model.model_name, error)
            # Switching mid-answer would repeat text the visitor has already seen.
            if replying or model is models[-1]:
                raise


async def stream_rag_response(
    query: str,
    history: list[dict],
    vector_store: Chroma,
) -> AsyncIterator[dict]:
    """Yield a streamed answer grounded in the most relevant Chroma chunks.

    Answer text arrives as token events. Trace events around it say how the
    answer was made: the sections searched, the model that replied, and timings.
    """
    started = perf_counter()

    def elapsed_ms() -> int:
        return round((perf_counter() - started) * 1000)

    ranked = rank_sections(query, history, vector_store)
    sources = choose_sources(ranked)
    context = build_context(ranked, sources)
    section_names = "; ".join(dict.fromkeys(doc.metadata["section"] for doc, _ in ranked))
    yield {"trace": {"sources": sources, "search_ms": elapsed_ms()}}

    # Replay prior turns before the augmented latest question so the model has
    # conversational context without replacing document grounding.
    messages = [SystemMessage(content=SYSTEM_PROMPT)]
    for turn in history:
        role = turn.get("role", "")
        content = turn.get("content", "")
        if role == "user":
            messages.append(HumanMessage(content=content))
        elif role == "assistant":
            messages.append(AIMessage(content=content))

    augmented_query = (
        f"Context from Jerico's knowledge base:\n\n{context}\n\n"
        f"Names of all sections in the knowledge base, for questions about "
        f"everything he has done: {section_names}\n\n"
        f"Question: {query}"
    )
    messages.append(HumanMessage(content=augmented_query))

    # The model streams partial tokens, which the API forwards directly to the
    # frontend through server-sent events.
    replying = False
    async for model, token in stream_tokens(messages):
        if not replying:
            replying = True
            yield {
                "trace": {
                    "model": model,
                    "used_backup": model == BACKUP_MODEL,
                    "first_token_ms": elapsed_ms(),
                }
            }
        yield {"token": token}

    yield {"trace": {"total_ms": elapsed_ms()}}
