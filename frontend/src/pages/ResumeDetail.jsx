import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Trash2, Phone, Mail, Globe, GitBranch, ArrowLeft, FileText, Download, Eye, X } from "lucide-react";
import toast from "react-hot-toast";
import useResume from "../hooks/useResume";
import { deleteResume } from "../api/resumeApi";
import PageContainer from "../components/layout/PageContainer";
import SectionTitle from "../components/ui/SectionTitle";

export default function ResumeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { resume, loading } = useResume(id);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleDelete = async () => {
    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete ${resume?.candidate_name || "this candidate"}'s resume and all its indexed vector data? This action cannot be undone.`
    );

    if (!confirmDelete) return;

    const deletePromise = deleteResume(id);

    toast.promise(deletePromise, {
      loading: "Deleting resume data from all systems...",
      success: "Resume deleted successfully!",
      error: "Error deleting resume.",
    });

    try {
      await deletePromise;
      navigate("/dashboard");
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  if (loading) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <span className="text-slate-500 font-medium mt-4">Loading candidate profile...</span>
        </div>
      </PageContainer>
    );
  }

  if (!resume) {
    return (
      <PageContainer>
        <div className="p-8 text-center bg-white rounded-xl shadow border border-slate-200">
          <SectionTitle>Resume Not Found</SectionTitle>
          <p className="text-slate-500 mb-6">The requested resume ID may have been deleted or does not exist.</p>
          <button
            onClick={() => navigate("/dashboard")}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2.5 rounded-lg transition"
          >
            Back to Dashboard
          </button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="max-w-4xl mx-auto">
        {/* Navigation & Actions Header */}
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm font-semibold transition"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </button>
          
          <button
            onClick={handleDelete}
            className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 hover:border-red-300 font-semibold text-xs px-3.5 py-2 rounded-xl shadow-sm hover:shadow transition flex items-center gap-2"
          >
            <Trash2 className="h-4 w-4" /> Delete Resume
          </button>
        </div>

        {/* Profile Card */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {resume.candidate_name}
                </h1>
                <span className="bg-indigo-50 text-indigo-700 font-semibold text-xs px-2.5 py-1 rounded-full uppercase tracking-wider">
                  Indexed
                </span>
              </div>
              <p className="font-mono text-xs text-slate-400">ID: {resume.resume_id}</p>
            </div>

            {/* Contact Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-slate-600 bg-slate-50/50 p-4 border border-slate-100 rounded-xl">
              {resume.email && (
                <a href={`mailto:${resume.email}`} className="flex items-center gap-2 hover:text-indigo-600 transition text-sm">
                  <Mail className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span className="truncate">{resume.email}</span>
                </a>
              )}
              {resume.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span>{resume.phone}</span>
                </div>
              )}
              {resume.linkedin && (
                <a href={resume.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-indigo-600 transition text-sm">
                  <Globe className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span>LinkedIn Profile</span>
                </a>
              )}
              {resume.github && (
                <a href={resume.github} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-indigo-600 transition text-sm">
                  <GitBranch className="h-4 w-4 text-slate-400 flex-shrink-0" />
                  <span>GitHub Profile</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Resume Download & Preview Action Box */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm text-center">
          <div className="flex flex-col items-center justify-center py-6">
            <div className="p-4 bg-indigo-50 text-indigo-600 rounded-full mb-4">
              <FileText className="h-10 w-10" />
            </div>
            <h3 className="font-bold text-slate-900 text-xl mb-2">Original Resume Document</h3>
            <p className="text-slate-500 text-sm leading-relaxed max-w-md mb-6">
              Download or preview the original PDF file of {resume.candidate_name}'s resume.
            </p>
            {resume.pdf_url ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={async () => {
                    try {
                      const res = await fetch(resume.pdf_url);
                      const blob = await res.blob();
                      const url = window.URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = `Resume_${resume.candidate_name.replace(/\s+/g, "_")}.pdf`;
                      document.body.appendChild(link);
                      link.click();
                      link.remove();
                      window.URL.revokeObjectURL(url);
                    } catch {
                      window.open(resume.pdf_url, "_blank");
                    }
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-6 rounded-xl shadow-sm hover:shadow transition-all inline-flex items-center gap-2"
                >
                  <Download className="h-4 w-4" /> Download PDF
                </button>
                <button
                  onClick={() => setPreviewOpen(true)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 px-6 rounded-xl transition-all inline-flex items-center gap-2 border border-slate-200"
                >
                  <Eye className="h-4 w-4" /> Preview PDF
                </button>
              </div>
            ) : (
              <span className="text-red-500 font-medium text-sm">
                No PDF file linked to this resume. Please re-upload to generate a download link.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* PDF Preview Modal */}
      {previewOpen && resume.pdf_url && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ backgroundColor: "rgba(15, 23, 42, 0.75)" }}
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="relative bg-white rounded-2xl shadow-2xl flex flex-col"
            style={{ width: "90vw", height: "90vh", maxWidth: "1100px" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{resume.candidate_name}</h3>
                  <p className="text-slate-400 text-xs">Original Resume Document</p>
                </div>
              </div>
              <button
                onClick={() => setPreviewOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* PDF iframe */}
            <div className="flex-1 overflow-hidden rounded-b-2xl">
              <iframe
                src={`${resume.pdf_url}#toolbar=1&navpanes=0`}
                title={`Resume - ${resume.candidate_name}`}
                className="w-full h-full border-0"
                style={{ minHeight: 0 }}
              />
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}