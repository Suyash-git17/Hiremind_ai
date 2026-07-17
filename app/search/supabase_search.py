from app.embeddings.embedding_service import embedding_service
from app.supabase_client import supabase_client
from app.core.logger import logger

class SupabaseSearch:
    def search(
        self,
        query: str,
        top_k: int = 5,
        match_threshold: float = 0.2
    ) -> list[dict]:
        """
        Perform semantic search utilizing Supabase's match_resume_chunks RPC.
        Returns a deduplicated list of candidates matching the prompt.
        """
        # 1. Generate query embedding
        query_embedding = embedding_service.generate_embedding(query)

        # 2. Invoke RPC search
        try:
            response = supabase_client.rpc(
                "match_resume_chunks",
                {
                    "query_embedding": query_embedding,
                    "match_threshold": match_threshold,
                    "match_count": top_k * 10  # Get extra search results to account for deduplication
                }
            ).execute()
            results = response.data or []
        except Exception as e:
            logger.error(f"Supabase semantic search error: {e}")
            return []

        # 3. Deduplicate by candidate identity (name + email),
        # keeping the highest similarity match first.
        identity_grouped = {}
        for result in results:
            name = (result.get("candidate_name") or "").strip().lower()
            email = (result.get("email") or "").strip().lower()
            # If name/email are empty, fallback to resume_id to prevent grouping unrelated unknowns
            if not name and not email:
                key = (result.get("resume_id"), "")
            else:
                key = (name, email)

            score = result.get("similarity", 0.0)

            if key not in identity_grouped or score > identity_grouped[key]["score"]:
                identity_grouped[key] = {
                    "resume_id": str(result.get("resume_id")),
                    "candidate_name": result.get("candidate_name") or "Unknown",
                    "email": result.get("email") or "",
                    "phone": result.get("phone") or "",
                    "github": result.get("github") or "",
                    "linkedin": result.get("linkedin") or "",
                    "chunk_text": result.get("chunk_text") or "",
                    "score": round(score, 4)
                }

        # 4. Sort grouped entries by score desc
        sorted_results = sorted(
            identity_grouped.values(),
            key=lambda x: x["score"],
            reverse=True
        )

        return sorted_results[:top_k]

supabase_search = SupabaseSearch()
