# RAG Pipeline + Claude-style Frontend

A local Retrieval-Augmented Generation stack built with LangChain and HuggingFace, wrapped in a FastAPI backend and shipped with a Claude-inspired React + Tailwind UI. The pipeline ingests PDFs from `rag_project/RAG_pipeline/data/`, indexes them with FAISS, and serves grounded answers alongside an optional Tavily-powered live web mode.



https://github.com/user-attachments/assets/7ef67ca5-7689-4e3e-a25b-aa6f69ca7795



## System Architecture

```
           ┌─────────────────────────────────────────────────────────┐
           │                      Frontend (Vite)                    │
           │  Claude-style chat UI + Docs/Web toggle (port 5173)     │
           └──────────────┬───────────────┬──────────────────────────┘
                          │               │
        Docs Mode ────────┘               └────────────── Web Mode
                          │                               │
                ┌─────────▼──────────┐         ┌──────────▼─────────┐
                │   FastAPI backend  │         │  Tavily Search API │
                │ /query  /websearch │◄──────► │ (optional, real‑time)│
                └─────────┬──────────┘         └─────────────────────┘
                          │
                ┌─────────▼──────────┐
                │   LangChain RAG    │
                │  - PyPDF loaders   │
                │  - Text splitters  │
                │  - FAISS vector DB │
                │  - Flan-T5 LLM     │
                └─────────┬──────────┘
                          │
                ┌─────────▼──────────┐
                │   PDF Knowledge    │
                │  Base (`data/`)    │
                └────────────────────┘
```

## Prerequisites
- Python 3.11+
- Node.js 18+
- (Optional) Tavily API key for live web search (`TAVILY_API_KEY`)

## Backend Setup (CLI + API)

1. **Install dependencies**
   ```bash
   cd rag_project/RAG_pipeline
   python -m venv venv          # optional but recommended
   source venv/bin/activate     # or venv\Scripts\activate on Windows
   pip install -r requirements.txt
   ```

2. **Add PDFs**
   Drop reference documents into `rag_project/RAG_pipeline/data/`. Every PDF is automatically chunked with `RecursiveCharacterTextSplitter` and embedded with `sentence-transformers/all-mpnet-base-v2` via `langchain-huggingface`.

3. **Run the CLI (optional)**
   ```bash
   python RAG.py
   ```
   Choose Search (single shot) or Chat (conversational) mode directly in the terminal.

4. **Expose the REST API**
   ```bash
   # optional: export Tavily key for live web search
   export TAVILY_API_KEY="tvly-xxx"   # PowerShell: $env:TAVILY_API_KEY="..."

   uvicorn rag_api:app --host 127.0.0.1 --port 8000
   ```
   - `POST /query` → `{ "query": "..." }` returns document-grounded answers + PDF snippets.
   - `POST /websearch` → same payload; calls Tavily when the API key is set, otherwise returns a placeholder.

## Frontend Setup

1. Install dependencies (only once):
   ```bash
   cd frontend
   npm install
   npm install lucide-react --legacy-peer-deps
   npm install react-toggle --legacy-peer-deps --save
   ```
2. Start the dev server:
   ```bash
   npm run dev   # serves on http://localhost:5173
   ```
3. Docs mode talks to `http://localhost:8000/query`. Web mode hits `http://localhost:8000/websearch`. Adjust via `VITE_RAG_API` if you deploy elsewhere.

## End-to-End Workflow (Step-by-Step)

1. **Prepare data**  
   Place PDFs inside `rag_project/RAG_pipeline/data/`.

2. **Install backend deps**  
   `pip install -r rag_project/RAG_pipeline/requirements.txt`

3. **(Optional) Run CLI**  
   `python rag_project/RAG_pipeline/RAG.py`

4. **Start API**  
   Set `TAVILY_API_KEY` if you want live search, then run `uvicorn rag_api:app --host 127.0.0.1 --port 8000`.

5. **Install frontend deps**  
   From `/frontend`, run the npm commands above.

6. **Run frontend**  
   `npm run dev` → navigate to `http://localhost:5173`.

7. **Chat**  
   - Select **Docs** for answers grounded in the PDF corpus (sources show file names).  
   - Select **Web** for live Tavily results (sources show URLs).  
   The UI auto-scrolls, shows typing dots, and keeps conversation history.

## Example Prompts
1. *What tools can I use for orchestration?*  
2. *Summarize the LLaMA 2 Community License Agreement.*  
3. *List vector databases suitable for prototyping.*  
4. *Which ETL tools are considered traditional?*  
5. *Why is caching important in LLM systems?*

Each question returns supporting snippets so you can verify every answer. Feel free to extend the pipeline (e.g., switch LLMs, add chunk reranking, or plug in a different web-search provider). Happy hacking!
