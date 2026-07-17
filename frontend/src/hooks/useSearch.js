import { useState } from "react";
import { semanticSearch } from "../api/searchApi";

export default function useSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  async function search() {
    if (!query.trim()) return;

    setLoading(true);

    try {
      const data = await semanticSearch(query);

      console.log(data);

      setResults(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return {
    query,
    setQuery,
    results,
    loading,
    search,
  };
}