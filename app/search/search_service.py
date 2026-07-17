from app.search.qdrant_search import qdrant_search


class SearchService:

    def search(
        self,
        query: str,
        top_k: int,
    ):

        # Fetch extra chunk matches (fetch more to account for dedup)
        results = qdrant_search.search(
            query=query,
            top_k=top_k * 10,
        )

        # Deduplicate by candidate identity (name + email),
        # keeping the highest-scoring result per unique person.
        # This handles existing duplicates in the vector store gracefully.
        identity_grouped: dict[tuple, dict] = {}

        for result in results:
            key = (
                result["candidate_name"].strip().lower(),
                result["email"].strip().lower(),
            )

            if (
                key not in identity_grouped
                or result["score"] > identity_grouped[key]["score"]
            ):
                identity_grouped[key] = result

        # Sort by score descending
        final_results = sorted(
            identity_grouped.values(),
            key=lambda x: x["score"],
            reverse=True,
        )

        print("\n========== RAW RESULTS ==========")
        for r in results:
            print(r["resume_id"], r["score"])

        print("\n========== DEDUPED BY IDENTITY ==========")
        for r in final_results:
            print(r["candidate_name"], r["resume_id"], r["score"])

        return final_results[:top_k]


search_service = SearchService()