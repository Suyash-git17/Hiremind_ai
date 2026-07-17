# HireMind AI — Supabase Database Architecture

## Overview

This plan migrates HireMind AI from **local flat-file storage** (JSON files + local PDFs) to a
fully **cloud-native architecture** using Supabase (PostgreSQL + Storage + Auth + Realtime).
Qdrant remains as the dedicated vector store for semantic search.

---

## System Architecture Diagram

```mermaid
graph TD
    FE["React Frontend (Vite)"]
    BE["FastAPI Backend"]
    SUP["Supabase PostgreSQL"]
    STO["Supabase Storage\n(PDF Bucket)"]
    QDR["Qdrant Vector DB\n(Embeddings)"]
    GROQ["Groq LLM\n(llama-3.3-70b)"]
    AUTH["Supabase Auth"]

    FE -->|REST API| BE
    BE -->|INSERT / SELECT / DELETE| SUP
    BE -->|Upload / Download PDF| STO
    BE -->|Store / Query Vectors| QDR
    BE -->|Parse Resume Text| GROQ
    FE -->|Login / Signup| AUTH
    AUTH -->|JWT Token| FE
    FE -->|JWT verifies user| BE
```

---

## Database Tables

### 1. `resumes` — Core Resume Registry

> The master table. Every uploaded PDF gets exactly one row here.

```sql
CREATE TABLE resumes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_hash       TEXT NOT NULL UNIQUE,        -- SHA-256, prevents duplicate uploads
    original_name   TEXT NOT NULL,               -- original filename from user
    storage_path    TEXT NOT NULL,               -- Supabase Storage path: resumes/{id}.pdf
    status          TEXT NOT NULL DEFAULT 'pending',
                    -- 'pending' | 'processing' | 'indexed' | 'failed'
    uploaded_by     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);
```

---

### 2. `candidates` — Parsed Candidate Profiles

> Structured data extracted by Groq LLM from each resume.

```sql
CREATE TABLE candidates (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL UNIQUE REFERENCES resumes(id) ON DELETE CASCADE,
    name            TEXT NOT NULL,
    email           TEXT,
    phone           TEXT,
    github          TEXT,
    linkedin        TEXT,
    summary         TEXT,
    skills          TEXT[],                      -- e.g. ['Python', 'React', 'SQL']
    languages       TEXT[],                      -- spoken languages
    achievements    TEXT[],
    certifications  TEXT[],
    raw_parsed_json JSONB,                       -- full LLM output stored as-is
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_candidates_email ON candidates(email);
CREATE INDEX idx_candidates_name  ON candidates(name);
CREATE INDEX idx_candidates_skills ON candidates USING GIN(skills);
```

---

### 3. `education` — Education Entries

> One-to-many: a candidate can have multiple education entries.

```sql
CREATE TABLE education (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    institution     TEXT,
    degree          TEXT,
    field_of_study  TEXT,
    start_year      INT,
    end_year        INT,
    grade           TEXT,
    created_at      TIMESTAMPTZ DEFAULT now()
);
```

---

### 4. `experience` — Work Experience Entries

> One-to-many: a candidate can have multiple job experiences.

```sql
CREATE TABLE experience (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    company         TEXT,
    role            TEXT,
    description     TEXT,
    start_date      TEXT,                        -- stored as text (LLM returns "Jan 2022")
    end_date        TEXT,
    is_current      BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT now()
);
```

---

### 5. `projects` — Projects

> One-to-many: projects listed on the resume.

```sql
CREATE TABLE projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    candidate_id    UUID NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
    title           TEXT,
    description     TEXT,
    tech_stack      TEXT[],
    url             TEXT,
    created_at      TIMESTAMPTZ DEFAULT now()
);
```

---

### 6. `resume_chunks` — Text Chunks (Metadata per Chunk)

> Each resume is split into ~6 chunks for embedding. This table stores each chunk with its
> position and the resume/candidate it belongs to.

```sql
CREATE TABLE resume_chunks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resume_id       UUID NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    candidate_id    UUID REFERENCES candidates(id) ON DELETE CASCADE,
    chunk_index     INT NOT NULL,
    chunk_text      TEXT NOT NULL,
    qdrant_point_id UUID,                        -- maps to the vector point in Qdrant
    created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_chunks_resume_id ON resume_chunks(resume_id);
```

---

### 7. `search_logs` — Search Query History

> Tracks all semantic search queries for analytics, debugging, and future ranking improvement.

```sql
CREATE TABLE search_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    query           TEXT NOT NULL,
    top_k           INT,
    result_count    INT,
    result_ids      UUID[],                      -- resume_ids returned
    searched_by     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    latency_ms      INT,
    created_at      TIMESTAMPTZ DEFAULT now()
);
```

