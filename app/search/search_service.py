from app.search.supabase_search import supabase_search


class SearchService:

    def search(
        self,
        query: str,
        top_k: int,
    ):

        # Fetch candidate match results from Supabase vector search
        final_results = supabase_search.search(
            query=query,
            top_k=top_k,
        )

        print("\n========== SEMANTIC SEARCH RESULTS ==========")
        for r in final_results:
            print(r["candidate_name"], r["resume_id"], r["score"])

        return final_results


search_service = SearchService()