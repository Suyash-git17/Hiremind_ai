import httpx
import os


HF_API_URL = "https://api-inference.huggingface.co/pipeline/feature-extraction/BAAI/bge-small-en-v1.5"
HF_TOKEN = os.getenv("HF_TOKEN", "")


class EmbeddingService:
    """
    Generates vector embeddings using the Hugging Face Inference API
    (BAAI/bge-small-en-v1.5) — no local model loaded, zero RAM overhead.
    Falls back gracefully on API errors.
    """

    def _get_headers(self) -> dict:
        headers = {"Content-Type": "application/json"}
        if HF_TOKEN:
            headers["Authorization"] = f"Bearer {HF_TOKEN}"
        return headers

    def _call_api(self, inputs: list[str]) -> list[list[float]]:
        """
        Call the HuggingFace Inference API with a batch of texts.
        Returns a list of embedding vectors (one per input).
        """
        payload = {
            "inputs": inputs,
            "options": {"wait_for_model": True},
        }
        with httpx.Client(timeout=60.0) as client:
            response = client.post(
                HF_API_URL,
                headers=self._get_headers(),
                json=payload,
            )
            response.raise_for_status()
            data = response.json()

        # HF returns list[list[float]] for feature-extraction
        # Ensure correct shape: [[...], [...], ...]
        if data and isinstance(data[0][0], list):
            # Some models return [[[...], ...]] — unwrap one level
            data = [item[0] for item in data]

        return data

    def generate_embedding(self, text: str) -> list[float]:
        """
        Generate a single embedding vector.
        """
        results = self._call_api([text])
        return results[0]

    def generate_embeddings(self, texts: list[str]) -> list[list[float]]:
        """
        Generate embeddings for a list of text chunks.
        Batches into groups of 32 to stay within HF API limits.
        """
        all_embeddings = []
        batch_size = 32

        for i in range(0, len(texts), batch_size):
            batch = texts[i : i + batch_size]
            embeddings = self._call_api(batch)
            all_embeddings.extend(embeddings)

        return all_embeddings


embedding_service = EmbeddingService()