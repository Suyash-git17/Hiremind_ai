import time
import os
import httpx


HF_API_URL = "https://api-inference.huggingface.co/models/BAAI/bge-small-en-v1.5"
HF_TOKEN = os.getenv("HF_TOKEN", "")

MAX_RETRIES = 4
RETRY_DELAY = 3  # seconds (model may be loading on first call)


class EmbeddingService:
    """
    Generates vector embeddings via the Hugging Face Inference API
    (BAAI/bge-small-en-v1.5, 384-dim). No local model loaded — zero RAM overhead.
    """

    def _get_headers(self) -> dict:
        headers = {"Content-Type": "application/json"}
        if HF_TOKEN:
            headers["Authorization"] = f"Bearer {HF_TOKEN}"
        return headers

    def _call_api(self, inputs: list[str]) -> list[list[float]]:
        """
        Call the HuggingFace feature-extraction Inference API.
        Retries up to MAX_RETRIES times to handle model cold-starts (503).
        """
        payload = {
            "inputs": inputs,
            "options": {"wait_for_model": True, "use_cache": True},
        }

        last_error = None
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                with httpx.Client(timeout=90.0) as client:
                    response = client.post(
                        HF_API_URL,
                        headers=self._get_headers(),
                        json=payload,
                    )
                    response.raise_for_status()
                    data = response.json()

                # HF feature-extraction returns list[list[float]] or list[list[list[float]]]
                # Some model configs wrap each embedding in extra list — unwrap if needed
                if data and isinstance(data[0], list) and isinstance(data[0][0], list):
                    data = [item[0] for item in data]

                return data

            except httpx.HTTPStatusError as e:
                if e.response.status_code == 503:
                    # Model is loading — wait and retry
                    print(f"HF model loading (attempt {attempt}/{MAX_RETRIES}), retrying in {RETRY_DELAY}s...")
                    time.sleep(RETRY_DELAY)
                    last_error = e
                else:
                    raise
            except Exception as e:
                last_error = e
                print(f"HF API error (attempt {attempt}/{MAX_RETRIES}): {e}")
                time.sleep(RETRY_DELAY)

        raise RuntimeError(f"HuggingFace Inference API failed after {MAX_RETRIES} attempts: {last_error}")

    def generate_embedding(self, text: str) -> list[float]:
        """Generate a single embedding vector."""
        return self._call_api([text])[0]

    def generate_embeddings(self, texts: list[str]) -> list[list[float]]:
        """
        Generate embeddings for a list of text chunks.
        Batched in groups of 32 to stay within HF API payload limits.
        """
        all_embeddings: list[list[float]] = []
        batch_size = 32

        for i in range(0, len(texts), batch_size):
            batch = texts[i: i + batch_size]
            batch_embeddings = self._call_api(batch)
            all_embeddings.extend(batch_embeddings)

        return all_embeddings


embedding_service = EmbeddingService()