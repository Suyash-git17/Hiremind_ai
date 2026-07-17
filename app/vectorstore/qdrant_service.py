from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance,
    FieldCondition,
    Filter,
    MatchValue,
    PointStruct,
    VectorParams,
)

import uuid


COLLECTION_NAME = "resumes"


class QdrantService:
    """
    Handles all communication with Qdrant.
    """

    def __init__(self):

        self.client = QdrantClient(
            url="http://localhost:6333"
        )

        self._create_collection()

    def _create_collection(self):

        collections = self.client.get_collections().collections

        print("\n========== QDRANT ==========")

        if collections:
            print("Existing collections:")
            for collection in collections:
                print(f" - {collection.name}")
        else:
            print("No collections found.")

        collection_names = [
            collection.name
            for collection in collections
        ]

        if COLLECTION_NAME in collection_names:
            print(f"Collection '{COLLECTION_NAME}' already exists.")
            print("============================\n")
            return

        print(f"Creating collection '{COLLECTION_NAME}'...")

        self.client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=VectorParams(
                size=384,
                distance=Distance.COSINE,
            ),
        )

        print(f"Collection '{COLLECTION_NAME}' created successfully.")
        print("============================\n")

    def store_chunks(
        self,
        resume_id: str,
        chunks: list[str],
        embeddings: list[list[float]],
        parsed_data: dict,
    ):

        points = []

        for index, (chunk, embedding) in enumerate(
            zip(chunks, embeddings)
        ):

            points.append(
                PointStruct(
                    id=str(uuid.uuid4()),
                    vector=embedding,
                    payload={
                        "resume_id": resume_id,
                        "candidate_name": parsed_data.get("name", ""),
                        "email": parsed_data.get("email", ""),
                        "phone": parsed_data.get("phone", ""),
                        "github": parsed_data.get("github", ""),
                        "linkedin": parsed_data.get("linkedin", ""),
                        "chunk_index": index,
                        "text": chunk,
                    },
                )
            )

        self.client.upsert(
            collection_name=COLLECTION_NAME,
            points=points,
        )

        print(f"Stored {len(points)} chunks in Qdrant.")

    def delete_resume(self, resume_id: str) -> int:
        """
        Delete all vectors belonging to a resume_id from Qdrant.
        Returns the number of points deleted.
        """
        # First count how many points exist for this resume
        count_result = self.client.count(
            collection_name=COLLECTION_NAME,
            count_filter=Filter(
                must=[
                    FieldCondition(
                        key="resume_id",
                        match=MatchValue(value=resume_id),
                    )
                ]
            ),
            exact=True,
        )
        deleted_count = count_result.count

        # Delete all points with this resume_id
        self.client.delete(
            collection_name=COLLECTION_NAME,
            points_selector=Filter(
                must=[
                    FieldCondition(
                        key="resume_id",
                        match=MatchValue(value=resume_id),
                    )
                ]
            ),
        )

        print(f"Deleted {deleted_count} Qdrant vectors for resume '{resume_id}'.")
        return deleted_count


qdrant_service = QdrantService()