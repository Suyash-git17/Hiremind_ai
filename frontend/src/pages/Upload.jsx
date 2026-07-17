import { useState, useRef } from "react";
import { CloudUpload, FileText, CheckCircle2, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import useUpload from "../hooks/useUpload";
import Button from "../components/ui/Button";

export default function Upload() {
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | uploading | success | error
  const [errorMsg, setErrorMsg] = useState("");
  const [uploadedResumeId, setUploadedResumeId] = useState("");
  const [uploadProgressMsg, setUploadProgressMsg] = useState("");
  const fileInputRef = useRef(null);

  const { upload, loading } = useUpload();
  const navigate = useNavigate();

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
    if (selectedFile.type !== "application/pdf" && !selectedFile.name.endsWith(".pdf")) {
      toast.error("Only PDF files are supported!");
      return;
    }
    setFile(selectedFile);
    setStatus("idle");
    setErrorMsg("");
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please select a PDF file first.");
      return;
    }

    setStatus("uploading");
    setErrorMsg("");

    // Simulate progress phases since indexing can take a few seconds
    const progressPhases = [
      "Uploading document to server...",
      "Extracting text content...",
      "Parsing resume with AI...",
      "Generating embeddings & vector indexing in Qdrant...",
    ];

    let phaseIndex = 0;
    setUploadProgressMsg(progressPhases[0]);
    const progressInterval = setInterval(() => {
      if (phaseIndex < progressPhases.length - 1) {
        phaseIndex++;
        setUploadProgressMsg(progressPhases[phaseIndex]);
      }
    }, 1500);

    try {
      const response = await upload(file);
      clearInterval(progressInterval);
      
      if (response && response.success) {
        setStatus("success");
        setUploadedResumeId(response.resume_id);
        toast.success(response.message || "Resume indexed successfully!");
      } else {
        throw new Error("Upload processing completed, but server indicated an issue.");
      }
    } catch (err) {
      clearInterval(progressInterval);
      setStatus("error");
      const message = err.response?.data?.detail || err.message || "Failed to upload resume";
      setErrorMsg(message);
      toast.error("Upload failed!");
    }
  };

  const resetForm = () => {
    setFile(null);
    setStatus("idle");
    setErrorMsg("");
    setUploadedResumeId("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <PageContainer>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-extrabold text-slate-900 mb-2 tracking-tight">
          Upload Resume
        </h1>
        <p className="text-slate-500 mb-8">
          Upload candidate resumes in PDF format to parse and index them for semantic search.
        </p>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Progress Header if uploading */}
          {status === "uploading" && (
            <div className="bg-indigo-50 border-b border-indigo-100 p-4 flex items-center gap-3">
              <Loader2 className="h-5 w-5 text-indigo-600 animate-spin" />
              <span className="text-sm font-medium text-indigo-700 animate-pulse">
                {uploadProgressMsg}
              </span>
            </div>
          )}

          <div className="p-8">
            {status === "idle" && (
              <div
                className={`border-2 border-dashed rounded-xl py-12 px-6 text-center transition-all ${
                  dragActive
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
                  accept=".pdf,application/pdf"
                  onChange={handleChange}
                />

                <div className="flex flex-col items-center justify-center">
                  <div className="h-16 w-16 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mb-4 text-slate-400 transition-transform group-hover:scale-110">
                    <CloudUpload className="h-8 w-8 text-indigo-500" />
                  </div>

                  {file ? (
                    <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between shadow-sm">
                      <div className="flex items-center gap-3 truncate">
                        <div className="bg-red-50 p-2 rounded text-red-500 flex-shrink-0">
                          <FileText className="h-6 w-6" />
                        </div>
                        <div className="text-left truncate">
                          <p className="font-semibold text-slate-800 text-sm truncate">
                            {file.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setFile(null);
                        }}
                        className="text-slate-400 hover:text-red-500 text-xs font-semibold px-2 py-1 hover:bg-red-50 rounded transition"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-slate-800">
                        Drag and drop your PDF resume here, or{" "}
                        <button
                          type="button"
                          onClick={triggerFileSelect}
                          className="text-indigo-600 hover:underline focus:outline-none"
                        >
                          browse local files
                        </button>
                      </p>
                      <p className="text-xs text-slate-400 mt-2">
                        Only PDF format is allowed. Max size 10MB.
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}

            {status === "uploading" && (
              <div className="py-12 flex flex-col items-center justify-center text-center">
                <div className="relative flex items-center justify-center mb-6">
                  <div className="absolute h-16 w-16 bg-indigo-100 rounded-full animate-ping opacity-75"></div>
                  <div className="relative h-14 w-14 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg text-white">
                    <CloudUpload className="h-6 w-6" />
                  </div>
                </div>
                <h3 className="font-bold text-slate-800 text-lg">Ingesting CV Profile</h3>
                <p className="text-slate-500 text-sm max-w-sm mt-1">
                  We are parsing text, extracting key structures, and preparing the vector index. Please wait.
                </p>
              </div>
            )}

            {status === "success" && (
              <div className="py-10 text-center flex flex-col items-center justify-center">
                <div className="h-16 w-16 bg-green-50 text-green-600 border border-green-100 rounded-full flex items-center justify-center shadow-sm mb-4">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <h3 className="font-bold text-slate-900 text-xl">Resume Indexed Successfully!</h3>
                <p className="text-slate-500 text-sm max-w-md mt-2">
                  The candidate resume was parsed and semantic embeddings have been generated. It is now instantly searchable in the platform.
                </p>

                <div className="flex gap-4 mt-8">
                  <button
                    onClick={resetForm}
                    className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition"
                  >
                    Upload Another
                  </button>
                  <Button
                    onClick={() => navigate(`/resume/${uploadedResumeId}`)}
                    className="flex items-center gap-2"
                  >
                    View Details <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {status === "error" && (
              <div className="py-10 text-center flex flex-col items-center justify-center">
                <div className="h-16 w-16 bg-red-50 text-red-600 border border-red-100 rounded-full flex items-center justify-center shadow-sm mb-4">
                  <AlertCircle className="h-8 w-8" />
                </div>
                <h3 className="font-bold text-slate-900 text-xl">Upload Failed</h3>
                
                {/* Specific Duplicate Alert Card */}
                <div className="mt-4 p-4 bg-red-50/50 border border-red-100 rounded-xl max-w-md text-left">
                  <p className="text-xs text-red-500 font-bold uppercase tracking-wider mb-1">
                    Error Log
                  </p>
                  <p className="text-sm text-red-700 leading-relaxed break-words font-medium">
                    {errorMsg}
                  </p>
                </div>

                <div className="flex gap-4 mt-8">
                  <button
                    onClick={resetForm}
                    className="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            )}

            {/* Bottom Actions for idle state */}
            {status === "idle" && (
              <div className="flex items-center justify-end gap-3 mt-6 border-t border-slate-100 pt-6">
                {file && (
                  <>
                    <button
                      onClick={resetForm}
                      className="px-5 py-2.5 rounded-lg text-slate-600 font-medium hover:bg-slate-50 transition"
                    >
                      Clear Selection
                    </button>
                    <Button onClick={handleUpload}>
                      Start Ingestion & Indexing
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}