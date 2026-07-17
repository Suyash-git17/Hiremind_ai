import { Routes, Route, Navigate } from "react-router-dom";

import Upload from "../pages/Upload";
import Dashboard from "../pages/Dashboard";
import ResumeDetail from "../pages/ResumeDetail";
import Search from "../pages/Search";
import UploadJD from "../pages/UploadJD";
import NotFound from "../pages/NotFound";

export default function AppRouter() {
    return (
        <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            <Route path="/upload" element={<Upload />} />

            <Route path="/dashboard" element={<Dashboard />} />

            <Route
                path="/resume/:id"
                element={<ResumeDetail />}
            />

            <Route path="/search" element={<Search />} />

            <Route path="/match-jd" element={<UploadJD />} />

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
}