import { useEffect, useState } from "react";
import { getDashboardStats } from "../api/dashboardApi";

export default function useDashboard() {
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      const data = await getDashboardStats();

      console.log("Dashboard API:", data);

      setResumes(data.resumes || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return {
    resumes,
    loading,
    loadDashboard,
  };
}