"""Knowledge-base ingestion for the portfolio RAG pipeline.

This module turns markdown files in backend/knowledge into searchable ChromaDB
records. The stored vectors are reused across app restarts so the backend does
not need to rebuild embeddings unless the local Chroma database is removed.
"""

import re
from pathlib import Path

from langchain.schema import Document
from langchain_community.document_loaders import DirectoryLoader, TextLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_community.embeddings import FastEmbedEmbeddings

KNOWLEDGE_DIR = Path(__file__).parent / "knowledge"
CHROMA_DIR = Path(__file__).parent / "chroma_db"
COLLECTION_NAME = "portfolio"

# Chroma's HNSW index defaults to squared-L2 distance. Retrieval quality for
# short text embeddings is normally judged on cosine similarity, so the space
# must be set explicitly at collection-creation time — it cannot be changed
# on an existing collection, only at rebuild.
COLLECTION_METADATA = {"hnsw:space": "cosine"}
SECTION_SEPARATOR = " › "

HEADING_PATTERN = re.compile(r"^(#{1,3}) (.+)$", re.MULTILINE)


def add_headings(chunk: Document, headings: list[tuple[int, int, str]]) -> None:
    """Name the section a chunk came from, and restore headings the split cut off.

    headings holds the position, level and text of each heading in the file.
    """
    start = chunk.metadata["start_index"]
    end = start + len(chunk.page_content)

    enclosing: dict[int, str] = {}
    for position, level, text in headings:
        if position >= start:
            break
        enclosing = {kept: name for kept, name in enclosing.items() if kept < level}
        enclosing[level] = text

    own = [
        (level, text) for position, level, text in headings if start <= position < end and level > 1
    ]
    top_level = min((level for level, _ in own), default=4)
    own_sections = [text for level, text in own if level == top_level]
    own_subsections = [text for level, text in own if level > top_level]
    cut_off = [text for level, text in enclosing.items() if 1 < level < top_level]

    # A lone subsection is what the chunk is about, such as one job under Work Experience.
    subsection = own_subsections if len(own_subsections) == 1 else []
    section_path = [*cut_off, ", ".join(own_sections), *subsection]
    chunk.metadata["section"] = SECTION_SEPARATOR.join(filter(None, section_path))
    chunk.metadata["document"] = Path(chunk.metadata["source"]).stem.capitalize()
    if cut_off:
        chunk.page_content = f"{SECTION_SEPARATOR.join(cut_off)}\n\n{chunk.page_content}"


def load_and_split_documents():
    """Load markdown knowledge files and split them into retrieval-sized chunks."""
    loader = DirectoryLoader(
        str(KNOWLEDGE_DIR),
        glob="**/*.md",
        loader_cls=TextLoader,
        loader_kwargs={"encoding": "utf-8"},
    )
    docs = loader.load()

    # Prefer markdown section and paragraph boundaries before falling back to
    # line and word boundaries. The overlap helps preserve context that lands
    # near the edge of a chunk.
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=800,
        chunk_overlap=100,
        separators=["\n## ", "\n### ", "\n\n", "\n", " "],
        add_start_index=True,
    )

    chunks = []
    for doc in docs:
        headings = [
            (match.start(), len(match[1]), match[2])
            for match in HEADING_PATTERN.finditer(doc.page_content)
        ]
        for chunk in splitter.split_documents([doc]):
            add_headings(chunk, headings)
            # A file title on its own would waste one of the search's eight places.
            if chunk.metadata["section"]:
                chunks.append(chunk)
    return chunks


def build_vector_store() -> Chroma:
    """Create a fresh Chroma collection from the current knowledge base."""
    embeddings = FastEmbedEmbeddings(model_name="BAAI/bge-small-en-v1.5")
    chunks = load_and_split_documents()

    print(f"[ingest] Ingesting {len(chunks)} chunks into ChromaDB...")

    # Chroma stores the chunk text, source metadata, and embedding vectors on
    # disk so later startups can load the collection directly.
    vector_store = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        collection_name=COLLECTION_NAME,
        collection_metadata=COLLECTION_METADATA,
        persist_directory=str(CHROMA_DIR),
    )

    print(f"[ingest] Done. Vector store saved to {CHROMA_DIR}")
    return vector_store


def get_or_create_vector_store() -> Chroma:
    """Load the persisted vector store, or build it if this is the first run."""
    embeddings = FastEmbedEmbeddings(model_name="BAAI/bge-small-en-v1.5")

    chroma_db_file = CHROMA_DIR / "chroma.sqlite3"
    if chroma_db_file.exists():
        print("[ingest] Existing vector store found. Loading...")
        return Chroma(
            collection_name=COLLECTION_NAME,
            embedding_function=embeddings,
            collection_metadata=COLLECTION_METADATA,
            persist_directory=str(CHROMA_DIR),
        )

    return build_vector_store()
