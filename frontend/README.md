# CHATBOT Frontend

A modern React + Tailwind UI for chatting with the local LangChain Retrieval-Augmented Generation (RAG) pipeline that lives in `rag_project/RAG_pipeline`.

## Prerequisites

1. Install Python requirements and launch the FastAPI server:

```bash
cd rag_project/RAG_pipeline
pip install -r requirements.txt
uvicorn rag_api:app --host 127.0.0.1 --port 5000
```

The server exposes `POST /chat` and streams answers from the PDFs in the `data/` folder.

2. Install the frontend dependencies (only once):

```bash
cd frontend
npm install
```

## Running the UI

```bash
cd frontend
npm run dev
```

By default the app talks to `http://127.0.0.1:5000/chat`. To override the endpoint, create a `.env` file in `frontend` with:

```
VITE_RAG_API=http://localhost:5000/chat
```

## Production build

```bash
npm run build
```

The UI features:

- Centered, glassy chat surface titled **CHATBOT**
- Rounded message bubbles with modern gradients
- ChatGPT-style spinner while the model is thinking
- Source tags for every assistant answer
- Dark/light theme toggle with smooth transitions
