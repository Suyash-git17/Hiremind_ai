from pathlib import Path
from app.supabase_client import supabase_client
from app.core.logger import logger

class SupabaseService:
    def __init__(self):
        # Check if the private bucket 'resumes' exists, and create it only if missing
        try:
            buckets = supabase_client.storage.list_buckets()
            bucket_names = [b.name for b in buckets]
            if "resumes" not in bucket_names:
                supabase_client.storage.create_bucket("resumes", name="resumes", options={"public": False})
                logger.info("Supabase storage bucket 'resumes' created successfully.")
            else:
                logger.info("Supabase storage bucket 'resumes' already exists.")
        except Exception as e:
            logger.error(f"Error checking/creating storage bucket: {e}")

    def check_file_hash_exists(self, file_hash: str) -> str | None:
        """
        Returns the resume_id if the file_hash already exists, or None.
        """
        try:
            response = supabase_client.table("resumes").select("id").eq("file_hash", file_hash).execute()
            if response.data:
                return response.data[0]["id"]
        except Exception as e:
            logger.error(f"Error checking file hash exists: {e}")
        return None

    def store_resume(
        self,
        resume_id: str,
        file_hash: str,
        original_name: str,
        pdf_path: Path,
        parsed_data: dict,
        chunks: list[str],
        embeddings: list[list[float]]
    ):
        """
        Stores the PDF in Supabase Storage and records metadata/vectors in PostgreSQL.
        """
        # 1. Upload to Supabase Storage
        storage_path = f"resumes/{resume_id}.pdf"
        try:
            with open(pdf_path, "rb") as f:
                pdf_data = f.read()
            # Upload (using upsert=True in case of re-upload self-healing)
            supabase_client.storage.from_("resumes").upload(
                path=storage_path,
                file=pdf_data,
                file_options={"content-type": "application/pdf", "x-upsert": "true"}
            )
            logger.info(f"Uploaded PDF to Supabase Storage: {storage_path}")
        except Exception as e:
            logger.error(f"Failed to upload PDF to storage: {e}")
            raise e

        # 1.5 Generate signed URL (valid for 5 years)
        pdf_url = ""
        try:
            signed_url_res = supabase_client.storage.from_("resumes").create_signed_url(
                path=storage_path,
                expires_in=157680000
            )
            if isinstance(signed_url_res, dict):
                pdf_url = signed_url_res.get("signedURL") or signed_url_res.get("signedUrl") or ""
            else:
                # Sometimes it might return a string depending on client configuration version
                pdf_url = str(signed_url_res)
            logger.info(f"Generated signed URL: {pdf_url[:100]}...")
        except Exception as e:
            logger.error(f"Failed to generate signed URL: {e}")

        # 2. Insert into resumes table
        resume_record = {
            "id": resume_id,
            "file_hash": file_hash,
            "original_name": original_name,
            "storage_path": storage_path,
            "status": "indexed",
            "pdf_url": pdf_url,
            "candidate_name": parsed_data.get("name", ""),
            "email": parsed_data.get("email", ""),
            "phone": parsed_data.get("phone", ""),
            "github": parsed_data.get("github", ""),
            "linkedin": parsed_data.get("linkedin", ""),
            "raw_parsed_json": parsed_data
        }
        
        try:
            supabase_client.table("resumes").upsert(resume_record).execute()
            logger.info(f"Inserted/updated resume {resume_id} in database.")
        except Exception as e:
            logger.error(f"Failed to save resume registry: {e}")
            raise e

        # 3. Store chunks and vector embeddings in resume_chunks table
        chunk_records = []
        for index, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
            chunk_records.append({
                "resume_id": resume_id,
                "chunk_index": index,
                "chunk_text": chunk,
                "embedding": embedding
            })
            
        try:
            # Delete old chunks for this resume in case of re-run / self-healing
            supabase_client.table("resume_chunks").delete().eq("resume_id", resume_id).execute()
            # Batch insert new chunks
            supabase_client.table("resume_chunks").insert(chunk_records).execute()
            logger.info(f"Stored {len(chunk_records)} chunks in database.")
        except Exception as e:
            logger.error(f"Failed to save resume chunks: {e}")
            raise e

supabase_service = SupabaseService()
