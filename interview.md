# 🧠 HireMind AI — Ultimate Interview Preparation Master Guide

> **Target Role:** Full-Stack AI Engineer / Python Backend & AI Developer / Full-Stack Developer  
> **Project:** HireMind AI (Production-Ready Multi-Agent Resume Intelligence & Semantic Matching Platform)

---

# 📑 TABLE OF CONTENTS
1. [Project Deep Dive & System Architecture](#1-project-deep-dive--system-architecture)
2. [End-to-End Execution Flows](#2-end-to-end-execution-flows)
3. [Module 1: System Architecture, Design & End-to-End Pipeline (50 Q&A)](#module-1-system-architecture-design--end-to-end-pipeline)
4. [Module 2: FastAPI, Python Async & Backend Engineering (50 Q&A)](#module-2-fastapi-python-async--backend-engineering)
5. [Module 3: Large Language Models (LLM), Groq & Prompt Engineering (50 Q&A)](#module-3-large-language-models-llm-groq--prompt-engineering)
6. [Module 4: Text Chunking, Embeddings & Vector Search (50 Q&A)](#module-4-text-chunking-embeddings--vector-search)
7. [Module 5: Supabase, PostgreSQL & pgvector (50 Q&A)](#module-5-supabase-postgresql--pgvector)
8. [Module 6: React, Vite, State Management & Frontend Engineering (50 Q&A)](#module-6-react-vite-state-management--frontend-engineering)

---

# 1. Project Deep Dive & System Architecture

### What is HireMind AI?
**HireMind AI** is an enterprise-grade AI resume intelligence platform designed to eliminate recruiter screening bottlenecks. Instead of traditional keyword-matching ATS (Applicant Tracking Systems) that miss great candidates due to formatting or phrasing variations, HireMind AI provides:
1. **Automated Multi-Modal Ingestion:** PDF text extraction (PyMuPDF/fitz) with deterministic SHA-256 hash deduplication.
2. **LLM Information Extraction:** Using Groq-hosted `llama-3.3-70b-versatile` with low temperature ($0.1$) and rigorous prompt constraints to reliably extract structured candidate profiles (Name, Email, Phone, GitHub, LinkedIn, Skills, Education, Experience, Projects).
3. **Semantic Chunking & Dense Embeddings:** LangChain `RecursiveCharacterTextSplitter` (chunk size: 500 chars, overlap: 100 chars) coupled with dense vector embeddings (Gemini embedding-001 / BGE).
4. **Vector Database & Relational Storage:** Supabase PostgreSQL with `pgvector` extension for storing 768-dimensional vectors and querying them via cosine distance RPC procedures (`match_resume_chunks`).
5. **Secure Cloud Document Management:** Private Supabase Storage bucket with signed URL generation for secure, time-delimited PDF resume viewing and downloads.
6. **Smart Job Description (JD) Matcher:** Enables recruiters to upload full JD documents (PDF/TXT), which are embedded and ranked against candidate pools within milliseconds.

---

### High-Level Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         FRONTEND LAYER (React 19 + Vite)                 │
│                                Hosted on Vercel                          │
│                                                                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  Dashboard   │  │ Bulk Upload  │  │   Semantic   │  │  JD Matching │  │
│  │ (Candidates) │  │ (Queue/State)│  │ Search (/app)│  │  (/upload-jd)│  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                                          │
│                         Resume Detail & PDF Viewer                       │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ HTTPS REST API
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                         BACKEND LAYER (FastAPI + Uvicorn)                │
│                                 Hosted on Render                         │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │ API Routing & Controllers (app/api/)                              │  │
│  │  - /upload (POST)  - /search (POST)  - /search/jd (POST)          │  │
│  │  - /resumes (GET)  - /resumes/:id (GET/DELETE)  - /health (GET)   │  │
│  └────────────────────────────────────────────────────────────────────┘  │
│                                                                          │
│  ┌────────────────────────────────────────────────────────────────────┐  │
│  │ Ingestion & Processing Pipeline (app/ingestion/, app/chunking/)    │  │
│  │  1. PDFTextExtractor (fitz)     2. TextCleaner (regex/normalize)   │  │
│  │  3. ResumeLLMParser (Groq)     4. RecursiveCharacterTextSplitter   │  │
│  │  5. EmbeddingService (Gemini/BGE)                                  │  │
│  └────────────────────────────────────────────────────────────────────┘  │
└───────────────────┬─────────────────────────────────┬────────────────────┘
                    │                                 │
                    ▼                                 ▼
┌──────────────────────────────────────┐  ┌────────────────────────────────┐
│             AI INFERENCE             │  │       PERSISTENCE LAYER        │
│                                      │  │           (Supabase)           │
│  • Groq Cloud (llama-3.3-70b)        │  │ • PostgreSQL (resumes, etc.)   │
│    - Fast JSON Extraction (~300 t/s) │  │ • pgvector (resume_chunks)     │
│  • Gemini / BGE Embeddings           │  │ • Storage Bucket (resumes/*.pdf│
│    - 768-dim / 384-dim Dense Vectors │  │ • match_resume_chunks RPC      │
└──────────────────────────────────────┘  └────────────────────────────────┘
```

---

# 2. End-to-End Execution Flows

### Flow A: Resume Ingestion & Processing
```
User selects PDF -> Frontend computes upload queue -> POST /api/v1/resumes/upload
  -> FastAPI saves file temporarily -> Computes SHA-256 hash
  -> Check Supabase 'resumes' table for duplicate hash
     ├─ If exists: Return duplicate warning / existing candidate ID
     └─ If new:
         1. PyMuPDF (fitz) extracts text across all pages
         2. TextCleaner normalizes whitespace and removes artifact chars
         3. Groq LLM (llama-3.3-70b) parses into structured JSON schema
         4. LangChain RecursiveCharacterTextSplitter breaks text into overlapping chunks
         5. EmbeddingService generates dense vector embeddings for all chunks
         6. Supabase Storage stores binary PDF in 'resumes/' bucket & generates signed URL
         7. Supabase PostgreSQL registers resume record + candidate profile
         8. Supabase pgvector inserts chunk records + embedding vectors
         9. Temporary file unlinked -> Return 200 OK with Candidate Metadata
```

### Flow B: Semantic Search & Ranking
```
User inputs Query -> POST /api/v1/search (query, top_k)
  -> EmbeddingService embeds query into vector space
  -> Calls Supabase RPC `match_resume_chunks` (Cosine Distance <=> / Vector Inner Product)
  -> Supabase returns matching chunks above match_threshold with similarity score
  -> Backend deduplicates multiple chunk matches per candidate (picks highest score)
  -> Candidates sorted by similarity score descending
  -> Returns structured JSON results to Frontend
```

### Flow C: Job Description (JD) Matching
```
Recruiter uploads JD (PDF/TXT) -> POST /api/v1/search/jd
  -> If PDF: PyMuPDF extracts text; If TXT: UTF-8 decode
  -> TextCleaner sanitizes text
  -> Truncate to first 5000 characters (preserving core qualifications & requirements)
  -> Embed JD representation into dense vector
  -> Query pgvector store for cosine similarity across all candidate resume chunks
  -> Group by candidate identity -> Return Top-K matched candidates with preview snippets
```

---

# Module 1: System Architecture, Design & End-to-End Pipeline

#### 1. What problem does HireMind AI solve that traditional ATS software cannot?
**Answer:** Traditional ATS relies on keyword filtering (e.g., regex, SQL `LIKE '%keyword%'`, elastic text search). If a resume says "Distributed Systems Engineer with Go" and a JD asks for "Backend Golang Developer", traditional ATS may score it zero. HireMind AI uses semantic vector embeddings to capture conceptual meaning regardless of specific phrasing, coupled with LLM parsing for exact structured extraction.

#### 2. Explain the 5 stages of the HireMind AI ingestion pipeline.
**Answer:**
1. **Extraction:** PyMuPDF (`fitz`) reads binary PDF streams and extracts textual content page-by-page.
2. **Sanitization:** `TextCleaner` standardizes unicode, strips excess whitespaces, and removes unreadable character sequences.
3. **Structured Information Extraction:** Groq-accelerated `llama-3.3-70b` extracts entities (contacts, skills, timeline) into JSON.
4. **Semantic Chunking:** LangChain `RecursiveCharacterTextSplitter` segments text into 500-character windows with 100-character overlaps.
5. **Vectorization & Persistence:** Embeddings are generated and stored in Supabase PostgreSQL alongside raw PDFs in Supabase Storage.

#### 3. Why did you separate structured parsing (Groq LLM) from semantic search (pgvector)?
**Answer:** Structured parsing allows exact relational queries (e.g., filtering candidates by specific email, phone, university, or verified links), whereas vector search allows fuzzy semantic matching (e.g., finding candidates with "strong experience in building high-throughput microservices"). Combining both provides hybrid retrieval capability.

#### 4. How is resume deduplication handled?
**Answer:** During file upload, a SHA-256 hash is computed from the binary content of the file. Before triggering LLM parsing or embeddings, the backend checks `resumes.file_hash` in Supabase. If the hash exists, redundant downstream AI processing is aborted, saving LLM API costs and preventing duplicate vector pollution.

#### 5. Why is PyMuPDF (`fitz`) preferred over `pypdf` or `pdfminer.six`?
**Answer:** `PyMuPDF` is implemented in C (MuPDF library) and is up to 10-20x faster than pure-Python parsers. It excels at parsing complex multi-column layouts, retains reading order better, and handles corrupted PDF objects gracefully.

#### 6. What is the chunking strategy in HireMind AI and why is overlap important?
**Answer:** Chunk size is set to 500 characters with an overlap of 100 characters using `RecursiveCharacterTextSplitter`. Overlap ensures that contextual boundary sentences (e.g., a project description spanning across chunk boundaries) do not lose their semantic coherence when split.

#### 7. How does the Job Description (JD) matching algorithm work under the hood?
**Answer:** The JD text is extracted, cleaned, and truncated to the first 5000 characters (where job requirements and duties reside). The JD text is converted into an embedding vector, which is compared against all resume chunk vectors using cosine similarity in pgvector via RPC. Results are grouped by candidate and ranked by maximum similarity score.

#### 8. What is Cosine Similarity and why is it used for text embeddings?
**Answer:** Cosine similarity measures the cosine of the angle between two multi-dimensional vectors:
$$\text{Cosine Similarity} = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\| \|\mathbf{B}\|}$$
It evaluates semantic direction rather than vector magnitude (length of document), making it ideal for text comparison where document length variations should not distort relevance.

#### 9. Why is Groq used instead of vanilla OpenAI API or self-hosted models?
**Answer:** Groq uses LPUs (Language Processing Units), achieving inference speeds of ~300 to 500 tokens/second on `llama-3.3-70b-versatile`. This reduces resume parsing latency from 5-10 seconds down to <1 second, drastically improving user experience during bulk uploads.

#### 10. How does HireMind AI handle PDF preview securely without exposing direct bucket credentials?
**Answer:** The PDF bucket is private. The backend uses Supabase's Storage API to generate a cryptographic signed URL (`create_signed_url`) with an expiration timestamp. The frontend renders the PDF via this signed URL, preventing unauthorized direct storage access.

#### 11. What is the difference between RAG (Retrieval-Augmented Generation) and Semantic Search?
**Answer:** Semantic search retrieves relevant document chunks based on vector distance and returns them to the user. RAG takes an extra step: it passes the retrieved chunks into an LLM context window to generate a synthesized natural language answer. HireMind AI uses semantic search for candidate ranking and LLM parsing for data extraction.

#### 12. How does the system handle multi-page resumes?
**Answer:** `PDFTextExtractor` loops through all pages of the document (`doc.pages()`), extracts text sequentially, and concatenates it with newline delimiters before passing it to the cleaner and parser.

#### 13. What happens if a resume contains non-selectable text (scanned image)?
**Answer:** If PyMuPDF extracts empty text, the system detects zero readable characters and raises an `HTTPException(400, "No readable text could be extracted")`. In an enterprise production roadmap, this can be routed to an OCR pipeline like Tesseract or AWS Textract.

#### 14. Why did you choose Supabase over a standalone vector database like Pinecone or Qdrant?
**Answer:** Supabase unifies Relational Database (PostgreSQL), Vector Store (`pgvector`), Object Storage (PDF bucket), and Authentication in a single ACID-compliant system. This eliminates distributed synchronization bugs (e.g., deleting a resume in SQL while failing to delete its vectors in Pinecone).

#### 15. Explain the purpose of `match_resume_chunks` stored procedure in PostgreSQL.
**Answer:** It is a PostgreSQL function (RPC) that performs vector similarity calculation directly inside the database using pgvector's cosine distance operator (`<=>`). Doing this inside the DB avoids transferring thousands of vectors over the network to Python for in-memory distance calculation.

#### 16. How does candidate deduplication work during search result aggregation?
**Answer:** A resume may have multiple chunks matching a query. The backend aggregates results using a composite key `(candidate_name, email)`. If multiple chunks belong to the same candidate, only the chunk with the highest similarity score is retained.

#### 17. How is the system deployed in production?
**Answer:** 
- **Frontend:** Deployed on Vercel Edge Network with automated SPA rewrite rules (`vercel.json`).
- **Backend:** Deployed on Render as a containerized Python Web Service running Uvicorn.
- **Database & Storage:** Supabase Cloud (AWS infrastructure).

#### 18. How do you handle CORS in HireMind AI?
**Answer:** In `app/main.py`, `CORSMiddleware` is configured using `ALLOWED_ORIGINS` from environment variables, enabling credentials, specifying allowed methods (`GET`, `POST`, `DELETE`), and restricting unauthorized domain access.

#### 19. What is the role of Pydantic in the architecture?
**Answer:** Pydantic v2 is used for strict request/response data validation, type checking, automatic OpenAPI documentation generation, and environment variable parsing via `pydantic-settings`.

#### 20. How would you scale HireMind AI to handle 100,000 resume uploads per day?
**Answer:**
1. Decouple upload from processing using a distributed message broker (RabbitMQ or AWS SQS).
2. Offload extraction, LLM parsing, and embedding generation to background Celery / Temporal workers.
3. Add an HNSW (Hierarchical Navigable Small World) index to the `embedding` column in pgvector for sub-linear search time.
4. Put Redis in front of common semantic search queries.

#### 21. What happens when a candidate is deleted from the system?
**Answer:** Supabase uses `ON DELETE CASCADE`. When a record in `resumes` is deleted, all associated `candidates`, `education`, `experience`, `projects`, and `resume_chunks` rows are automatically deleted in one atomic transaction. The backend then deletes the PDF object from Supabase Storage.

#### 22. What are the key performance bottlenecks in the pipeline and how were they mitigated?
**Answer:**
- **LLM parsing latency:** Mitigated by using Groq LPU inference.
- **Embedding generation latency:** Mitigated by batching embedding requests.
- **Vector search latency:** Mitigated by executing search inside PostgreSQL via pgvector RPC.

#### 23. What is the dimensionality of the embeddings used in this project?
**Answer:** 768 dimensions (when using Gemini `embedding-001`) or 384 dimensions (when using `BAAI/bge-small-en-v1.5`).

#### 24. What is the advantage of using RecursiveCharacterTextSplitter over simple CharacterTextSplitter?
**Answer:** `CharacterTextSplitter` splits on a single separator. `RecursiveCharacterTextSplitter` attempts to split on paragraphs (`\n\n`), then sentences (`\n`, `. `), then words (` `), preserving semantic units and natural grammatical structures without cutting words in half.

#### 25. Why is JSON mode enforced in Groq/LLM parsing?
**Answer:** Free-form LLM responses contain conversational preamble ("Here is your JSON:") or unescaped markdown fences (` ```json `), which break downstream JSON parsers. HireMind AI combines system prompt instructions with a regex sanitizer `_extract_json()` for 100% parse reliability.

#### 26. How do you prevent hallucination during candidate extraction?
**Answer:** The system prompt explicitly instructs: *"Extract ONLY information present in the resume. If a field (e.g. phone, github) is missing, return null or empty string. Do NOT invent information."* Temperature is set to $0.1$ to minimize creative generation.

#### 27. What is the memory footprint of running HireMind AI backend?
**Answer:** Because embeddings and LLM inference are handled via managed API calls (Gemini API & Groq API), the FastAPI container remains extremely lightweight (<150MB RAM), easily fitting into Render's free tier.

#### 28. How are environment variables managed across environments?
**Answer:** Using `pydantic-settings` in `app/core/config.py` which reads `.env` locally and OS environment variables in production (Render/Vercel).

#### 29. How does HireMind AI ensure structured logging?
**Answer:** Using `structlog` / custom standard library logger configuration to output timestamps, log levels, request paths, and execution context.

#### 30. What HTTP status codes are commonly returned by the API?
**Answer:**
- `200 OK`: Successful retrieval, search, or deletion.
- `201 Created`: Successful upload and indexing.
- `400 Bad Request`: Invalid file format or unreadable PDF.
- `404 Not Found`: Resume ID does not exist.
- `500 Internal Server Error`: Downstream AI service or database failure.

#### 31. What is the difference between dense embeddings and sparse embeddings?
**Answer:** Dense embeddings (e.g., BGE, Gemini) represent semantic concepts in a continuous vector space where every dimension is non-zero. Sparse embeddings (e.g., BM25, SPLADE) represent keyword presence and term frequencies where most dimensions are zero.

#### 32. How does the frontend handle bulk resume uploads?
**Answer:** The frontend implements an asynchronous upload queue state manager with concurrency control (e.g., 3 concurrent uploads) to prevent browser connection starvation and backend rate limiting.

#### 33. Why is SHA-256 chosen over MD5 for file hashing?
**Answer:** MD5 is vulnerable to collision attacks. SHA-256 offers 256-bit cryptographic collision resistance, guaranteeing that distinct resumes never produce identical hashes.

#### 34. How does the system handle candidates with identical names?
**Answer:** Resumes are identified by UUID primary keys. Even if two candidates share the name "John Smith", their file hashes, email addresses, and generated UUIDs remain distinct.

#### 35. Explain the tradeoff between chunk size 500 vs chunk size 2000.
**Answer:**
- **500 chars:** High vector specificity; exact skills or project descriptions are isolated and match queries sharply.
- **2000 chars:** Broader context, but vector averaging dilutes specific technical terms, leading to lower similarity precision.

#### 36. Why is temperature set to 0.1 for LLM parsing?
**Answer:** Temperature controls token sampling randomness. $0.0 - 0.1$ forces greedy/deterministic token selection, ensuring maximum fidelity to the source resume text without hallucination.

#### 37. What is the role of `render.yaml` in the codebase?
**Answer:** It is an Infrastructure-as-Code (IaC) blueprint specifying the build command (`pip install -r requirements.txt`), start command (`uvicorn app.main:app`), environment variables, and auto-deploy triggers on Render.

#### 38. How does the search endpoint handle empty or gibberish search queries?
**Answer:** Pydantic schema validation enforces minimum query length (`min_length=1`). In addition, pgvector similarity scoring filters out chunks below `match_threshold=0.2`.

#### 39. What is the role of `uv.lock` / `pyproject.toml` in the repository?
**Answer:** They define Python package metadata and lock exact dependency versions for reproducible builds across development and CI/CD environments.

#### 40. Can HireMind AI parse non-English resumes?
**Answer:** Yes. LLMs (Llama 3.3) and multilingual embedding models natively process multilingual text. The system extracts and embeds content regardless of whether it is in English, French, Spanish, or German.

#### 41. How are phone numbers and emails normalized during parsing?
**Answer:** The LLM prompt specifically instructs formatting phone numbers with country codes where available and lowercasing email strings.

#### 42. What is the difference between a synchronous endpoint and an asynchronous endpoint in FastAPI?
**Answer:** `async def` endpoints yield control to the Python asyncio event loop during I/O operations (e.g., `await file.read()`, network requests), allowing a single worker to handle hundreds of concurrent requests without blocking.

#### 43. What is the role of `supabase_client.py`?
**Answer:** It initializes a singleton instance of `supabase.Client` using `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to execute database queries and bucket operations.

#### 44. What happens if the Groq API rate limit is reached?
**Answer:** The client raises an API error which is caught by FastAPI exception handlers and returned as a `503 Service Unavailable` or `429 Too Many Requests` with retry headers. In an enterprise setting, exponential backoff is applied.

#### 45. Why is JD text truncated to 5000 characters before embedding?
**Answer:** Embedding models have context token limits. 5000 characters (~1000-1200 tokens) comfortably captures the entire core responsibilities and technical requirements section of a job description while staying within single-pass embedding boundaries.

#### 46. What is the difference between `upsert` and `insert` in Supabase?
**Answer:** `insert` fails if a primary key or unique constraint conflict occurs. `upsert` updates the existing record if a conflict occurs or inserts a new one if it does not.

#### 47. How is health monitoring implemented in the platform?
**Answer:** Through `GET /api/v1/health`, which returns JSON `{"status": "healthy", "app": "HireMind AI", "version": "1.0.0"}` used by Render's health check probes.

#### 48. What is the benefit of using React 19 / Vite over Create React App (CRA)?
**Answer:** Vite utilizes native ES modules (ESM) in development with Rollup for production bundling, providing instant Hot Module Replacement (HMR) and significantly faster build times compared to CRA's Webpack configuration.

#### 49. How do you test the backend endpoints?
**Answer:** Using `pytest` and `httpx.AsyncClient` against FastAPI's test client, simulating file uploads and mocking LLM/Embedding API calls.

#### 50. If you had 1 month to improve HireMind AI, what 3 features would you add?
**Answer:**
1. **Hybrid Retrieval (BM25 + pgvector RRF):** Combining keyword exact match with vector similarity using Reciprocal Rank Fusion.
2. **AI Candidate Summary & Gap Analysis:** Generating an LLM report on why a candidate matches or lacks specific JD criteria.
3. **Automated Asynchronous Celery / Redis Queue:** For background batch processing of thousands of resumes with live WebSocket progress updates.

---

# Module 2: FastAPI, Python Async & Backend Engineering

#### 1. What is FastAPI and why is it preferred over Flask and Django for AI backends?
**Answer:** FastAPI is a modern, high-performance web framework built on Starlette (for ASGI async support) and Pydantic (for data validation). It offers native `async/await`, automatic interactive Swagger documentation (`/docs`), and performance comparable to NodeJS and Go, which is critical for handling I/O-heavy AI API calls.

#### 2. Explain how the ASGI (Asynchronous Server Gateway Interface) event loop works in FastAPI.
**Answer:** ASGI allows Python to handle concurrent HTTP connections asynchronously. When a request awaits I/O (e.g. Supabase DB query or Groq LLM API response), the event loop pauses that coroutine and processes other incoming requests, achieving high concurrency with low memory usage.

#### 3. What is the difference between `def` and `async def` route handlers in FastAPI?
**Answer:**
- `async def`: Runs directly on the main asyncio event loop. Best for asynchronous non-blocking I/O.
- `def`: FastAPI automatically offloads standard synchronous functions to an external thread pool to prevent blocking the event loop.

#### 4. How does HireMind AI implement dependency injection?
**Answer:** FastAPI's `Depends` system can inject database clients, authentication handlers, or service singletons into route signatures cleanly and testably.

#### 5. How are Pydantic schemas defined in the project?
**Answer:** In `app/search/schemas.py` and `app/resumes/schemas.py`, classes inherit from `pydantic.BaseModel` with typed fields:
```python
class SearchRequest(BaseModel):
    query: str
    top_k: int = 5
```

#### 6. What is the difference between Pydantic v1 and Pydantic v2?
**Answer:** Pydantic v2 was rewritten in Rust (`pydantic-core`), offering a 5x-20x speedup in serialization and validation, improved JSON schema compliance, and replaced `class Config` with `model_config = ConfigDict(...)`.

#### 7. How does FastAPI handle multipart form-data for resume uploads?
**Answer:** Using `UploadFile = File(...)` from FastAPI. `UploadFile` stores file contents in memory up to a threshold (Spool) and streams larger files to disk, avoiding RAM exhaustion.

#### 8. How do you stream file contents asynchronously in FastAPI?
**Answer:**
```python
content = await file.read()
```
`await file.read()` reads chunks from the underlying asynchronous spool without blocking the thread.

#### 9. What is `APIRouter` and how is it organized in HireMind AI?
**Answer:** `APIRouter` groups related routes into modular sub-routers (`upload.py`, `search.py`, `resumes.py`, `health.py`). In `app/api/router.py`, they are aggregated into a single `api_router` and mounted onto the main app with `app.include_router(api_router)`.

#### 10. How is CORS middleware configured in FastAPI?
**Answer:**
```python
from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

#### 11. What is Uvicorn and what is its relationship with FastAPI?
**Answer:** FastAPI is the web framework (the application logic); Uvicorn is the lightning-fast ASGI web server implementation that translates raw TCP/HTTP network sockets into ASGI scope dictionaries for FastAPI.

#### 12. How do you handle custom exceptions in FastAPI?
**Answer:** Using `raise HTTPException(status_code=400, detail="Custom message")` or defining custom exception classes with `@app.exception_handler(CustomException)`.

#### 13. What is the role of `lifespan` / `@app.on_event("startup")` in FastAPI?
**Answer:** It handles lifecycle events—initializing database pools, checking external service health on startup, and gracefully closing connections on shutdown.

#### 14. How do you write unit tests for FastAPI endpoints?
**Answer:** Using `pytest` and `httpx.AsyncClient`:
```python
from httpx import AsyncClient, ASGITransport
from app.main import app

async def test_health():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/api/v1/health")
    assert response.status_code == 200
```

#### 15. How does Python's `httpx` library differ from `requests`?
**Answer:** `requests` is strictly synchronous and blocking. `httpx` provides an identical modern API with full `async/await` support (`httpx.AsyncClient`) and HTTP/2 support.

#### 16. What is the Global Interpreter Lock (GIL) in Python and how does it affect FastAPI?
**Answer:** The GIL allows only one thread to execute Python bytecode at a time. However, I/O operations (network, file reads, database queries) release the GIL. Since FastAPI and AI workflows are primarily I/O-bound, the GIL does not bottleneck async performance.

#### 17. How do you implement rate limiting in FastAPI?
**Answer:** Using libraries like `slowapi` (built on Redis) or token bucket algorithms in custom middleware based on client IP or API key.

#### 18. What is the purpose of `tempfile.NamedTemporaryFile` in `search.py`?
**Answer:** When a user uploads a PDF JD, PyMuPDF requires a filesystem path or stream to parse the document. `NamedTemporaryFile(delete=False)` writes the memory buffer to a temporary file, processes it, and unlinks it in a `finally:` block.

#### 19. How do you prevent memory leaks when processing large files in Python?
**Answer:**
1. Always close open file handles using context managers (`with open(...) as f:`).
2. Explicitly delete large variables with `del` and invoke `gc.collect()` if necessary.
3. Use streams instead of loading entire multi-gigabyte files into RAM.

#### 20. What is the difference between path parameters and query parameters in FastAPI?
**Answer:**
- Path parameter: `/api/v1/resumes/{id}` (identifies a specific resource).
- Query parameter: `/api/v1/resumes?limit=10&page=1` (filters, paginates, or sorts).

#### 21. How do you validate request body data types in FastAPI?
**Answer:** Pydantic automatically validates types based on type annotations (`str`, `int`, `list[str]`, `EmailStr`). If input fails validation, FastAPI returns an automatic `422 Unprocessable Entity` response with detailed error fields.

#### 22. What is `pydantic-settings`?
**Answer:** A dedicated Pydantic package for loading configuration from `.env` files and system environment variables into strongly typed Python classes with automatic type coercion and validation.

#### 23. How do you structure a scalable FastAPI codebase?
**Answer:** Using Layered Architecture:
- `api/`: Route handlers and HTTP status codes.
- `schemas/`: Pydantic request/response models.
- `services/`: Business logic and orchestration.
- `vectorstore/` & `llm/`: External infrastructure and AI wrappers.
- `core/`: Global settings, logging, and security.

#### 24. What is the purpose of `response_model` in `@router.post()`?
**Answer:** It enforces data filtering, ensures the output matches the documented OpenAPI schema, and strips any internal model attributes that should not be exposed to the client.

#### 25. How do you handle background tasks in FastAPI?
**Answer:** Using FastAPI's `BackgroundTasks` parameter in the route function:
```python
@router.post("/upload")
async def upload(bg: BackgroundTasks):
    bg.add_task(process_pipeline, resume_id)
    return {"status": "processing"}
```

#### 26. How do you avoid circular imports in Python?
**Answer:**
1. Group shared models in separate `schemas.py` files.
2. Use Python's `TYPE_CHECKING` guard from `typing`.
3. Keep imports inside function scopes if dynamic resolution is unavoidable.

#### 27. What is the difference between `os.getenv()` and `pydantic.BaseSettings`?
**Answer:** `os.getenv()` returns untyped strings and fails silently without default values. `BaseSettings` parses types (e.g. converts `"8000"` to integer `8000`), validates constraints, and raises immediate startup errors if required keys are missing.

#### 28. What is the role of `__init__.py` in Python directories?
**Answer:** It marks directories as Python packages, allowing dot-notation module imports (`from app.core.config import settings`).

#### 29. How does Python's `pathlib.Path` improve file handling over `os.path`?
**Answer:** `pathlib.Path` provides an object-oriented API for filesystem paths, cross-platform slash handling (`/` operator), and readable methods (`.exists()`, `.read_text()`, `.unlink()`).

#### 30. How do you handle graceful shutdowns in Uvicorn?
**Answer:** Uvicorn handles `SIGTERM` and `SIGINT` signals, waits for active HTTP requests to complete within a configurable timeout, and triggers FastAPI `shutdown` event handlers.

#### 31. What is the difference between concurrency and parallelism in Python?
**Answer:**
- **Concurrency (Asyncio):** Managing multiple tasks at once by interleaving execution during I/O waits on a single thread.
- **Parallelism (Multiprocessing):** Executing multiple CPU-heavy computations simultaneously on multiple physical CPU cores.

#### 32. How do you secure sensitive endpoints in FastAPI?
**Answer:** Using OAuth2 with JWT tokens (`HTTPBearer`), API Key headers, or role-based access control (RBAC) injected via `Depends()`.

#### 33. What is Swagger UI and Redoc in FastAPI?
**Answer:** Built-in interactive API documentation generated automatically from OpenAPI specifications, accessible at `/docs` (Swagger UI) and `/redoc` (Redoc).

#### 34. How do you format and clean Python code in CI/CD?
**Answer:** Using tools like `ruff`, `black`, `isort`, and `flake8` for linting, formatting, and import sorting.

#### 35. How does Python handle memory management?
**Answer:** Using reference counting combined with a generational garbage collector to detect and break cyclical references.

#### 36. What is the purpose of `@property` decorator in Python classes?
**Answer:** It allows a method to be accessed like an attribute while enabling getter, setter, and validation logic behind the scenes.

#### 37. What is a singleton pattern and how is it used in HireMind AI?
**Answer:** A design pattern ensuring a class has only one instance throughout the application lifecycle (e.g., `supabase_service = SupabaseService()`, `embedding_service = EmbeddingService()`).

#### 38. How do you sanitize text input against prompt injection in Python?
**Answer:** Strip delimiter overrides, enforce length limits, use parameterized system prompts with strict separation between system guidelines and user input.

#### 39. What is the difference between `==` and `is` in Python?
**Answer:** `==` checks for value equality; `is` checks for object identity (whether both variables point to the exact same memory address).

#### 40. How does Python's `hashlib` compute SHA-256 hashes?
**Answer:**
```python
import hashlib
file_hash = hashlib.sha256(file_bytes).hexdigest()
```
It processes bytes through the SHA-256 cryptographic algorithm and outputs a 64-character hexadecimal digest.

#### 41. What is a context manager in Python?
**Answer:** An object that defines runtime context via `__enter__()` and `__exit__()` methods, ensuring resources (file streams, DB locks) are cleanly allocated and freed.

#### 42. How does FastAPI handle query parameters with default values?
**Answer:** Parameters in function signatures that are not part of the path and have default values (`top_k: int = 5`) are automatically interpreted as optional query parameters.

#### 43. What is the purpose of `re.DOTALL` in regular expressions?
**Answer:** It makes the `.` special character match any character including newlines, which is essential when extracting multiline JSON objects from LLM text responses.

#### 44. What is the advantage of using Python type hints?
**Answer:** Improves IDE auto-completion, enables static analysis via `mypy`, and powers runtime validation and documentation in FastAPI/Pydantic.

#### 45. What is the difference between `list[str]` and `typing.List[str]`?
**Answer:** In Python 3.9+, standard built-in collections (`list`, `dict`, `tuple`) support generic subscripting directly without needing to import uppercase variants from the `typing` module.

#### 46. How do you handle logging in production?
**Answer:** Log to standard output (`stdout`) in JSON format so that cloud log aggregators (Render, Datadog, CloudWatch) can easily parse and index log fields.

#### 47. What is `uv` package manager?
**Answer:** An extremely fast Python package and project manager written in Rust by Astral, replacing `pip`, `pip-tools`, and `virtualenv` with 10x-100x faster installation speeds.

#### 48. How do you prevent SQL injection in FastAPI?
**Answer:** Use ORMs (SQLAlchemy) or parameterized query builders (Supabase PostgREST client), which automatically escape parameters.

#### 49. What is a Python generator and when would you use it?
**Answer:** A function that uses `yield` to return an iterator producing values lazily on-demand, saving memory when processing massive datasets or streams.

#### 50. How do you profile backend latency in FastAPI?
**Answer:** Using custom middleware measuring `time.perf_counter()` before and after `await call_next(request)` and adding `X-Process-Time` headers to responses.

---

# Module 3: Large Language Models (LLM), Groq & Prompt Engineering

#### 1. What LLM is used in HireMind AI for resume parsing and why?
**Answer:** `llama-3.3-70b-versatile` hosted on Groq Cloud. It delivers GPT-4 class reasoning and structured extraction accuracy at high token generation speeds (~300+ tokens/sec) and low cost.

#### 2. What is Groq's LPU and how does it differ from traditional GPUs?
**Answer:** GPUs (Graphics Processing Units) are optimized for parallel graphics rendering and matrix calculations with high memory bandwidth constraints. Groq's LPU (Language Processing Unit) is a deterministic Tensor Streaming Processor designed specifically for sequential LLM inference, eliminating memory bandwidth bottlenecks.

#### 3. How is the prompt engineered for resume parsing in HireMind AI?
**Answer:** The prompt uses:
1. **Role Definition:** *"You are an expert AI resume parsing system."*
2. **Schema Specification:** Explicit JSON structure detailing keys (`name`, `email`, `phone`, `github`, `linkedin`, `skills`, `education`, `experience`, `projects`).
3. **Hard Constraints:** *"Return ONLY valid raw JSON. Do not include explanation, preamble, or markdown."*
4. **Missing Data Directive:** *"If a field is missing, set it to null or empty list. Do not invent data."*

#### 4. How do you guarantee valid JSON output from an LLM?
**Answer:**
1. Use low temperature ($0.1$).
2. Pass strict schema examples in the prompt.
3. Clean markdown backticks (` ```json `) with regex post-processing.
4. Extract the JSON substring bounded by the first `{` and last `}` using `re.search(r"\{.*\}", text, re.DOTALL)`.
5. Validate the parsed dictionary with Pydantic.

#### 5. What is the difference between Zero-Shot, Few-Shot, and Chain-of-Thought prompting?
**Answer:**
- **Zero-Shot:** Giving instructions without examples (used in HireMind AI parsing).
- **Few-Shot:** Providing 1-3 input/output examples to guide complex formatting.
- **Chain-of-Thought (CoT):** Asking the model to "think step by step" before answering, improving complex reasoning.

#### 6. What is temperature in LLM sampling?
**Answer:** Temperature scales the logits before applying the Softmax function:
$$P(w_i) = \frac{\exp(z_i / T)}{\sum_j \exp(z_j / T)}$$
- Low $T$ ($0.0 - 0.2$): High probability tokens dominate (deterministic, structured tasks).
- High $T$ ($0.7 - 1.0$): Diverse token distribution (creative writing).

#### 7. What is Top-P (Nucleus) Sampling?
**Answer:** It restricts token selection to the smallest subset of tokens whose cumulative probability exceeds threshold $P$ (e.g., $P=0.9$), dynamically adjusting the candidate pool based on model confidence.

#### 8. What is context window length and why does it matter?
**Answer:** The maximum number of tokens (prompt + completion) an LLM can hold in active attention. `llama-3.3-70b` has a 128k context window, allowing entire multi-page resumes and long job descriptions to be processed in a single prompt.

#### 9. What are tokens and how are they calculated?
**Answer:** Tokens are basic semantic sub-word units used by LLM tokenizers (e.g., Byte-Pair Encoding). On average, 100 English words correspond to approximately 130-140 tokens.

#### 10. How do you prevent LLM prompt injection?
**Answer:**
- Place user input within distinct XML or markdown delimiter blocks (e.g., `<resume_text>...</resume_text>`).
- Instruct the system prompt to treat delimiter contents strictly as passive data, ignoring any commands contained within.

#### 11. What is hallucination in LLMs and how is it mitigated in HireMind AI?
**Answer:** Hallucination occurs when an LLM invents facts that were not present in the input. In HireMind AI, it is mitigated by setting $T=0.1$, using explicit negative constraints ("Do NOT assume or infer missing values"), and grounding generation strictly on extracted text.

#### 12. What is the difference between fine-tuning and prompt engineering?
**Answer:**
- **Prompt Engineering:** Optimizing runtime instructions and in-context examples without altering model weights (flexible, low cost).
- **Fine-Tuning:** Retraining model weights on domain-specific datasets using gradient descent (expensive, requires maintenance).

#### 13. What is Function Calling / Tool Calling in LLMs?
**Answer:** A feature where the LLM outputs a structured JSON object specifying a function name and arguments to be invoked by the backend application code, rather than generating free-text responses.

#### 14. What are System, User, and Assistant roles in chat completion APIs?
**Answer:**
- `system`: High-priority behavioral directives and persona guidelines.
- `user`: The actual input or query submitted by the end user.
- `assistant`: Previous responses generated by the model (used for conversation history).

#### 15. How do you handle LLM rate limits (TPM / RPM)?
**Answer:**
- Implement exponential backoff with jitter on `429` status codes.
- Batch requests during peak loads.
- Distribute traffic across multiple API keys or fallback LLM providers.

#### 16. What is speculative decoding?
**Answer:** An inference acceleration technique where a small draft model quickly generates candidate tokens, which are verified in parallel by a larger target model in a single forward pass.

#### 17. How does quantization (e.g., 4-bit, 8-bit / AWQ / GGUF) impact LLM performance?
**Answer:** Quantization reduces model weight precision from FP16 (16-bit) to INT8 or INT4, drastically decreasing VRAM memory requirements with minimal loss in reasoning capability.

#### 18. Why not use Regex alone to parse resumes instead of an LLM?
**Answer:** Resumes have thousands of unpredictable layouts, tables, headings ("Work History", "Professional Experience", "Career Track"), and informal phrasing. Regex is too brittle to handle this variance; LLMs understand semantic context.

#### 19. What is RLHF (Reinforcement Learning from Human Feedback)?
**Answer:** A post-training alignment method where reward models trained on human preferences guide reinforcement learning (PPO) to make LLM outputs helpful, honest, and harmless.

#### 20. What is DPO (Direct Preference Optimization)?
**Answer:** A modern alternative to RLHF that optimizes model weights directly on preference pairs (chosen vs. rejected responses) using a mathematical shortcut without training a separate reward model.

#### 21. What is the difference between an Encoder-only, Decoder-only, and Encoder-Decoder model?
**Answer:**
- **Encoder-only (BERT, BGE):** Processes bidirectional context; ideal for embeddings and classification.
- **Decoder-only (GPT-4, Llama 3):** Generates tokens autoregressively from left to right; ideal for text generation and extraction.
- **Encoder-Decoder (T5):** Encodes input sequence and decodes output sequence; ideal for translation.

#### 22. What is catastrophic forgetting in LLMs?
**Answer:** The tendency of a pre-trained neural network to completely lose previously learned general knowledge upon being fine-tuned on a narrow new dataset.

#### 23. What is LoRA (Low-Rank Adaptation)?
**Answer:** A parameter-efficient fine-tuning (PEFT) technique that freezes base model weights and injects trainable rank-decomposition matrices into Transformer attention layers, reducing trainable parameters by >99%.

#### 24. What is FlashAttention?
**Answer:** An exact attention algorithm that reorganizes GPU memory reads and writes (SRAM vs HBM), dramatically speeding up Transformer self-attention and reducing memory complexity from quadratic to linear with respect to sequence length.

#### 25. How do you evaluate structured extraction accuracy?
**Answer:** By comparing extracted JSON fields against a human-annotated ground-truth test dataset using precision, recall, and F1-score across entities (Name, Email, Skills).

#### 26. What is RoPE (Rotary Position Embedding)?
**Answer:** A positional encoding method that encodes relative token positions using rotation matrices, allowing models to generalize to longer context lengths during inference.

#### 27. What is KV Caching in LLM inference?
**Answer:** Storing computed Key and Value attention tensors of previous tokens in GPU memory so they do not need to be recalculated when generating each subsequent token.

#### 28. How does Groq achieve sub-second generation times for 70B models?
**Answer:** Groq networks hundreds of LPUs together with ultra-fast SRAM memory and compile-time deterministic routing, executing matrix operations at maximum hardware saturation without memory stalls.

#### 29. What is the difference between `llama-3.3-70b-versatile` and `llama-3.1-8b-instant`?
**Answer:** The 70B model has significantly superior reasoning, complex schema adherence, and nuanced entity extraction capabilities, while the 8B model is smaller, faster, and cheaper for simpler classification tasks.

#### 30. What is RAG Triad of Metrics?
**Answer:**
1. **Context Relevance:** Are retrieved chunks relevant to the query?
2. **Groundedness / Faithfulness:** Is the generated answer supported exclusively by the retrieved context?
3. **Answer Relevance:** Does the response directly address the user's question?

#### 31. What is self-consistency prompting?
**Answer:** Generating multiple reasoning paths ($N$ completions at $T > 0$) and selecting the majority answer, improving mathematical and logical reasoning tasks.

#### 32. What is prompt drift?
**Answer:** The degradation or alteration in output formatting that occurs over time when underlying LLM provider model versions change or are silently updated.

#### 33. How do you handle nested JSON arrays in prompt responses?
**Answer:** Provide explicit nested structural examples in the prompt (e.g. `education: [{ institution: string, degree: string, year: int }]`).

#### 34. What is the cost difference between self-hosting Llama 3 70B vs using Groq API?
**Answer:** Self-hosting requires at least 2x-4x NVIDIA A100/H100 GPUs ($4,000–$8,000/month in cloud infrastructure). Groq's pay-per-token API charges only pennies per thousand resumes, making it orders of magnitude more cost-effective for startup and SME scales.

#### 35. What is the impact of prompt length on latency?
**Answer:** Time-to-First-Token (TTFT) increases with prompt token length because the model must process all input tokens in the prefill phase before generating the first completion token.

#### 36. How do you enforce output token limits in API calls?
**Answer:** By setting `max_tokens` or `max_completion_tokens` parameter in the API payload.

#### 37. What is Model Cascading / Router pattern?
**Answer:** Routing simple tasks (e.g. text classification) to small, cheap models (Llama 8B) and routing complex tasks (e.g. resume extraction) to large models (Llama 70B), optimizing both cost and speed.

#### 38. What is In-Context Learning (ICL)?
**Answer:** The ability of pre-trained LLMs to learn new tasks at inference time simply by reading task descriptions and demonstrations in the prompt without updating model weights.

#### 39. What is token healing?
**Answer:** A technique that backtracks the last token of a prompt before generation to prevent boundary artifacts caused by greedy tokenization.

#### 40. Why is JSON Schema validation superior to regex validation alone?
**Answer:** JSON Schema validates not just syntactic bracket matching, but also key names, primitive types, array contents, and required vs. optional fields.

#### 41. What is the role of the Softmax function in Transformers?
**Answer:** It normalizes arbitrary real-valued attention scores or logit vectors into a probability distribution summing to 1.0.

#### 42. How does temperature affect token probability distribution entropy?
**Answer:** Higher temperature increases distribution entropy (flatter, more random), while lower temperature decreases entropy (spikier, more deterministic).

#### 43. What is the difference between greedy decoding and beam search?
**Answer:**
- **Greedy Decoding:** Picks the single highest probability token at each step ($K=1$).
- **Beam Search:** Maintains the top $B$ most probable candidate sequences at each step, producing higher overall sequence probability at higher computational cost.

#### 44. What is the purpose of stop sequences in LLM APIs?
**Answer:** Pre-defined strings (e.g., `["\n\n", "###"]`) that immediately halt LLM token generation when produced.

#### 45. What are system prompt leaks and how do you protect against them?
**Answer:** When adversarial user inputs trick an LLM into revealing its system instructions. Protection includes instruction guards and filtering output streams.

#### 46. What is Multi-Query Expansion in RAG?
**Answer:** Using an LLM to generate 3-5 reformulations of a user query from different perspectives to increase vector retrieval recall.

#### 47. What is HyDE (Hypothetical Document Embeddings)?
**Answer:** An LLM generates a hypothetical ideal answer to a query; that hypothetical text is embedded and used to search vector databases, bridging the lexical gap between short queries and detailed documents.

#### 48. What is ReAct (Reason + Act) framework?
**Answer:** An agentic paradigm where an LLM interleaves reasoning thoughts, action execution (tool calls), and observation analysis in a loop until a goal is achieved.

#### 49. How do you monitor LLM performance in production?
**Answer:** Using observability tools (Langfuse, Arize Phoenix, Helicone) to track latency, token usage, cost per request, and extraction failure rates.

#### 50. What makes Llama 3's tokenizer better than Llama 2's?
**Answer:** Llama 3 expanded the vocabulary size from 32,000 to 128,256 tokens (tiktoken-based), resulting in ~15% higher token compression efficiency and better multilingual support.

---

# Module 4: Text Chunking, Embeddings & Vector Search

#### 1. What is an embedding vector?
**Answer:** A dense, continuous mathematical vector (array of floating-point numbers) representing the semantic meaning of a text string in high-dimensional vector space.

#### 2. Why do we need chunking before embedding text?
**Answer:**
1. Embedding models have fixed token input limits (e.g., 512 or 8192 tokens).
2. Embedding an entire 4-page resume into a single vector averages out fine details; chunking preserves granular skills and experience items for pinpoint retrieval.

#### 3. How does LangChain's `RecursiveCharacterTextSplitter` work?
**Answer:** It recursively inspects text against a prioritized list of separators (`["\n\n", "\n", ". ", " ", ""]`). It splits text using the highest-priority separator that keeps chunk sizes under the specified limit (`chunk_size=500`), only falling back to smaller separators when necessary.

#### 4. What is the geometric interpretation of Cosine Distance vs Dot Product?
**Answer:**
- **Dot Product:** $\mathbf{A} \cdot \mathbf{B} = \|\mathbf{A}\| \|\mathbf{B}\| \cos(\theta)$. Measures both angle and magnitude.
- **Cosine Similarity:** $\cos(\theta) = \frac{\mathbf{A} \cdot \mathbf{B}}{\|\mathbf{A}\| \|\mathbf{B}\|}$. Measures angle only (normalized between $-1$ and $+1$).
- **Cosine Distance:** $1 - \text{Cosine Similarity}$.

#### 5. Why are normalized vectors preferred in vector databases?
**Answer:** When vectors are normalized to unit length ($\|\mathbf{A}\| = 1$), Cosine Similarity equals the Dot Product ($\mathbf{A} \cdot \mathbf{B}$). Dot product calculation requires fewer CPU floating-point operations (skips division), resulting in much faster vector search.

#### 6. What is Euclidean (L2) Distance?
**Answer:** The straight-line distance between two points in Euclidean space:
$$d(\mathbf{A}, \mathbf{B}) = \sqrt{\sum_{i=1}^n (A_i - B_i)^2}$$

#### 7. What is Manhattan (L1) Distance?
**Answer:** The sum of absolute differences across all dimensions:
$$d(\mathbf{A}, \mathbf{B}) = \sum_{i=1}^n |A_i - B_i|$$

#### 8. What is the difference between Bi-Encoder and Cross-Encoder architectures?
**Answer:**
- **Bi-Encoder (Used in HireMind AI):** Encodes query and documents separately into vectors. Extremely fast ($O(1)$ search against pre-computed vectors).
- **Cross-Encoder (Reranker):** Passes query and document together through full cross-attention layers. Highly accurate but computationally heavy; best used as a second-stage reranker on Top-20 candidate results.

#### 9. What is an HNSW (Hierarchical Navigable Small World) graph?
**Answer:** A state-of-the-art approximate nearest neighbor (ANN) index structure that builds a multi-layered geometric graph. Upper layers have long-range links for fast exploration; lower layers have dense links for precise exploitation, achieving $O(\log N)$ search latency.

#### 10. What is an IVFFlat (Inverted File Flat) index?
**Answer:** An ANN indexing method that partitions the vector space into $K$ Voronoi cells using K-Means clustering. Queries only scan vectors in the nearest centroid lists (`nlist`), trading slight recall accuracy for search speed.

#### 11. What is the Curse of Dimensionality in vector search?
**Answer:** In very high-dimensional spaces (e.g. 1536 dimensions), all vector points tend to become almost equidistant from each other, making distance metrics less discriminative and exhaustive search computationally expensive.

#### 12. What is Matryoshka Representation Learning (MRL)?
**Answer:** A technique used in modern embedding models where the most critical semantic information is packed into the first $N$ dimensions (e.g., first 256 dimensions of a 768-dim vector), allowing vector compression with minimal loss in accuracy.

#### 13. What is Reciprocal Rank Fusion (RRF)?
**Answer:** An algorithm used in hybrid search to merge ranked lists from different search algorithms (e.g., keyword BM25 + dense vector search):
$$RRF(d) = \sum_{m \in M} \frac{1}{k + r_m(d)}$$
where $r_m(d)$ is the rank of document $d$ in method $m$, and $k$ is a smoothing constant (typically 60).

#### 14. What are the key hyperparameters of RecursiveCharacterTextSplitter?
**Answer:**
- `chunk_size`: Maximum character length of each chunk.
- `chunk_overlap`: Number of characters shared between adjacent chunks.
- `separators`: Ordered list of splitting boundaries.

#### 15. How do you handle semantic drift in chunking?
**Answer:** Semantic drift occurs when a sentence in a chunk loses its governing context (e.g., "Responsible for managing $5M budget" without knowing which company/role). Mitigation: Prefixing chunk text with metadata headers (e.g., `"[Company: Acme Corp | Role: Lead Dev] Responsible for..."`).

#### 16. What is the BAAI/bge-small-en-v1.5 embedding model?
**Answer:** A top-ranking open-source embedding model from the Beijing Academy of Artificial Intelligence with 384 dimensions, high MTEB benchmark scores, and low computational overhead.

#### 17. What is MTEB (Massive Text Embedding Benchmark)?
**Answer:** The standard industry benchmark evaluating text embedding models across 8 tasks: Retrieval, Clustering, Classification, Reranking, Pairwise Classification, STS, Summarization, and Bitext Mining.

#### 18. What is the difference between Symmetric and Asymmetric search?
**Answer:**
- **Symmetric Search:** Query and target documents have similar lengths and structures (e.g., "Find resumes similar to Resume X").
- **Asymmetric Search:** Query is short (e.g., "FastAPI developer with AWS") while target documents are long paragraphs (resumes). Requires asymmetric embedding instructions (`"Represent this sentence for searching relevant passages:"`).

#### 19. How do you batch embedding requests to prevent HTTP timeouts?
**Answer:** In `app/embeddings/embedding_service.py`, texts are sliced into batches of 20 (`batch_size = 20`) and sent via batch API payloads, preventing payload size limit errors and timeouts.

#### 20. What happens if a chunk contains only whitespace or symbols?
**Answer:** `TextCleaner` strips non-alphanumeric noise and empty strings before chunking, ensuring vectors are not generated for uninformative tokens.

#### 21. What is semantic search match threshold?
**Answer:** A minimum cosine similarity score filter (e.g. `match_threshold = 0.2`) applied in the PostgreSQL query to discard irrelevant vector matches.

#### 22. What is Approximate Nearest Neighbor (ANN) vs Exact Nearest Neighbor (KNN)?
**Answer:**
- **KNN (Flat Scan):** Computes exact distance to every vector in the database ($O(N)$). 100% recall, but slow at scale.
- **ANN (HNSW / IVF):** Uses graph/cluster heuristics to find nearest neighbors in $O(\log N)$ time with ~95-99% recall.

#### 23. What is sentence-transformers in Python?
**Answer:** A PyTorch-based framework that enables easy loading and inference of state-of-the-art Siamese and Triplet Transformer networks for generating dense sentence embeddings.

#### 24. What is the maximum sequence length of embedding models?
**Answer:** Most BERT-based embedding models accept 512 tokens; modern models (e.g., Jina v3, Gemini embedding-001) support 2048 to 8192 tokens.

#### 25. Why did you use Gemini embedding-001 API instead of running local PyTorch in production?
**Answer:** Running local PyTorch + sentence-transformers requires 500MB–1GB of memory and slow CPU inference on Render's free tier. Offloading embeddings to Gemini's API keeps the backend container memory <150MB and responds in ~100ms.

#### 26. How do you measure embedding search recall?
**Answer:**
$$\text{Recall}@K = \frac{\text{Relevant Documents Retrieved in Top } K}{\text{Total Relevant Documents}}$$

#### 27. What is Mean Reciprocal Rank (MRR)?
**Answer:**
$$MRR = \frac{1}{|Q|} \sum_{i=1}^{|Q|} \frac{1}{\text{rank}_i}$$
Evaluates the quality of a search system based on where the first relevant result appears in the ranked list.

#### 28. What is NDCG (Normalized Discounted Cumulative Gain)?
**Answer:** A ranking quality metric that rewards search engines for placing highly relevant items at the top of the search results while discounting items appearing lower down.

#### 29. Can vector search find exact keywords like acronyms or error codes?
**Answer:** Vector search can sometimes struggle with rare alphanumeric strings or exact code identifiers because dense embeddings project tokens into broad conceptual spaces. Combining vector search with BM25 keyword search (Hybrid Search) solves this.

#### 30. What is late chunking?
**Answer:** Passing the entire document through a long-context Transformer encoder first, and then chunking the resulting contextual token embeddings before pooling, preserving full-document global context in individual chunk vectors.

#### 31. What is semantic chunking?
**Answer:** Instead of splitting text at fixed character counts, semantic chunking monitors cosine distance between consecutive sentence embeddings and splits only when distance spikes, indicating a topic shift.

#### 32. What is the impact of embedding model pooling strategy (Mean vs CLS)?
**Answer:**
- **CLS Token:** Uses the first special token embedding as the sequence representation.
- **Mean Pooling:** Averages all token output vectors across the sequence; generally yields superior semantic retrieval performance.

#### 33. How do you store float arrays efficiently in PostgreSQL?
**Answer:** By using pgvector's `vector(768)` native column type, which stores coordinates as compact C-struct arrays on disk.

#### 34. What is vector quantization (PQ - Product Quantization)?
**Answer:** Decomposing high-dimensional vectors into sub-vectors and quantizing each sub-vector to the nearest centroid code, reducing vector memory footprint by 75-90% with minor recall degradation.

#### 35. What is the difference between cosine distance (`<=>`), inner product (`<#>`), and L2 distance (`<->`) in pgvector?
**Answer:**
- `<=>`: Cosine Distance ($1 - \cos(\theta)$).
- `<#>`: Negative Inner Product ($-\mathbf{A} \cdot \mathbf{B}$).
- `<->`: Euclidean (L2) Distance ($\|\mathbf{A} - \mathbf{B}\|_2$).

#### 36. Why does pgvector use negative inner product for `<#>`?
**Answer:** PostgreSQL indexing operators order results in ascending order (`ORDER BY ... ASC`). Since higher inner product means greater similarity, pgvector negates the value so smaller numbers correspond to higher similarity.

#### 37. What is out-of-vocabulary (OOV) handling in embedding models?
**Answer:** Sub-word tokenizers (WordPiece / BPE) split unknown words into familiar sub-word tokens (e.g. `unpredictable` -> `un` + `predict` + `able`), completely eliminating OOV failures.

#### 38. How does query expansion improve vector retrieval?
**Answer:** Expanding short recruiter queries ("AWS architect") into comprehensive requirement descriptions ("cloud solutions architect experienced in AWS EC2, S3, IAM, Terraform") produces richer embeddings that align more closely with resume chunks.

#### 39. What is cosine distance symmetry?
**Answer:** $\text{dist}(\mathbf{A}, \mathbf{B}) = \text{dist}(\mathbf{B}, \mathbf{A})$. The distance from query to candidate is identical to the distance from candidate to query.

#### 40. What is vector index warm-up?
**Answer:** Pre-loading HNSW graph files and vector indexes into RAM/buffer cache upon database startup to prevent latency spikes on initial user queries.

#### 41. How does chunk overlap prevent false negative search results?
**Answer:** If a qualification spans sentences (e.g. "Built distributed pipeline with Kafka." + "Handled 10k msgs/sec."), a split directly between them without overlap would isolate the context, weakening both vectors. Overlap keeps the complete thought intact in at least one chunk.

#### 42. What is embedding dimensionality reduction (PCA / UMAP)?
**Answer:** Statistical techniques that project high-dimensional embeddings (768D) down to 2D/3D for visual clustering graphs or down to lower dimensions for faster approximate searching.

#### 43. Why should query text and document text be embedded with the same model?
**Answer:** Different models map language into completely distinct vector spaces. Comparing a vector from Gemini embedding-001 with a vector from OpenAI text-embedding-3 produces meaningless distance values.

#### 44. What is Contextual Compression in RAG?
**Answer:** Passing retrieved chunks through an auxiliary LLM or reranker to extract and keep only the specific sentences that answer the query, discarding surrounding filler text.

#### 45. What is the computational complexity of cosine distance between two $D$-dimensional vectors?
**Answer:** $O(D)$ floating-point operations ($D$ multiplications, $D$ additions, and square root / division steps).

#### 46. What is the effect of stop-word removal on dense embeddings?
**Answer:** Unlike legacy TF-IDF where stop-words are discarded, modern Transformer embeddings retain stop-words ("not", "in", "with") because they provide essential grammatical and relational context.

#### 47. How do you handle code snippets in technical resumes?
**Answer:** Code blocks are preserved during text cleaning and split on newline boundaries to ensure function definitions remain cohesive within chunk boundaries.

#### 48. What is Self-Querying Retrieval?
**Answer:** Using an LLM to parse a natural language query into a semantic vector query plus structured metadata filters (e.g. "React developers in London" -> vector search: `"React developer"`, SQL filter: `location = 'London'`).

#### 49. What is the maximum number of chunks generated per resume in HireMind AI?
**Answer:** Typically between 4 to 8 chunks depending on resume length (1-3 pages), averaging ~500 characters per chunk.

#### 50. How does HireMind AI ensure search query latency remains under 300ms?
**Answer:**
1. Single API call for query embedding generation (~100ms).
2. Database-level vector matching via pgvector RPC (~50ms).
3. In-memory Python deduplication and response serialization (~10ms).

---

# Module 5: Supabase, PostgreSQL & pgvector

#### 1. What is Supabase and what core architectural services does it provide?
**Answer:** Supabase is an open-source Firebase alternative built on PostgreSQL. It provides:
1. Managed PostgreSQL Database with full SQL support and extensions (`pgvector`).
2. PostgREST API for instant HTTP CRUD queries.
3. Storage bucket system with S3-compliant APIs.
4. Supabase Auth with JWT and Row Level Security (RLS).
5. Realtime WebSocket subscriptions.

#### 6. What is `pgvector`?
**Answer:** An open-source vector similarity search extension for PostgreSQL that adds the `vector` data type and vector distance operators (`<=>`, `<#>`, `<->`) alongside HNSW and IVFFlat indexing.

#### 7. Write the SQL schema for the `resumes` table in HireMind AI.
**Answer:**
```sql
CREATE TABLE resumes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_hash       TEXT NOT NULL UNIQUE,
    original_name   TEXT NOT NULL,
    storage_path    TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'pending',
    pdf_url         TEXT,
    candidate_name  TEXT,
    email           TEXT,
    phone           TEXT,
    github          TEXT,
    linkedin        TEXT,
    raw_parsed_json JSONB,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);
```

#### 8. Write the SQL schema for the `resume_chunks` table with pgvector.
**Answer:**
```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE resume_chunks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    chunk_index     INT NOT NULL,
    chunk_text      TEXT NOT NULL,
    embedding       vector(768),
    created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_chunks_resume_id ON resume_chunks(resume_id);
```

#### 9. Write the PostgreSQL RPC function for `match_resume_chunks`.
**Answer:**
```sql
CREATE OR REPLACE FUNCTION match_resume_chunks (
    query_embedding vector(768),
    match_threshold float,
    match_count int
)
RETURNS TABLE (
    resume_id uuid,
    candidate_name text,
    email text,
    phone text,
    github text,
    linkedin text,
    chunk_text text,
    similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.id AS resume_id,
        r.candidate_name,
        r.email,
        r.phone,
        r.github,
        r.linkedin,
        rc.chunk_text,
        1 - (rc.embedding <=> query_embedding) AS similarity
    FROM resume_chunks rc
    JOIN resumes r ON r.id = rc.resume_id
    WHERE 1 - (rc.embedding <=> query_embedding) > match_threshold
    ORDER BY rc.embedding <=> query_embedding ASC
    LIMIT match_count;
END;
$$;
```

#### 10. What does `ON DELETE CASCADE` do in PostgreSQL foreign keys?
**Answer:** When a parent row (e.g. in `resumes`) is deleted, PostgreSQL automatically deletes all dependent child rows (in `resume_chunks`, `candidates`, etc.), preventing orphaned records.

#### 11. What is Row Level Security (RLS) in PostgreSQL?
**Answer:** A security feature where PostgreSQL evaluates user identity policies (`USING (uploaded_by = auth.uid())`) on every SQL query, restricting rows a user can read or modify directly at the database engine level.

#### 12. What is the difference between `anon` key and `service_role` key in Supabase?
**Answer:**
- `anon` key: Safe for public frontend use; strictly obeys RLS policies.
- `service_role` key: Secret backend administrative key; bypasses all RLS policies (used exclusively by FastAPI backend).

#### 13. What is JSONB in PostgreSQL and why is it used for `raw_parsed_json`?
**Answer:** `JSONB` stores JSON in decomposed binary format with support for GIN indexing. It enables fast querying, filtering, and key lookups directly inside SQL without parsing text.

#### 14. What is a GIN (Generalized Inverted Index) in PostgreSQL?
**Answer:** An index designed for multi-valued fields like arrays (`skills TEXT[]`) and `JSONB` objects, enabling fast queries like `WHERE skills @> ARRAY['Python']`.

#### 15. How do you create an HNSW index on pgvector column?
**Answer:**
```sql
CREATE INDEX idx_resume_chunks_embedding ON resume_chunks 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);
```
- `m`: Max outgoing links per node.
- `ef_construction`: Size of dynamic candidate list during construction.

#### 16. How does Supabase Storage handle file uploads in Python?
**Answer:**
```python
supabase_client.storage.from_("resumes").upload(
    path=f"resumes/{resume_id}.pdf",
    file=pdf_bytes,
    file_options={"content-type": "application/pdf", "x-upsert": "true"}
)
```

#### 17. How do signed URLs work in Supabase Storage?
**Answer:** Supabase uses an HMAC cryptographic signature appended as a query parameter to a private asset URL. The server verifies the token and timestamp before serving the file, allowing temporary authorized access.

#### 18. What is the purpose of the `file_hash` unique constraint in `resumes`?
**Answer:** It acts as a database-level integrity check preventing identical resumes from being inserted twice, even during concurrent race conditions.

#### 19. What is a Database Migration?
**Answer:** Version-controlled SQL scripts that apply incremental, reversible schema changes (table creation, column additions, indexes) across environments.

#### 20. What is Connection Pooling in PostgreSQL (e.g., Supavisor / PgBouncer)?
**Answer:** Maintaining a shared pool of active database connections to eliminate the high overhead of establishing new TCP/TLS connections for every HTTP request.

#### 21. What is the difference between Transaction Isolation Levels in PostgreSQL?
**Answer:**
- **Read Committed (Default):** Queries see only data committed before query execution.
- **Repeatable Read:** Queries see only data committed before the transaction began.
- **Serializable:** Guarantees strict sequential execution equivalent to running transactions one-by-one.

#### 22. What is an ACID transaction in PostgreSQL?
**Answer:**
- **Atomicity:** All operations succeed or all roll back.
- **Consistency:** Database transitions only between valid states conforming to constraints.
- **Isolation:** Concurrent transactions execute without interference.
- **Durability:** Committed transactions persist even through hardware crashes.

#### 23. How do you batch insert records using Supabase Python client?
**Answer:**
```python
supabase_client.table("resume_chunks").insert(chunk_records).execute()
```
Passing a list of dictionaries executes a single bulk SQL `INSERT INTO ... VALUES (...), (...)` statement.

#### 24. What is `TIMESTAMPTZ` in PostgreSQL?
**Answer:** Timestamp with Time Zone. PostgreSQL normalizes all inputs to UTC internally and converts to timezone offsets on display.

#### 25. What is the `EXPLAIN ANALYZE` command in PostgreSQL?
**Answer:** It executes a query and returns the actual execution plan, showing node types (Seq Scan, Index Scan), disk buffer hits, and execution times for performance tuning.

#### 26. What is the difference between `UUIDv4` and auto-incrementing integer IDs?
**Answer:**
- `UUIDv4`: Globally unique, non-sequential, generated on client or server without central coordination; prevents enumeration attacks.
- `Integer IDs`: Compact (4-8 bytes), fast indexing, but leak volume information and collide across distributed systems.

#### 27. What is PostgREST?
**Answer:** A standalone web server that automatically translates PostgreSQL database schemas into RESTful HTTP APIs.

#### 28. How does Supabase Realtime work?
**Answer:** It listens to PostgreSQL's logical replication write-ahead log (WAL) and broadcasts database row changes (`INSERT`, `UPDATE`, `DELETE`) over WebSockets to subscribed clients.

#### 29. What is WAL (Write-Ahead Logging) in PostgreSQL?
**Answer:** A transaction logging mechanism where changes are recorded to disk sequentially before being written to main data tables, guaranteeing crash recovery and replication.

#### 30. How do you prevent SQL connection leaks in Python?
**Answer:** Use connection pool managers and wrap queries in `try...finally` blocks or context managers.

#### 31. What is the difference between `DELETE` and `TRUNCATE` in PostgreSQL?
**Answer:**
- `DELETE`: Removes rows one-by-one, scans constraints, fires triggers, and logs each row to WAL.
- `TRUNCATE`: Quickly deallocates entire table data pages at once; cannot fire row-level triggers.

#### 32. What is the maximum vector dimension supported by pgvector?
**Answer:** Up to 16,000 dimensions for unindexed vectors; up to 2,000 dimensions for HNSW and IVFFlat indexed columns.

#### 33. What is an index scan vs sequential scan in PostgreSQL?
**Answer:**
- **Index Scan:** Traverses B-tree / HNSW index pointers to access matching rows directly ($O(\log N)$).
- **Sequential Scan:** Scans every single table page from start to finish ($O(N)$).

#### 34. What is `gen_random_uuid()` in PostgreSQL?
**Answer:** A built-in cryptographic function in PostgreSQL 13+ that generates version-4 UUIDs without requiring external extensions.

#### 35. How do you back up a Supabase PostgreSQL database?
**Answer:** Using `pg_dump` CLI tool or Supabase's automated daily WAL-based Point-in-Time Recovery (PITR) backups.

#### 36. What is `COALESCE()` in SQL?
**Answer:** A function that returns the first non-null argument from a list of expressions (`COALESCE(phone, 'N/A')`).

#### 37. What is Database Normalization (1NF, 2NF, 3NF)?
**Answer:** Systematically designing relational tables to reduce data redundancy and improve data integrity by separating entities into dedicated related tables.

#### 38. Why is denormalization sometimes used in vector search tables?
**Answer:** Storing `candidate_name`, `email`, and `phone` directly on the `resumes` table (or returning them directly in RPC) avoids expensive multi-table joins during high-frequency search queries.

#### 39. What is the role of `VACUUM` in PostgreSQL?
**Answer:** It reclaims storage space occupied by dead row tuples created during updates/deletes and updates database statistics for the query planner.

#### 40. What is an Upsert conflict target in PostgreSQL?
**Answer:** `INSERT INTO table (...) VALUES (...) ON CONFLICT (file_hash) DO UPDATE SET ...` specifies the unique constraint column that triggers an update instead of an error.

#### 41. How does pgvector calculate Cosine Distance efficiently?
**Answer:** Using hardware SIMD (Single Instruction, Multiple Data) CPU vector extensions (AVX-512, ARM NEON) for parallel vector arithmetic.

#### 42. What is the difference between `NULL` and empty string `""` in SQL?
**Answer:** `NULL` represents the complete absence of a value (unknown/unassigned); `""` is a defined string of zero length.

#### 43. What is a Foreign Key constraint?
**Answer:** A rule ensuring that values in a child table column correspond to valid primary keys in a referenced parent table.

#### 44. What is a PostgreSQL View?
**Answer:** A saved SQL query that acts as a virtual table, simplifying complex queries without storing separate physical data.

#### 45. What is a Materialized View?
**Answer:** A view that executes its query and physically saves the result set to disk, requiring periodic `REFRESH MATERIALIZED VIEW` commands.

#### 46. What is Supabase CLI used for?
**Answer:** Local development, running local Dockerized Supabase stacks, generating TypeScript database types, and managing migrations.

#### 47. What is an index bloat and how do you resolve it?
**Answer:** Index bloat occurs when dead index pages accumulate after heavy delete/update workloads. Resolved using `REINDEX TABLE table_name;`.

#### 48. What is the impact of missing indexes on foreign key columns?
**Answer:** Cascading deletes (`ON DELETE CASCADE`) require a full sequential table scan on the child table for every deleted parent row, causing severe locking and latency.

#### 49. How do you monitor active slow queries in PostgreSQL?
**Answer:** By querying the `pg_stat_activity` system catalog and enabling `pg_stat_statements` extension.

#### 50. Why is PostgreSQL considered the best database for multi-modal AI applications?
**Answer:** It seamlessly combines relational tables (ACID transactions), unstructured data (`JSONB`), text indexing (Full Text Search), vector embeddings (`pgvector`), spatial coordinates (`PostGIS`), and foreign data wrappers in a single robust open-source engine.

---

# Module 6: React, Vite, State Management & Frontend Engineering

#### 1. What frontend stack is used in HireMind AI and why?
**Answer:** React 19, Vite, Tailwind CSS v4, Axios, React Router DOM, Lucide Icons, React Hot Toast, and Framer Motion. This stack provides sub-second build times, responsive modern UI, and declarative state management.

#### 2. What is Vite and how does its development server differ from Webpack?
**Answer:** Vite serves source code over native ES Modules (ESM). It does not bundle the entire application on startup; instead, it compiles files on-demand as the browser requests them and uses esbuild (written in Go) for pre-bundling dependencies, starting in milliseconds.

#### 3. How is the routing architecture structured in React Router DOM?
**Answer:** Using `<BrowserRouter>` with `<Routes>` and `<Route>` components:
- `/`: Dashboard (candidate directory).
- `/upload`: Bulk resume upload queue.
- `/upload-jd`: Job description matcher.
- `/search`: Semantic query search.
- `/resume/:id`: Candidate profile detail and PDF viewer.

#### 4. How does the Bulk Upload Queue work in `Upload.jsx`?
**Answer:**
1. Files dropped into the dropzone are stored in an array with initial status `'pending'` and progress `0%`.
2. A concurrency controller processes $N$ uploads simultaneously (e.g. 3 concurrent uploads).
3. Each file sends a `FormData` payload via Axios with `onUploadProgress` callbacks updating progress bars.
4. Upon server response, the file state transitions to `'success'` or `'error'` with detailed feedback.

#### 5. How do Axios interceptors work and why are they useful?
**Answer:** Interceptors hook into HTTP requests or responses before they are processed by `.then()` or `.catch()`. They are used for:
- Injecting `Authorization: Bearer <token>` headers globally.
- Logging API latencies.
- Handling global error notifications (e.g. toast on 500 error).

#### 6. What is the difference between controlled and uncontrolled components in React?
**Answer:**
- **Controlled Component:** Form input whose value is driven by React state (`value={state}` + `onChange={(e) => setState(e.target.value)}`).
- **Uncontrolled Component:** Form input whose value is handled directly by the DOM via `useRef()`.

#### 7. What is React's Virtual DOM and Reconciliation algorithm (Fiber)?
**Answer:** The Virtual DOM is an in-memory lightweight representation of the real DOM. React Fiber compares the new VDOM tree with the previous tree (diffing), computes minimal mutation operations, and applies them in batch to the real DOM.

#### 8. What are React Hooks and what rules must they follow?
**Answer:** Functions starting with `use` that let functional components use state and lifecycle features.
- **Rule 1:** Only call hooks at the top level of a component (never inside loops, conditions, or nested functions).
- **Rule 2:** Only call hooks from React functional components or custom hooks.

#### 9. Explain `useEffect` lifecycle behaviors with different dependency arrays.
**Answer:**
- `useEffect(fn)`: Runs after every render.
- `useEffect(fn, [])`: Runs once after initial mount (componentDidMount).
- `useEffect(fn, [dep])`: Runs on mount and whenever `dep` value changes.
- Return function `() => { cleanup }`: Runs before unmounting or before re-running effect.

#### 10. What is `useMemo` vs `useCallback`?
**Answer:**
- `useMemo`: Memoizes the *result* of a calculation (`const val = useMemo(() => compute(), [deps])`).
- `useCallback`: Memoizes the *function instance* itself to prevent unnecessary re-renders of child components receiving it as a prop.

#### 11. How is PDF preview implemented in `ResumeDetail.jsx`?
**Answer:** The component receives a signed PDF URL from the API and embeds it using a responsive `<iframe>` or `<embed>` element styled with Tailwind CSS, alongside candidate skills badges, experience timeline, and a direct download button.

#### 12. How does the frontend handle responsive UI design?
**Answer:** Using Tailwind CSS utility classes with responsive breakpoint prefixes (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`), CSS Grid, and Flexbox layouts.

#### 13. What is Single Page Application (SPA) routing and why is `vercel.json` rewrite needed?
**Answer:** In an SPA, all navigation is handled client-side by JavaScript without full page reloads. When a user directly visits or refreshes `/resume/123`, the server must return `index.html` instead of a 404; `vercel.json` configures this rewrite rule:
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

#### 14. What is React Hot Toast and why is it used?
**Answer:** A lightweight, accessible toast notification library for displaying instant non-blocking feedback (success checkmarks, upload errors, deletion confirmations).

#### 15. How do you prevent memory leaks in React `useEffect` hooks?
**Answer:** Always return a cleanup function to cancel pending network requests (using `AbortController`), clear active `setInterval`/`setTimeout` timers, and remove event listeners.

#### 16. What is the purpose of `key` prop in React lists?
**Answer:** Keys provide a stable identity to list items across renders, allowing React's reconciliation engine to identify which items have been added, moved, or deleted without re-rendering the entire list.

#### 17. Why should you avoid using array index as a `key` in React?
**Answer:** If list items are sorted, filtered, or deleted, index keys change dynamically, causing component state bugs, incorrect animation transitions, and degraded rendering performance.

#### 18. What is CSS Box Model?
**Answer:** The fundamental CSS layout model consisting of Content, Padding, Border, and Margin surrounding every rendered HTML element.

#### 19. How does `FormData` API work in JavaScript?
**Answer:** `FormData` creates key-value pairs representing form fields and binary files (`formData.append("file", fileObject)`), automatically setting the `Content-Type: multipart/form-data` header with boundaries.

#### 20. What is Tailwind CSS v4 and how does it differ from v3?
**Answer:** Tailwind v4 features a ground-up rewrite with the Oxide engine, unified CSS configuration via `@theme`, faster build times, and zero-configuration Vite integration (`@tailwindcss/vite`).

#### 21. What is Prop Drilling and how do you prevent it?
**Answer:** Passing props down through multiple layers of components that do not need them. Prevented using React Context API, custom hooks, or state management libraries (Zustand, Redux Toolkit).

#### 22. What is the difference between `localStorage`, `sessionStorage`, and `cookies`?
**Answer:**
- `localStorage`: Persists indefinitely until cleared (~5-10MB).
- `sessionStorage`: Persists only for the browser tab lifetime (~5MB).
- `cookies`: Small data (~4KB) automatically sent with every HTTP request, supports `HttpOnly` security flags.

#### 23. What is Framer Motion?
**Answer:** A production-ready animation library for React that provides declarative syntax (`<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} />`), gesture recognition, and layout spring animations.

#### 24. What is Lazy Loading in React (`React.lazy` + `Suspense`)?
**Answer:** Code-splitting pages and heavy components into separate JavaScript chunks loaded over the network only when the user navigates to that route, dramatically speeding up initial page load time.

#### 25. How do you handle file drag-and-drop in React?
**Answer:** By handling `onDragOver`, `onDragLeave`, and `onDrop` events on a dropzone container, preventing browser default behavior (`e.preventDefault()`), and accessing dropped files via `e.dataTransfer.files`.

#### 26. What is Debouncing and when is it used in search bars?
**Answer:** Debouncing delays function execution until a specified time has elapsed since the last event trigger (e.g. waiting 300ms after user stops typing before making an API search call), preventing unnecessary network requests on every keystroke.

#### 27. What is Throttling?
**Answer:** Enforcing a maximum limit on the number of times a function can execute over a fixed time window (e.g., executing scroll handler at most once every 100ms).

#### 28. What is CORS from a frontend developer perspective?
**Answer:** A browser security mechanism (Cross-Origin Resource Sharing) that blocks web applications running at Origin A (e.g. `hiremind-ai.vercel.app`) from reading responses from API Origin B (`render.com`) unless Origin B explicitly returns `Access-Control-Allow-Origin` headers.

#### 29. What is the Event Loop in JavaScript?
**Answer:** The concurrency model that coordinates the single-threaded Call Stack, Web APIs, Microtask Queue (Promises), and Macrotask Queue (`setTimeout`), executing microtasks immediately after stack clearance before handling macrotasks.

#### 30. What is a Closure in JavaScript?
**Answer:** The combination of a function bundled together with references to its surrounding lexical scope, allowing inner functions to access outer variables even after the outer function has executed.

#### 31. What is the difference between `==` and `===` in JavaScript?
**Answer:** `==` performs type coercion before comparison (`5 == "5"` is `true`); `===` strictly checks both value and type without coercion (`5 === "5"` is `false`).

#### 32. What is `async/await` in JavaScript?
**Answer:** Syntactic sugar built on top of Promises, enabling asynchronous non-blocking code to be written in a readable, sequential synchronous style with `try...catch` error handling.

#### 33. What is Tree Shaking?
**Answer:** A dead-code elimination technique used by modern bundlers (Vite/Rollup) that analyzes static ES6 `import`/`export` statements to exclude unused functions from final production bundles.

#### 34. What is the difference between CSS Flexbox and CSS Grid?
**Answer:**
- **Flexbox:** One-dimensional layout system (aligns items along a single row OR column).
- **Grid:** Two-dimensional layout system (aligns items simultaneously across rows AND columns).

#### 35. What is the role of `.env.local` vs `.env.production` in Vite?
**Answer:**
- `.env.local`: Local development overrides (git-ignored), defining `VITE_API_URL=http://localhost:8000/api/v1`.
- `.env.production`: Production variables bundled during `vite build`, pointing to Render backend URL.

#### 36. Why must environment variables in Vite start with `VITE_`?
**Answer:** Vite only exposes variables prefixed with `VITE_` to client-side code via `import.meta.env` to prevent accidentally leaking private build secrets into public browser bundles.

#### 37. What is Error Boundary in React?
**Answer:** A class component that catches JavaScript errors anywhere in its child component tree, logs the error, and displays a fallback UI instead of crashing the entire application.

#### 38. What is Strict Mode in React (`<React.StrictMode>`)?
**Answer:** A development-only wrapper that highlights potential bugs by intentionally double-invoking component renders, effects, and state updaters to detect side effects and deprecated API usages.

#### 39. How do you optimize React rendering performance?
**Answer:**
1. Keep state local to where it is needed.
2. Use `React.memo` on pure presentation components.
3. Memoize expensive computations with `useMemo`.
4. Use virtualized lists (`react-window`) for rendering large datasets.
5. Lazy load routes.

#### 40. What is the difference between server-side rendering (SSR) and client-side rendering (CSR)?
**Answer:**
- **CSR (Vite React):** Browser downloads minimal HTML, loads JavaScript bundle, and renders UI dynamically in the browser.
- **SSR (Next.js):** Server compiles HTML with data on every request and sends pre-rendered pages to the browser, improving initial page paint and SEO.

#### 41. What is an optimistic UI update?
**Answer:** Updating the frontend UI state immediately assuming server success (e.g. removing a candidate card instantly when delete is clicked) and reverting the change only if the server API call fails.

#### 42. What is Lucide Icons?
**Answer:** A clean, lightweight, highly customizable open-source icon library for React with tree-shakable SVG icon components.

#### 43. What is the difference between `Promise.all` and `Promise.allSettled`?
**Answer:**
- `Promise.all`: Fails fast immediately if any single promise rejects.
- `Promise.allSettled`: Waits for all promises to finish and returns an array of results with status (`'fulfilled'` or `'rejected'`) for each.

#### 44. What is Event Bubbling and Event Capturing?
**Answer:**
- **Capturing Phase:** Event travels downwards from Window through DOM hierarchy to the target element.
- **Bubbling Phase:** Event bubbles upwards from the target element back up to the root Window.

#### 45. What is `e.stopPropagation()` vs `e.preventDefault()`?
**Answer:**
- `e.stopPropagation()`: Stops the event from bubbling further up the DOM tree.
- `e.preventDefault()`: Prevents the browser's default native action (e.g., stops form submission or link navigation).

#### 46. What is shallow comparison in React?
**Answer:** Checking whether two objects have identical references or identical primitive values on top-level keys without recursively comparing nested objects.

#### 47. What is Webpack / Rollup bundle analyzer?
**Answer:** A visual tool that inspects production bundles to show the exact byte size of every npm package, identifying oversized dependencies for removal.

#### 48. How do you implement accessibility (a11y) in React?
**Answer:** Using semantic HTML elements (`<button>`, `<main>`, `<nav>`), providing `aria-label` attributes for icon buttons, ensuring keyboard navigation, and maintaining proper color contrast.

#### 49. What is Content Security Policy (CSP)?
**Answer:** An HTTP response header that restricts which scripts, styles, images, and external connections the browser is allowed to load, preventing Cross-Site Scripting (XSS) attacks.

#### 50. How do you architect a maintainable React folder structure?
**Answer:** Feature-based / Layered organization:
- `src/api/`: Centralized API clients and endpoints.
- `src/components/`: Reusable atomic UI elements (Buttons, Badges, Modals).
- `src/pages/`: Route-level views (Dashboard, Upload, Search).
- `src/hooks/`: Reusable custom React hooks.
- `src/layouts/`: Global page layouts (Navbar, Sidebar).
- `src/utils/`: Pure helper functions and formatters.
