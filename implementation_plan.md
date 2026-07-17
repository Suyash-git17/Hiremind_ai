# Implementation Plan: Migrate from Qdrant to Supabase Vector (pgvector)

This plan moves HireMind AI's database registry, PDF storage, and semantic search vectors completely onto Supabase. It eliminates Qdrant and local file storage, creating a simplified, queryable, production-ready cloud database.

## Action Required by User
> [!IMPORTANT]
> The database schema and search API functions must be initialized in your Supabase SQL Editor.
> 1. Go to your Supabase Project SQL Editor: [https://supabase.com/dashboard/project/owayiephqmcevrpkzvan/sql](https://supabase.com/dashboard/project/owayiephqmcevrpkzvan/sql)
> 2. Create a new query.
> 3. Copy and run the SQL commands from: [supabase_setup.sql](file:///C:/Users/suyas/.gemini/antigravity/brain/05228ce4-b670-4f5f-b844-557978927c94/supabase_setup.sql)
> 4. Keep Qdrant running locally while we migrate; once the migration is complete, we can turn it off.

---

## Proposed Changes

### `app` — Backend Vectorstore & Search Services

#### [NEW] [supabase_service.py](file:///d:/Hiremind-AI/app/vectorstore/supabase_service.py)
* Replaces the ingestion operations of `qdrant_service.py`.
* Uses Python `supabase` client to:
  * Check SHA-256 for duplicate uploads directly from `resumes` table.
  * Upload PDF file payload to Supabase private storage bucket.
  * Insert master candidate profile metadata into `resumes` table.
  * Insert extracted chunks and embeddings into `resume_chunks` table.

#### [NEW] [supabase_search.py](file:///d:/Hiremind-AI/app/search/supabase_search.py)
* Replaces `qdrant_search.py`.
* Call Supabase RPC `match_resume_chunks` with `query_embedding` to fetch matching resumes and similarity scores natively via PostgreSQL cosine similarity (`<=>` operator).

#### [MODIFY] [resume_reader.py](file:///d:/Hiremind-AI/app/resumes/resume_reader.py)
* Replaces scanning local files inside `data/parsed/*.json`.
* Directly query Supabase `resumes` table to fetch lists and candidate details.

#### [MODIFY] [delete_service.py](file:///d:/Hiremind-AI/app/services/delete_service.py)
* Replaces local flat-file delete logic.
* Deletes master row in `resumes` (cascade handles chunks & candidate metadata under PostgreSQL foreign key).
* Deletes raw PDF from Supabase Storage.

---

## Verification Plan

### Automated/Manual Tests
- **Database Connection Check:** Verify backend startup checks succeed and successfully connect to Supabase.
- **Upload Resume Test:** Upload a new PDF resume:
  - Verify row is inserted in `resumes` and `resume_chunks`.
  - Verify PDF appears in Supabase Storage.
- **Deduplication Test:** Try uploading the same file again; verify it rejects due to `file_hash` unique constraint on Supabase.
- **Semantic Search Test:** Search for candidate matches:
  - Verify query returns correct candidates with accurate similarity scores.
- **Delete Test:** Delete a resume; verify SQL rows, vectors, and Storage files are completely removed.
