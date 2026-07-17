import { useState, useRef } from "react";
import { CloudUpload, FileText, CheckCircle2, AlertCircle, Loader2, ArrowRight, Trash2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import PageContainer from "../components/layout/PageContainer";
import useUpload from "../hooks/useUpload";

export default function Upload() {
  const [queue, setQueue] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef(null);

  const { upload } = useUpload();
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

    if (e.dataTransfer.files) {
      addFilesToQueue(Array.from(e.dataTransfer.files));
    }
  };

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files) {
      addFilesToQueue(Array.from(e.target.files));
    }
  };

  const addFilesToQueue = (fileList) => {
    const validFiles = [];
    const duplicates = [];
    const invalidFormat = [];

    fileList.forEach((file) => {
      const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
      if (!isPdf) {
        invalidFormat.push(file.name);
        return;
      }

      // Check if duplicate in queue
      const isDuplicate = queue.some(
        (item) => item.file.name === file.name && item.file.size === file.size
      );
      if (isDuplicate) {
        duplicates.push(file.name);
        return;
      }

      validFiles.push({
        id: String(Date.now() + Math.random()),
        file,
        status: "pending",
        progressMsg: "Ready to ingest",
        errorMsg: "",
        resumeId: ""
      });
    });

    if (invalidFormat.length > 0) {
      toast.error(`Only PDF files are supported! Skipped: ${invalidFormat.join(", ")}`);
    }
    if (duplicates.length > 0) {
      toast.error(`Already in upload list: ${duplicates.join(", ")}`);
    }

    if (validFiles.length > 0) {
      setQueue((prev) => [...prev, ...validFiles]);
      toast.success(`Added ${validFiles.length} file(s) to queue.`);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  const removeFile = (id) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const clearQueue = () => {
    if (isProcessing) return;
    setQueue([]);
    toast.success("Upload queue cleared.");
  };

  // Run uploads in parallel with a concurrency pool limit of 3
  const startBulkUpload = async () => {
    if (isProcessing) return;
    
    const pendingItems = queue.filter(
      (item) => item.status === "pending" || item.status === "error"
    );

    if (pendingItems.length === 0) {
      toast.error("No pending or failed files to upload.");
      return;
    }

    setIsProcessing(true);

    // Initialize all targeting items as uploading or pending
    setQueue((prev) =>
      prev.map((item) => {
        if (item.status === "pending" || item.status === "error") {
          return { ...item, status: "pending", errorMsg: "" };
        }
        return item;
      })
    );

    // Concurrency runner pool
    const limit = 3;
    let index = 0;

    const runUpload = async (item) => {
      // Setup progress simulation transitions
      const progressPhases = [
        "Uploading to server...",
        "Extracting text content...",
        "Parsing resume with AI...",
        "Generating embeddings...",
        "Vector indexing in database..."
      ];
      let phaseIndex = 0;

      // Update state helper
      const updateItemState = (updateFields) => {
        setQueue((prev) =>
          prev.map((qItem) => (qItem.id === item.id ? { ...qItem, ...updateFields } : qItem))
        );
      };

      updateItemState({
        status: "uploading",
        progressMsg: progressPhases[0]
      });

      const interval = setInterval(() => {
        if (phaseIndex < progressPhases.length - 1) {
          phaseIndex++;
          updateItemState({ progressMsg: progressPhases[phaseIndex] });
        }
      }, 1500);

      try {
        const response = await upload(item.file);
        clearInterval(interval);

        if (response && response.success) {
          updateItemState({
            status: "success",
            progressMsg: "Indexed successfully!",
            resumeId: response.resume_id
          });
        } else {
          throw new Error("Upload processing completed, but backend indicated a failure.");
        }
      } catch (err) {
        clearInterval(interval);
        const detail = err.response?.data?.detail || err.message || "Failed to index resume";
        updateItemState({
          status: "error",
          progressMsg: "Failed to ingest",
          errorMsg: detail
        });
      }
    };

    const worker = async () => {
      while (index < pendingItems.length) {
        const currentItem = pendingItems[index++];
        await runUpload(currentItem);
      }
    };

    // Spawn workers
    const workers = [];
    for (let i = 0; i < Math.min(limit, pendingItems.length); i++) {
      workers.push(worker());
    }

    await Promise.all(workers);
    setIsProcessing(false);
    toast.success("Bulk resume ingestion process finished.");
  };

  const retryFile = (item) => {
    setQueue((prev) =>
      prev.map((qItem) =>
        qItem.id === item.id
          ? { ...qItem, status: "pending", progressMsg: "Retrying...", errorMsg: "" }
          : qItem
      )
    );
    // Auto-trigger upload runner in next tick
    setTimeout(() => {
      startBulkUpload();
    }, 100);
  };

  // Stats calculation
  const totalCount = queue.length;
  const successCount = queue.filter((item) => item.status === "success").length;
  const errorCount = queue.filter((item) => item.status === "error").length;
  const uploadingCount = queue.filter((item) => item.status === "uploading").length;
  const pendingCount = queue.filter((item) => item.status === "pending").length;

  return (
    <PageContainer>
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <CloudUpload className="h-8 w-8 text-indigo-600" />
              Bulk Resume Upload
            </h1>
            <p className="text-slate-500 mt-1">
              Ingest multiple candidate resumes in PDF format concurrently to extract intelligence and index profiles.
            </p>
          </div>
          {totalCount > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={clearQueue}
                disabled={isProcessing}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl transition disabled:opacity-50"
              >
                Clear Queue
              </button>
              <button
                onClick={startBulkUpload}
                disabled={isProcessing || pendingCount + errorCount === 0}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition shadow-sm disabled:opacity-50 flex items-center gap-1.5"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Ingesting ({uploadingCount + successCount + errorCount}/{totalCount})
                  </>
                ) : (
                  <>Start Ingestion</>
                )}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Dropzone Column */}
          <div className="lg:col-span-1 flex flex-col gap-6">
            <div
              className={`border-2 border-dashed rounded-2xl py-12 px-6 text-center transition-all bg-white shadow-sm flex flex-col items-center justify-center min-h-[250px] ${
                dragActive
                  ? "border-indigo-500 bg-indigo-50/20 scale-[0.98]"
                  : "border-slate-200 hover:border-indigo-400"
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
                multiple
                onChange={handleChange}
              />

              <div className="h-14 w-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center border border-indigo-100 mb-4">
                <CloudUpload className="h-6 w-6" />
              </div>

              <p className="text-sm font-semibold text-slate-800 mb-1">
                Drag & Drop PDF Resumes here
              </p>
              <p className="text-slate-400 text-xs mb-4">
                Upload up to 10MB per file
              </p>

              <button
                type="button"
                onClick={triggerFileSelect}
                className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-100 font-bold py-2 px-4 rounded-xl transition text-xs flex items-center gap-1.5"
              >
                Browse Resumes
              </button>
            </div>

            {totalCount > 0 && (
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-3">
                <h4 className="font-bold text-slate-800 tracking-wide uppercase text-xs">Ingestion Stats</h4>
                <div className="grid grid-cols-2 gap-3 text-center">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <p className="text-2xl font-extrabold text-slate-800">{totalCount}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Total</p>
                  </div>
                  <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                    <p className="text-2xl font-extrabold text-emerald-700">{successCount}</p>
                    <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mt-0.5">Indexed</p>
                  </div>
                  <div className="bg-red-50/50 p-3 rounded-xl border border-red-100">
                    <p className="text-2xl font-extrabold text-red-700">{errorCount}</p>
                    <p className="text-[10px] font-bold text-red-500 uppercase tracking-widest mt-0.5">Failed</p>
                  </div>
                  <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100">
                    <p className="text-2xl font-extrabold text-blue-700">{uploadingCount + pendingCount}</p>
                    <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mt-0.5">Pending</p>
                  </div>
                </div>

                {successCount > 0 && successCount === totalCount && (
                  <div className="mt-2 bg-emerald-50 border border-emerald-100 p-3 rounded-xl text-center flex items-center justify-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span className="text-xs font-semibold text-emerald-800">All resumes indexed!</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Queue List Column */}
          <div className="lg:col-span-2 flex flex-col">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col flex-1 min-h-[400px]">
              <div className="p-5 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-slate-800 text-base">Ingestion Queue</h3>
                <span className="bg-slate-100 text-slate-500 font-mono text-xs px-2.5 py-1 rounded-full font-bold">
                  {totalCount} Resumes
                </span>
              </div>

              {queue.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                  <FileText className="h-12 w-12 text-slate-300 mb-3" />
                  <h4 className="font-bold text-slate-800 text-lg mb-1">Queue is empty</h4>
                  <p className="text-slate-400 text-sm max-w-xs">
                    Drop candidate PDF resumes in the upload box or click browse to populate the list.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 flex-1 overflow-y-auto max-h-[500px]">
                  {queue.map((item) => {
                    const statusConfig = {
                      pending: {
                        badge: "bg-slate-50 text-slate-600 border border-slate-100",
                        text: "Ready to Ingest",
                        icon: <FileText className="h-5 w-5 text-slate-400" />
                      },
                      uploading: {
                        badge: "bg-blue-50 text-blue-700 border border-blue-100",
                        text: item.progressMsg,
                        icon: <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
                      },
                      success: {
                        badge: "bg-emerald-50 text-emerald-700 border border-emerald-100",
                        text: "Indexed Successfully",
                        icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      },
                      error: {
                        badge: "bg-red-50 text-red-700 border border-red-100",
                        text: item.errorMsg || "Failed to parse resume",
                        icon: <AlertCircle className="h-5 w-5 text-red-500" />
                      }
                    }[item.status];

                    return (
                      <div
                        key={item.id}
                        className={`p-4 flex items-center justify-between gap-4 transition hover:bg-slate-50/50 ${
                          item.status === "uploading" ? "bg-indigo-50/20" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="flex-shrink-0">
                            {statusConfig.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-slate-800 truncate" title={item.file.name}>
                                {item.file.name}
                              </p>
                              <span className="text-xs text-slate-400 flex-shrink-0">
                                ({(item.file.size / 1024 / 1024).toFixed(2)} MB)
                              </span>
                            </div>
                            
                            {/* Subtitle Status Msg */}
                            <p className={`text-xs mt-0.5 font-medium truncate ${
                              item.status === "error" ? "text-red-500" : 
                              item.status === "uploading" ? "text-blue-600" :
                              item.status === "success" ? "text-emerald-600" :
                              "text-slate-400"
                            }`}>
                              {statusConfig.text}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          {item.status === "pending" && (
                            <button
                              onClick={() => removeFile(item.id)}
                              disabled={isProcessing}
                              className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition disabled:opacity-50"
                              title="Remove from queue"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}

                          {item.status === "error" && (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => retryFile(item)}
                                disabled={isProcessing}
                                className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition disabled:opacity-50 flex items-center gap-1 text-xs font-bold"
                                title="Retry upload"
                              >
                                <RefreshCw className="h-3.5 w-3.5" /> Retry
                              </button>
                              <button
                                onClick={() => removeFile(item.id)}
                                disabled={isProcessing}
                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition disabled:opacity-50"
                                title="Remove from queue"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}

                          {item.status === "success" && (
                            <Link
                              to={`/resume/${item.resumeId}`}
                              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-xl text-xs transition flex items-center gap-1"
                            >
                              View Profile <ArrowRight className="h-3 w-3" />
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}