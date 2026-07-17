import api from "./api";

export async function getDashboardStats() {
  const response = await api.get("/resumes");
  return response.data;
}