from qdrant_client import QdrantClient

from app.embeddings.embedding_service import embedding_service

COLLECTION_NAME = "resumes"


class QdrantSearch:

    def __init__(self):
        self.client = QdrantClient(
            url="http://localhost:6333"
        )

    def search(
        self,
        query: str,
        top_k: int = 5,
    ):

        query_embedding = embedding_service.generate_embedding(query)

        response = self.client.query_points(
            collection_name=COLLECTION_NAME,
            query=query_embedding,
            limit=top_k,
        )

        results = []

        for point in response.points:

            payload = point.payload or {}

            results.append(
                {
                    "resume_id": payload.get("resume_id", ""),
                    "candidate_name": payload.get("candidate_name", ""),
                    "email": payload.get("email", ""),
                    "phone": payload.get("phone", ""),
                    "github": payload.get("github", ""),
                    "linkedin": payload.get("linkedin", ""),
                    "chunk_text": payload.get("text", ""),
                    "score": round(point.score, 4),
                }
        )

        return results


qdrant_search = QdrantSearch()