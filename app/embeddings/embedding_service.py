import os
import httpx


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")


class EmbeddingService:
    """
    Generates vector embeddings using Google's Gemini embedding-001 model (768 dimensions).
    Queries the Gemini API directly over HTTP, avoiding heavy local dependencies.
    """

    def __init__(self):
        if not GEMINI_API_KEY:
            # Try loading it dynamically if loaded late helper
            print("Warning: GEMINI_API_KEY not set yet in environment variables.")

    def _get_api_key(self) -> str:
        key = GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", "")
        if not key:
            raise ValueError(
                "GEMINI_API_KEY is not defined. Please add it to your environment variables."
            )
        return key

    def generate_embedding(self, text: str) -> list[float]:
        """
        Generate embedding for a single text using models/embedding-001.
        """
        api_key = self._get_api_key()
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key={api_key}"

        payload = {
            "content": {
                "parts": [{"text": text}]
            }
        }

        with httpx.Client(timeout=45.0) as client:
            response = client.post(
                url,
                headers={"Content-Type": "application/json"},
                json=payload,
            )
            response.raise_for_status()
            data = response.json()

        return data["embedding"]["values"]

    def generate_embeddings(self, texts: list[str]) -> list[list[float]]:
        """
        Generate embeddings for a list of texts using models/embedding-001.
        Batches selections to avoid HTTP request size limits.
        """
        if not texts:
            return []

        api_key = self._get_api_key()
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:batchEmbedContents?key={api_key}"

        all_embeddings = []
        batch_size = 20  # Batch to avoid too large payloads

        for i in range(0, len(texts), batch_size):
            batch = texts[i : i + batch_size]
            
            requests_payload = []
            for t in batch:
                requests_payload.append({
                    "model": "models/gemini-embedding-001",
                    "content": {
                        "parts": [{"text": t}]
                    }
                })

            payload = {"requests": requests_payload}

            with httpx.Client(timeout=60.0) as client:
                response = client.post(
                    url,
                    headers={"Content-Type": "application/json"},
                    json=payload,
                )
                response.raise_for_status()
                data = response.json()

            batch_embeddings = [emb["values"] for emb in data["embeddings"]]
            all_embeddings.extend(batch_embeddings)

        return all_embeddings


embedding_service = EmbeddingService()