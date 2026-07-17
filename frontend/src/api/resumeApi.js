import api from "./api";

export async function getResume(id) {
    const response = await api.get(`/resumes/${id}`);
    return response.data;
}

export async function getAllResumes() {
    const response = await api.get("/resumes");
    return response.data.resumes;
}

export async function uploadResume(file) {
    const form = new FormData();
    form.append("file", file);

    const response = await api.post(
        "/resumes/upload",
        form
    );

    return response.data;
}

export async function deleteResume(id) {
    const response = await api.delete(`/resumes/${id}`);
    return response.data;
}