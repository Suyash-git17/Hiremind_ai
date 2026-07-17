import { useState } from "react";
import { semanticSearch } from "../api/searchApi";

export default function useSemanticSearch() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  async function search(query) {
    if (!query.trim()) return;

    setLoading(true);

    try {
      const response = await semanticSearch(query);

      setResults(response.results);
    } catch (err) {
      console.error(err);
      alert("Search failed.");
    }

    setLoading(false);
  }

  return {
    results,
    loading,
    search,
  };
}