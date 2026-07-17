import api from "./api";

export async function semanticSearch(query, topK = 5) {
  const response = await api.post("/search", {
    query,
    top_k: topK,
  });

  return response.data.results;
}

export async function matchJDRanked(file, topK = 5) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("top_k", topK);

  const response = await api.post("/search/jd", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data.results;
}