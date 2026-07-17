import { useParams, useNavigate } from "react-router-dom";
import { Trash2, Phone, Mail, Globe, GitBranch, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import useResume from "../hooks/useResume";
import { deleteResume } from "../api/resumeApi";
import PageContainer from "../components/layout/PageContainer";
import SectionTitle from "../components/ui/SectionTitle";

export default function ResumeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { resume, loading } = useResume(id);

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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-slate-650 bg-slate-50/50 p-4 border border-slate-100 rounded-xl">
              {resume.email && (
                <a href={`mailto:${resume.email}`} className="flex items-center gap-2 hover:text-indigo-600 transition text-sm">
                  <Mail className="h-4 w-4 text-slate-405 flex-shrink-0" />
                  <span className="truncate">{resume.email}</span>
                </a>
              )}
              {resume.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-slate-405 flex-shrink-0" />
                  <span>{resume.phone}</span>
                </div>
              )}
              {resume.linkedin && (
                <a href={resume.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-indigo-600 transition text-sm">
                  <Globe className="h-4 w-4 text-slate-405 flex-shrink-0" />
                  <span>LinkedIn Profile</span>
                </a>
              )}
              {resume.github && (
                <a href={resume.github} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-indigo-600 transition text-sm">
                  <GitBranch className="h-4 w-4 text-slate-405 flex-shrink-0" />
                  <span>GitHub Profile</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Note on Extracted Metadata fields */}
        <div className="bg-white p-6 rounded-2xl border border-slate-205 shadow-sm">
          <h3 className="font-bold text-slate-900 text-lg mb-3">Extracted Bio-Data</h3>
          <p className="text-slate-500 text-sm leading-relaxed mb-4">
            Below is the structured candidate profile metadata extracted from the parser. To query the full contents of custom projects, education, and professional experience, use the Semantic Search matching search bar.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">GitHub Connected</span>
              <span className="text-sm font-semibold text-slate-700">{resume.github ? "Yes" : "Not Provided"}</span>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">LinkedIn Connected</span>
              <span className="text-sm font-semibold text-slate-700">{resume.linkedin ? "Yes" : "Not Provided"}</span>
            </div>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}