import { useState, useRef } from "react";
import { Briefcase, Upload, CheckCircle2, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import PageContainer from "../components/layout/PageContainer";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { matchJDRanked } from "../api/searchApi";

export default function UploadJD() {
  const [file, setFile] = useState(null);
  const [topK, setTopK] = useState(5);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState("");
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      validateAndSetFile(droppedFile);
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      validateAndSetFile(selectedFile);
    }
  };

  const validateAndSetFile = (selectedFile) => {
    const ext = selectedFile.name.split(".").pop();
    const allowed = ["pdf", "txt", "md"];
    if (!allowed.includes(ext.toLowerCase())) {
      toast.error("Supported formats are PDF, TXT and MD!");
      return;
    }
    setFile(selectedFile);
    setStatus("idle");
    setErrorMsg("");
  };

  const handleSubmit = async () => {
    if (!file) {
      toast.error("Please drop or choose a JD file first.");
      return;
    }

    setLoading(true);
    setStatus("loading");
    setErrorMsg("");
    setResults([]);

    try {
      const matches = await matchJDRanked(file, topK);
      setResults(matches);
      setStatus("success");
      toast.success(`Successfully found top ${matches.length} matching candidate profiles.`);
    } catch (err) {
      setStatus("error");
      const message = err.response?.data?.detail || err.message || "Failed to analyze Job Description.";
      setErrorMsg(message);
      toast.error("JD analysis failed!");
    } finally {
      setLoading(false);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  const resetForm = () => {
    setFile(null);
    setResults([]);
    setStatus("idle");
    setErrorMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <PageContainer>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-extrabold text-slate-900 mb-2 tracking-tight flex items-center gap-3">
          <Briefcase className="h-8 w-8 text-indigo-600" />
          Upload Job Description
        </h1>
        <p className="text-slate-500 mb-8">
          Upload a JD (.pdf, .txt, .md) and specify how many matched candidate profiles to fetch from the index database.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Upload Settings panel */}
          <div className="lg:col-span-1 flex flex-col gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-slate-800 text-lg mb-4">Rank Options</h3>

              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Top Candidates Limit (k)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={topK}
                    onChange={(e) => setTopK(parseInt(e.target.value) || 5)}
                    className="w-full border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold text-slate-700 bg-slate-50"
                  />
                </div>
              </div>
            </div>

            {file && (
              <div className="bg-white/80 p-5 rounded-2xl border border-indigo-100 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 truncate">{file.name}</p>
                    <p className="text-xs text-slate-400">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl transition text-sm shadow-sm inline-flex justify-center items-center gap-2 disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Matching...
                      </>
                    ) : (
                      <>Match Resumes</>
                    )}
                  </button>
                  <button
                    onClick={resetForm}
                    disabled={loading}
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-medium rounded-xl transition text-sm"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Job Description Dropzone */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden min-h-[300px] flex flex-col">
              {status === "loading" && (
                <div className="bg-indigo-50 border-b border-indigo-100 p-4 flex items-center gap-3">
                  <Loader2 className="h-5 w-5 text-indigo-600 animate-spin" />
                  <span className="text-sm font-medium text-indigo-700 animate-pulse">
                    Computing vector similarity weights & matching candidates...
                  </span>
                </div>
              )}

              <div className="p-8 flex-1 flex flex-col justify-center">
                {status === "idle" && !file && (
                  <div
                    className={`border-2 border-dashed rounded-xl py-16 px-6 text-center transition-all ${dragActive
                        ? "border-indigo-500 bg-indigo-50/50 scale-[0.99]"
                        : "border-slate-300 hover:border-indigo-400 bg-slate-50/50"
                      }`}
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      onChange={handleChange}
                      accept=".pdf,.txt,.md"
                    />

                    <div className="flex justify-center mb-4">
                      <div className="p-4 bg-white rounded-2xl shadow-sm border border-slate-100 text-slate-400">
                        <Upload className="h-8 w-8" />
                      </div>
                    </div>

                    <p className="text-slate-800 font-semibold text-base mb-1">
                      Drag & Drop Job Description file
                    </p>
                    <p className="text-slate-405 text-sm mb-5">
                      Formats: PDF, TXT, MD up to 10MB
                    </p>

                    <div className="flex justify-center gap-3">
                      <button
                        onClick={triggerFileSelect}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 font-semibold py-2 px-4 rounded-xl transition text-sm inline-flex items-center gap-2"
                      >
                        Browse files
                      </button>
                      {/* <button
                        id="load-demo-jd-btn"
                        onClick={() => {
                          const demoText = `Job Title: Python Developer & Machine Learning Engineer\n\nRequirements:\n- Strong experience with Python programming language.\n- Experience with FastAPI, Flask, or Django.\n- Experience with Vector Databases or Postgres (e.g. pgvector, Qdrant).\n- Experience building AI pipelines, embeddings, and LLM integrations.`;
                          const demoFile = new File([demoText], "python_job_description.txt", { type: "text/plain" });
                          validateAndSetFile(demoFile);
                        }}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-xl transition text-sm inline-flex items-center gap-2"
                      >
                        Load Python JD Demo
                      </button> */}
                    </div>
                  </div>
                )}

                {/* Loading state visual indicator */}
                {status === "loading" && (
                  <div className="text-center py-12 flex flex-col items-center justify-center">
                    <Loader2 className="h-12 w-12 text-indigo-500 animate-spin mb-4" />
                    <h3 className="font-semibold text-slate-800 text-lg mb-1">Analyzing Job Description</h3>
                    <p className="text-slate-400 text-sm max-w-xs">
                      Reading document semantic syntax structure and retrieving the database vector registry...
                    </p>
                  </div>
                )}

                {/* Error state */}
                {status === "error" && (
                  <div className="text-center py-8">
                    <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-slate-800 mb-1">Search Matching Failed</h3>
                    <p className="text-red-500 text-sm mb-6 font-medium">{errorMsg}</p>
                    <button
                      onClick={resetForm}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2 px-5 rounded-xl transition text-sm"
                    >
                      Try Again
                    </button>
                  </div>
                )}

                {/* Match Outcomes */}
                {status === "success" && results.length > 0 && (
                  <div>
                    <div className="flex justify-between items-center mb-6">
                      <h3 className="font-bold text-slate-900 text-lg">Top Matches</h3>
                      <button
                        onClick={resetForm}
                        className="text-xs text-slate-400 hover:text-indigo-650 transition font-bold"
                      >
                        Reset Search
                      </button>
                    </div>

                    <div className="flex flex-col gap-5">
                      {results.map((item, index) => {
                        const scorePct = item.score * 100;
                        const badgeColor =
                          scorePct >= 70
                            ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                            : scorePct >= 50
                              ? "bg-amber-50 text-amber-700 border-amber-100"
                              : "bg-slate-50 text-slate-600 border-slate-100";

                        return (
                          <div
                            key={item.resume_id}
                            className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-start justify-between gap-4 transition hover:border-slate-300"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                                <span className="bg-indigo-50 text-indigo-700 font-mono text-[10px] px-2 py-0.5 rounded-full font-bold">
                                  #{index + 1}
                                </span>
                                <h4 className="font-extrabold text-slate-900 text-lg leading-tight truncate">
                                  {item.candidate_name}
                                </h4>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeColor}`}>
                                  {scorePct.toFixed(1)}% Match
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 font-medium mb-3">{item.email}</p>

                              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
                                  Best Matching Context
                                </span>
                                <p className="text-slate-600 text-xs leading-relaxed line-clamp-3">
                                  {item.chunk_text}
                                </p>
                              </div>
                            </div>

                            <Link
                              to={`/resume/${item.resume_id}`}
                              className="self-end md:self-start bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold py-2.5 px-4 rounded-xl transition flex items-center gap-1.5 flex-shrink-0"
                            >
                              View Profile <ArrowRight className="h-3 w-3" />
                            </Link>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {status === "success" && results.length === 0 && (
                  <div className="text-center py-12">
                    <CheckCircle2 className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                    <h3 className="font-bold text-slate-800 text-lg mb-1">No Matches Found</h3>
                    <p className="text-slate-400 text-sm max-w-xs mx-auto mb-6">
                      We couldn't match any resumes in the index database. Try adjusting your JD search settings or adding more resumes.
                    </p>
                    <button
                      onClick={resetForm}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2 px-5 rounded-xl transition text-sm"
                    >
                      Try Another File
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
