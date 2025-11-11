import logging
import os
from functools import lru_cache
from pathlib import Path
from typing import List

import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from langchain.chains import RetrievalQA
from langchain_core.prompts import PromptTemplate
from langchain_community.document_loaders import PyPDFLoader
from langchain_community.vectorstores import FAISS
from langchain_community.llms import HuggingFacePipeline
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer, pipeline


logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

DATA_DIR = Path(__file__).resolve().parent / "data"

app = FastAPI(
    title="RAG Chatbot API",
    version="0.1.0",
    description="Simple REST API that exposes the local LangChain RAG pipeline.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    query: str


class SourceDocument(BaseModel):
    file: str
    snippet: str


class ChatResponse(BaseModel):
    answer: str
    sources: List[SourceDocument]


class WebSource(BaseModel):
    title: str
    url: str
    snippet: str | None = None


class WebResponse(BaseModel):
    answer: str
    sources: List[WebSource]


def _load_documents():
    documents = []
    if not DATA_DIR.exists():
        raise RuntimeError(f"Data directory not found at {DATA_DIR}")

    pdf_paths = sorted(DATA_DIR.glob("*.pdf"))
    if not pdf_paths:
        raise RuntimeError(
            f"No PDF files found in {DATA_DIR}. Add knowledge base documents first."
        )

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000, chunk_overlap=150, separators=["\n\n", "\n", ".", " "]
    )

    for pdf_path in pdf_paths:
        loader = PyPDFLoader(str(pdf_path))
        pages = loader.load()
        documents.extend(splitter.split_documents(pages))

    return documents


@lru_cache(maxsize=1)
def _build_embeddings():
    model_name = "sentence-transformers/all-mpnet-base-v2"
    model_kwargs = {"device": "cpu"}
    encode_kwargs = {"normalize_embeddings": True}
    return HuggingFaceEmbeddings(
        model_name=model_name,
        model_kwargs=model_kwargs,
        encode_kwargs=encode_kwargs,
    )


@lru_cache(maxsize=1)
def _build_llm():
    gen_model_id = "google/flan-t5-large"
    tokenizer = AutoTokenizer.from_pretrained(gen_model_id)
    gen_model = AutoModelForSeq2SeqLM.from_pretrained(
        gen_model_id, torch_dtype="auto", device_map="auto"
    )
    generation_pipeline = pipeline(
        "text2text-generation",
        model=gen_model,
        tokenizer=tokenizer,
        max_new_tokens=512,
        truncation=True,
    )
    return HuggingFacePipeline(pipeline=generation_pipeline)


def _build_prompt():
    template = """Use the following pieces of context to answer the question at the end.
Answer only using details that appear in the context. If the answer is not contained in the context, say you do not know.
{context}
Question: {question}
"""
    return PromptTemplate(template=template, input_variables=["context", "question"])


@lru_cache(maxsize=1)
def _build_qa_chain():
    logger.info("Loading documents and building vector store...")
    documents = _load_documents()
    embeddings = _build_embeddings()
    vector_store = FAISS.from_documents(documents, embeddings)
    retriever = vector_store.as_retriever(
        search_type="similarity", search_kwargs={"k": 5}
    )

    prompt = _build_prompt()
    llm = _build_llm()

    qa = RetrievalQA.from_chain_type(
        llm,
        retriever=retriever,
        chain_type="stuff",
        chain_type_kwargs={"prompt": prompt},
        return_source_documents=True,
        verbose=False,
    )
    logger.info("RAG chain ready.")
    return qa


def _format_sources(source_documents):
    sources = []
    for doc in source_documents or []:
        file_path = doc.metadata.get("source", "")
        file_name = Path(file_path).name if file_path else "document"
        snippet = doc.page_content.strip().replace("\n", " ")
        sources.append(
            SourceDocument(
                file=file_name,
                snippet=(snippet[:300] + "...") if len(snippet) > 300 else snippet,
            )
        )
    return sources


@app.on_event("startup")
def warmup_pipeline():
    try:
        _build_qa_chain()
    except RuntimeError as runtime_error:
        logger.warning("Startup warning: %s", runtime_error)


@app.post("/query", response_model=ChatResponse)
def query_docs(request: ChatRequest):
    query = request.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query must not be empty.")

    try:
        qa_chain = _build_qa_chain()
    except RuntimeError as runtime_error:
        raise HTTPException(status_code=500, detail=str(runtime_error)) from runtime_error

    result = qa_chain({"query": query})
    answer = result.get("result", "").strip()
    if not answer:
        answer = "I could not find an answer for that question."

    sources = _format_sources(result.get("source_documents", []))
    return ChatResponse(answer=answer, sources=sources)


def _call_tavily(query: str):
    api_key = os.getenv("TAVILY_API_KEY")
    if not api_key:
        return None
    payload = {
        "api_key": api_key,
        "query": query,
        "max_results": 5,
        "include_answer": True,
        "search_depth": "advanced",
    }
    response = requests.post(
        "https://api.tavily.com/search",
        json=payload,
        timeout=20,
    )
    if response.status_code != 200:
        return None
    data = response.json()
    results = data.get("results", [])
    sources = [
        WebSource(
            title=item.get("title", "Result"),
            url=item.get("url", ""),
            snippet=(item.get("content") or item.get("snippet") or "").strip(),
        )
        for item in results
    ]

    summary = data.get("answer") or _compose_web_summary(results, query)
    if not summary:
        summary = (
            "I searched the web and collected the most relevant references I could find."
        )

    return {"answer": summary, "sources": sources}


def _compose_web_summary(results, query):
    if not results:
        return ""
    snippets = []
    for item in results[:2]:
        snippet = (item.get("content") or item.get("snippet") or "").strip()
        if snippet:
            snippets.append(snippet)
    if not snippets:
        return ""
    bullet_points = "\n".join(f"- {text}" for text in snippets)
    return f"Here's what I found about {query}:\n{bullet_points}"


def _stub_web_sources(query: str):
    snippet = (
        "Web search is not configured yet. "
        "Add a TAVILY_API_KEY environment variable to enable live search."
    )
    return [
        WebSource(
            title="Web mode placeholder",
            url="https://tavily.com/",
            snippet=f"{snippet} Query was: {query}",
        )
    ]


@app.post("/websearch", response_model=WebResponse)
def web_search(request: ChatRequest):
    query = request.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query must not be empty.")

    tavily_result = _call_tavily(query)
    if tavily_result:
        return WebResponse(
            answer=tavily_result["answer"],
            sources=tavily_result["sources"],
        )

    sources = _stub_web_sources(query)
    answer = (
        "I returned a placeholder web response. Provide a valid TAVILY_API_KEY "
        "to stream real-time search results."
    )
    return WebResponse(answer=answer, sources=sources)
