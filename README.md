<div align="center">

<img src="https://img.shields.io/badge/HireMind_AI-Resume_Intelligence_Platform-6366f1?style=for-the-badge" alt="HireMind AI"/>

# 🧠 HireMind AI

**Production-Ready Multi-Agent Resume Intelligence Platform**

*Upload resumes. Parse with AI. Search semantically. Match job descriptions.*

[![FastAPI](https://img.shields.io/badge/FastAPI-0.116+-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18+-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Database_+_Storage-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Groq](https://img.shields.io/badge/Groq-LLM_Parsing-F55036?style=flat-square)](https://groq.com/)
[![Render](https://img.shields.io/badge/Backend-Render-46E3B7?style=flat-square&logo=render&logoColor=white)](https://render.com/)
[![Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)

</div>

---

## ✨ Overview

HireMind AI is a full-stack AI-powered recruitment intelligence platform that lets recruiters:

- 📄 **Upload resumes** individually or in bulk with real-time queue processing
- 🤖 **Auto-parse** structured candidate data (name, email, phone, GitHub, LinkedIn) using a **Groq LLM**
- 🔍 **Semantically search** across all resumes using **BGE vector embeddings**
- 📋 **Upload a Job Description** (PDF, TXT) and instantly get the **top-K ranked matching candidates**
- 📥 **Preview and download** original PDF resumes — no re-uploads required

---

## 🖥️ Live Demo

| Service | URL |
|---|---|
| 🔵 **Frontend** | [hiremind-ai.vercel.app](https://hiremind-ai.vercel.app) *(Vercel)* |
| 🟢 **Backend API** | [hiremind-ai-waao.onrender.com](https://hiremind-ai-waao.onrender.com) *(Render)* |
| 📚 **API Docs** | [/docs](https://hiremind-ai-waao.onrender.com/docs) — Swagger UI |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          FRONTEND (React + Vite)                    │
│                              Vercel CDN                             │
│                                                                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────────────────┐ │
│  │ Dashboard│  │  Upload  │  │  Search  │  │   Upload JD (Match) │ │
│  │ /resumes │  │ (Bulk)   │  │ /search  │  │   /upload-jd        │ │
│  └──────────┘  └──────────┘  └──────────┘  └─────────────────────┘ │
│                                                                     │
│                     Resume Detail  /resume/:id                      │
│                   (Preview + Download + Skills)                     │
└─────────────────────────┬───────────────────────────────────────────┘
                          │  HTTPS REST API (VITE_API_URL)
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    BACKEND (FastAPI + Uvicorn)                      │
│                          Render.com                                 │
│                                                                     │
│  POST /api/v1/resumes/upload  →  Ingestion Pipeline                 │
│  POST /api/v1/search          →  Semantic Search                    │
│  POST /api/v1/search/jd       →  JD Match Ranking                   │
│  GET  /api/v1/resumes         →  List All Candidates                │
│  GET  /api/v1/resumes/:id     →  Candidate Detail + PDF URL         │
│  DELETE /api/v1/resumes/:id   →  Delete Resume                      │
│  GET  /api/v1/health          →  Health Check                       │
└───────────┬─────────────────────────────┬───────────────────────────┘
            │                             │
            ▼                             ▼
┌───────────────────────┐     ┌─────────────────────────────────────┐
│   GROQ AI (LLM)       │     │          SUPABASE                   │
│                       │     │                                     │
│  llama-3.3-70b        │     │  📦 Storage Bucket (PDF files)      │
│  Structured JSON      │     │  🗄️ PostgreSQL (candidates table)   │
│  Resume parsing       │     │  🧮 pgvector (resume_chunks table)  │
│                       │     │  🔐 Signed URLs for PDF downloads   │
└───────────────────────┘     └─────────────────────────────────────┘
```

---

## 🔄 Resume Ingestion Pipeline

When a PDF is uploaded, it flows through a 5-stage AI pipeline:

```
PDF Upload
    │
    ▼
① PDFTextExtractor (PyMuPDF / fitz)
    │  Raw text extracted from all pages
    ▼
② TextCleaner
    │  Normalize whitespace, strip noise
    ▼
③ ResumeParser (Groq LLM → llama-3.3-70b)
    │  Structured JSON: name, email, phone, github, linkedin, skills
    ▼
④ TextChunker (LangChain RecursiveTextSplitter)
    │  Text split into overlapping semantic chunks
    ▼
⑤ EmbeddingService (sentence-transformers BAAI/bge-small-en-v1.5)
    │  384-dim dense vectors per chunk
    ▼
Supabase Storage (PDF file) + PostgreSQL (metadata) + pgvector (embeddings)
```

---

## 🔍 Semantic Search & JD Matching

**Text query search:**
```
User Query → BGE Embed → pgvector cosine_similarity → Top K resumes
```

**Job Description matching:**
```
Upload JD (PDF / TXT / MD)
    → Extract text (PyMuPDF or UTF-8 decode)
    → Clean text
    → BGE Embed (first 5000 chars)
    → cosine_similarity against all resume chunk vectors
    → Rank & return Top K candidates with similarity score
```

---

## 📁 Project Structure

```
hiremind-ai/
├── app/                         # FastAPI Backend
│   ├── api/                     # HTTP route handlers
│   │   ├── upload.py            # POST /resumes/upload
│   │   ├── search.py            # POST /search, POST /search/jd
│   │   ├── resumes.py           # GET/DELETE /resumes/:id
│   │   ├── health.py            # GET /health
│   │   └── router.py            # Central API router
│   ├── ingestion/               # PDF ingestion pipeline
│   │   ├── extractor.py         # PyMuPDF text extraction
│   │   ├── cleaner.py           # Text normalization
│   │   └── service.py           # Orchestrates steps ①–⑤
│   ├── parsers/
│   │   └── resume_parser.py     # Groq LLM structured JSON parsing
│   ├── embeddings/
│   │   └── embedding_service.py # BGE sentence-transformer embeddings
│   ├── chunking/
│   │   └── text_chunker.py      # LangChain text splitting
│   ├── search/
│   │   └── search_service.py    # pgvector cosine similarity search
│   ├── vectorstore/
│   │   └── supabase_service.py  # Supabase storage, DB, and vector ops
│   ├── resumes/
│   │   ├── resume_service.py    # Resume CRUD service
│   │   └── schemas.py           # Pydantic models (ResumeDetail etc.)
│   ├── core/
│   │   ├── config.py            # Pydantic settings (env vars)
│   │   └── logger.py            # Structured logging via structlog
│   └── main.py                  # FastAPI app + CORS + startup hooks
│
├── frontend/                    # React + Vite Frontend
│   ├── src/
│   │   ├── api/
│   │   │   ├── api.js           # Axios base client (VITE_API_URL)
│   │   │   ├── resumeApi.js     # Resume CRUD calls
│   │   │   ├── searchApi.js     # Search + JD match calls
│   │   │   └── dashboardApi.js  # Dashboard data calls
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx    # Candidate list + delete
│   │   │   ├── Upload.jsx       # Bulk upload queue with concurrency
│   │   │   ├── UploadJD.jsx     # JD matching UI
│   │   │   ├── ResumeDetail.jsx # Full candidate profile + PDF preview
│   │   │   └── Search.jsx       # Semantic search UI
│   │   ├── components/          # Shared UI components
│   │   ├── hooks/               # Custom React hooks (useResume, etc.)
│   │   └── routes/              # React Router configuration
│   └── vercel.json              # SPA rewrite rules for Vercel
│
├── render.yaml                  # Render.com deployment config
├── requirements.txt             # Python dependencies (lean, 16 packages)
├── pyproject.toml               # Project metadata
└── .env.example                 # Environment variable reference
```

---

## 🚀 Getting Started (Local Development)

### Prerequisites
- Python 3.11+
- Node.js 18+
- A [Supabase](https://supabase.com) project with `pgvector` enabled
- A [Groq](https://groq.com) API key

### 1. Clone the repo
```bash
git clone https://github.com/Suyash-git17/Hiremind_ai.git
cd Hiremind_ai
```

### 2. Backend setup
```bash
# Create virtual environment
python -m venv .venv
.venv\Scripts\activate   # Windows
# source .venv/bin/activate  # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Fill in your API keys in .env

# Start the server
uvicorn app.main:app --port 8000 --reload
```

### 3. Frontend setup
```bash
cd frontend
npm install

# Configure backend URL (optional — defaults to localhost:8000)
echo "VITE_API_URL=http://127.0.0.1:8000/api/v1" > .env.local

npm run dev
# Visit http://localhost:5173
```

---

## ⚙️ Environment Variables

### Backend (`.env`)

| Variable | Description |
|---|---|
| `APP_NAME` | Application display name |
| `APP_VERSION` | API version string |
| `ENVIRONMENT` | `development` or `production` |
| `HOST` | Bind host (`0.0.0.0` for production) |
| `PORT` | Server port (`8000` local, `10000` Render) |
| `LOG_LEVEL` | Logging verbosity (`INFO`, `DEBUG`) |
| `GROQ_API_KEY` | Groq API key for LLM resume parsing |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role secret |
| `ALLOWED_ORIGINS` | Comma-separated list of allowed CORS origins |

### Frontend (`.env.local`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL (e.g. `https://hiremind-ai-waao.onrender.com/api/v1`) |

---

## 📡 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Health check |
| `POST` | `/api/v1/resumes/upload` | Upload & ingest a PDF resume |
| `GET` | `/api/v1/resumes` | List all candidates |
| `GET` | `/api/v1/resumes/{id}` | Get candidate detail + PDF URL |
| `DELETE` | `/api/v1/resumes/{id}` | Delete a candidate and all data |
| `POST` | `/api/v1/search` | Semantic text search across resumes |
| `POST` | `/api/v1/search/jd` | Upload JD file and rank matching resumes |

Full interactive docs available at: [`/docs`](https://hiremind-ai-waao.onrender.com/docs)

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, Tailwind CSS, Axios, React Router, Lucide Icons |
| **Backend** | FastAPI, Uvicorn, Pydantic v2, LangChain |
| **LLM** | Groq (llama-3.3-70b-versatile) |
| **Embeddings** | `BAAI/bge-small-en-v1.5` via sentence-transformers |
| **Database** | Supabase (PostgreSQL + pgvector) |
| **Storage** | Supabase Storage (PDF files + signed URLs) |
| **PDF Parsing** | PyMuPDF (fitz) |
| **Deploy (BE)** | Render.com (Free Web Service) |
| **Deploy (FE)** | Vercel (Hobby Plan) |

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push and open a Pull Request

---

<div align="center">

Built with ❤️ by [Suyash](https://github.com/Suyash-git17)

</div>
