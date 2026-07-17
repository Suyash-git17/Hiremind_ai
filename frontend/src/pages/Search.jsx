import { Link } from "react-router-dom";

import PageContainer from "../components/layout/PageContainer";
import SectionTitle from "../components/ui/SectionTitle";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";

import useSearch from "../hooks/useSearch";

export default function Search() {
  const {
    query,
    setQuery,
    results,
    loading,
    search,
  } = useSearch();

  return (
    <PageContainer>
      <SectionTitle>
        Semantic Search
      </SectionTitle>

      <div className="flex gap-4 mb-8">
        <input
          className="flex-1 border rounded p-3"
          placeholder="Search skills..."
          value={query}
          onChange={(e) =>
            setQuery(e.target.value)
          }
        />

        <Button onClick={search}>
          Search
        </Button>
      </div>

      {loading && (
        <p>Searching...</p>
      )}

      {!loading &&
        results.map((item) => (
          <Card
            key={item.resume_id + item.score}
            className="mb-5"
          >
            <div className="flex justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  {item.candidate_name}
                </h2>

                <p>{item.email}</p>

                <p>{item.phone}</p>
              </div>

              <div className="text-green-600 font-bold">
                {(item.score * 100).toFixed(1)}%
              </div>
            </div>

            <p className="mt-5 text-gray-700">
              {item.chunk_text}
            </p>

            <Link
              to={`/resume/${item.resume_id}`}
            >
              <Button className="mt-5">
                View Resume
              </Button>
            </Link>
          </Card>
        ))}

      {!loading &&
        results.length === 0 && (
          <p>
            Search for skills to begin.
          </p>
        )}
    </PageContainer>
  );
}