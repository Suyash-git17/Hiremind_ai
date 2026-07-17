import api from "./api";

export async function semanticSearch(query, topK = 5) {
  const response = await api.post("/search", {
    query,
    top_k: topK,
  });

  return response.data.results;
}