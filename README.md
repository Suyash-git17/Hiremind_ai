# HireMind AI

> AI-Powered Resume Intelligence Platform — built with FastAPI, React, Groq LLM, and Qdrant Vector DB.

## Features

- 📄 **PDF Resume Upload** — drag-and-drop PDF ingestion with SHA-256 deduplication
- 🤖 **LLM Parsing** — extracts name, email, phone, skills, education, experience using Groq (LLaMA 3.3 70B)
- 🔍 **Semantic Search** — vector-based candidate search powered by Qdrant
- 🗑️ **Resume Deletion** — full cleanup across all stores (PDF, parsed JSON, metadata, Qdrant vectors)
- 📊 **Dashboard** — overview of all indexed candidates

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI + Uvicorn |
| LLM | Groq (llama-3.3-70b-versatile) |
| Vector DB | Qdrant |
| Embeddings | sentence-transformers |
| Frontend | React + Vite + TailwindCSS |

## Setup

### Backend
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -e .
```

Create a `.env` file:
```
GROQ_API_KEY=your_groq_api_key
```

Start Qdrant (Docker):
```bash
docker run -p 6333:6333 qdrant/qdrant
```

Run the server:
```bash
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Project Structure

```
app/
├── api/          # FastAPI routes
├── ingestion/    # PDF text extraction + chunking
├── llm/          # Groq client + resume parser
├── parsers/      # Resume structured data extraction
├── search/       # Semantic search service
├── services/     # Upload + Delete services
└── vectorstore/  # Qdrant integration

frontend/
└── src/
    ├── api/      # Axios API clients
    ├── hooks/    # React custom hooks
    └── pages/    # Dashboard, Upload, Search, ResumeDetail
```