---

### 8. `users` — Extended User Profiles

> Supabase Auth handles auth.users. This is an extension table for app-level user data.

```sql
CREATE TABLE user_profiles (
    id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name       TEXT,
    role            TEXT DEFAULT 'recruiter',    -- 'recruiter' | 'admin'
    organization    TEXT,
    created_at      TIMESTAMPTZ DEFAULT now()
);
```

---

## Supabase Storage Buckets

| Bucket Name     | Access    | Description                        |
|-----------------|-----------|------------------------------------|
| `resumes`       | Private   | Raw uploaded PDF files             |
| `avatars`       | Public    | User profile pics (future)         |

**Storage path convention:** `resumes/{resume_id}.pdf`

---

## Row Level Security (RLS) Policies

```sql
-- resumes: users can only see their own uploads
ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own resumes"
    ON resumes FOR SELECT
    USING (uploaded_by = auth.uid());

CREATE POLICY "Users insert own resumes"
    ON resumes FOR INSERT
    WITH CHECK (uploaded_by = auth.uid());

-- Admins see all (via service_role key on backend)
```

---

## Entity Relationship Diagram

```mermaid
erDiagram
    resumes {
        uuid id PK
        text file_hash UK
        text storage_path
        text status
        uuid uploaded_by FK
    }

    candidates {
        uuid id PK
        uuid resume_id FK
        text name
        text email
        text[] skills
        jsonb raw_parsed_json
    }

    education {
        uuid id PK
        uuid candidate_id FK
        text institution
        text degree
    }

    experience {
        uuid id PK
        uuid candidate_id FK
        text company
        text role
    }

    projects {
        uuid id PK
        uuid candidate_id FK
        text title
        text[] tech_stack
    }

    resume_chunks {
        uuid id PK
        uuid resume_id FK
        int chunk_index
        text chunk_text
        uuid qdrant_point_id
    }

    search_logs {
        uuid id PK
        text query
        uuid[] result_ids
        uuid searched_by FK
    }

    user_profiles {
        uuid id PK
        text role
        text organization
    }

    resumes ||--|| candidates : "parsed into"
    candidates ||--o{ education : "has"
    candidates ||--o{ experience : "has"
    candidates ||--o{ projects : "has"
    resumes ||--o{ resume_chunks : "split into"
```

---

## Data Flow (Upload → Index)

```
1. User uploads PDF
   → FastAPI receives file
   → SHA-256 hash computed
   → Check resumes.file_hash for duplicate (replaces hash_index.json)
   → PDF uploaded to Supabase Storage bucket "resumes/{id}.pdf"
   → Row inserted into resumes (status='pending')

2. Ingestion Pipeline runs
   → Extract text from PDF
   → Groq LLM parses → structured JSON
   → INSERT into candidates
   → INSERT into education[], experience[], projects[]
   → Text chunked → INSERT into resume_chunks
   → Embeddings generated → Stored in Qdrant
   → Update resumes.status = 'indexed'

3. Search
   → User query → embed → Qdrant search
   → Qdrant returns resume_ids + chunk text
   → JOIN with candidates table for full profile
   → Log query to search_logs

4. Delete
   → DELETE resumes (cascades to candidates, chunks, education, experience, projects)
   → Delete PDF from Supabase Storage
   → Delete Qdrant vectors by resume_id
```

---

## What Replaces What

| Current (Local)                | New (Supabase)                         |
|-------------------------------|----------------------------------------|
| `data/uploads/*.pdf`           | Supabase Storage bucket `resumes`      |
| `data/parsed/*.json`           | `candidates` + `education` + `experience` + `projects` tables |
| `data/metadata/*.json`         | `resume_chunks` table                  |
| `data/extracted_text/*.txt`    | Stored in `resume_chunks.chunk_text`   |
| `data/hash_index.json`         | `resumes.file_hash` column (UNIQUE constraint) |
| No auth                        | Supabase Auth (email/OAuth)            |

---

## Implementation Order

- [ ] **Phase 1** — Create all tables in Supabase via migration SQL
- [ ] **Phase 2** — Replace `hash_index.json` with `resumes.file_hash` duplicate check
- [ ] **Phase 3** — Replace local PDF storage with Supabase Storage upload
- [ ] **Phase 4** — Replace parsed JSON files with `candidates` / `education` / `experience` / `projects` inserts
- [ ] **Phase 5** — Replace metadata JSON files with `resume_chunks` table inserts
- [ ] **Phase 6** — Update search: fetch candidate profile from Supabase after Qdrant returns IDs
- [ ] **Phase 7** — Add Supabase Auth (login/signup in React)
- [ ] **Phase 8** — Enable RLS policies per user
