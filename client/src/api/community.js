import api from "./axios";
export const getPosts = (params, signal) =>
  api.get("/community", { params, signal, timeout: 15000 });
export const createPost = (data) => api.post("/community", data);
export const likePost = (id) => api.put(`/community/${id}/like`);
