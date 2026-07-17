import { useNavigate } from "react-router-dom";
import { Trash2, FileText, ArrowRight, User } from "lucide-react";
import toast from "react-hot-toast";
import useDashboard from "../hooks/useDashboard";
import { deleteResume } from "../api/resumeApi";
import PageContainer from "../components/layout/PageContainer";
import SectionTitle from "../components/ui/SectionTitle";
import StatCard from "../components/ui/StatCard";

export default function Dashboard() {
  const navigate = useNavigate();
  const { resumes, loading, loadDashboard } = useDashboard();

  const handleDelete = async (e, resumeId, candidateName) => {
    e.stopPropagation(); // Avoid navigating to the details page on row click

    const confirmDelete = window.confirm(
      `Are you sure you want to permanently delete ${candidateName || "this candidate"}'s resume and all its indexed vector data? This action cannot be undone.`
    );

    if (!confirmDelete) return;

    const deletePromise = deleteResume(resumeId);

    toast.promise(deletePromise, {
      loading: "Deleting resume and index points...",
      success: "Resume deleted successfully!",
      error: "Error deleting resume.",
    });

    try {
      await deletePromise;
      // Hot reload the list
      loadDashboard();
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  if (loading && resumes.length === 0) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-650"></div>
          <span className="text-slate-500 font-medium mt-4">Loading dashboard statistics...</span>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">overview of indexed candidate resumes</p>
        </div>
        <button
          onClick={() => navigate("/upload")}
          className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2.5 px-4 rounded-xl shadow-sm hover:shadow transition flex items-center gap-2"
        >
          Upload Resume
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
        <StatCard
          title="Total Candidates"
          value={resumes.length}
        />

        <StatCard
          title="Indexed (pgvector)"
          value={resumes.length}
        />

        <StatCard
          title="Extracted Knowledge"
          value={resumes.length * 6} // average chunks per resume
        />

        <StatCard
          title="Ingested Profiles"
          value={resumes.length}
        />
      </div>

      {/* Recent Resumes */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <SectionTitle className="mb-0">Indexed Resumes</SectionTitle>
          <span className="bg-indigo-50 text-indigo-700 text-xs px-2.5 py-1 rounded-full font-bold">
            {resumes.length} In Vector DB
          </span>
        </div>

        {resumes.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <div className="p-4 bg-slate-50 text-slate-400 rounded-full mb-3">
              <FileText className="h-8 w-8" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">No resumes uploaded yet</h3>
            <p className="text-slate-400 text-xs mt-1">Upload a PDF resume to start listing and searching</p>
            <button
              onClick={() => navigate("/upload")}
              className="mt-4 px-4 py-2 border border-slate-350 text-slate-700 font-semibold text-sm rounded-lg hover:bg-slate-50 transition"
            >
              Upload First CV
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 table-fixed">
              <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="text-left py-4 px-6 w-1/4">Candidate</th>
                  <th className="text-left py-4 px-6 w-1/3">Email</th>
                  <th className="text-left py-4 px-6 w-1/3">Resume ID</th>
                  <th className="text-right py-4 px-6 w-24">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-sm">
                {resumes.map((resume) => (
                  <tr
                    key={resume.resume_id}
                    onClick={() => navigate(`/resume/${resume.resume_id}`)}
                    className="group cursor-pointer hover:bg-slate-50/70 transition-all duration-150"
                  >
                    <td className="py-4 px-6 font-medium text-slate-800">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-slate-150 flex items-center justify-center text-slate-600 text-xs font-bold uppercase">
                          {resume.candidate_name?.charAt(0) || <User className="h-4 w-4" />}
                        </div>
                        <span className="truncate max-w-[200px]" title={resume.candidate_name}>
                          {resume.candidate_name || "Unknown Candidate"}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-slate-600 truncate" title={resume.email}>
                      {resume.email || "No email provided"}
                    </td>

                    <td className="py-4 px-6 text-xs text-slate-400 font-mono truncate" title={resume.resume_id}>
                      {resume.resume_id}
                    </td>

                    <td className="py-4 px-6 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/resume/${resume.resume_id}`)}
                          className="p-1 px-2.5 bg-slate-50 hover:bg-indigo-50 text-slate-400 group-hover:text-indigo-600 rounded text-xs font-semibold border border-slate-150 hover:border-indigo-200 transition flex items-center gap-1.5"
                        >
                          View <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(e, resume.resume_id, resume.candidate_name)}
                          className="p-1.5 text-slate-350 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Delete Resume"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageContainer>
  );
}