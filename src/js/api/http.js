import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5174";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    "Content-Type": "application/json"
  }
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ECONNABORTED") {
      return Promise.reject(new Error("Request timed out. Check if json-server is running on port 5174."));
    }
    if (!error.response) {
      return Promise.reject(new Error("Cannot connect to SolidBank API (http://localhost:5174). Start json-server with `npm run api`."));
    }
    const status = error.response.status;
    return Promise.reject(new Error(`API error (${status}): ${error.response.statusText || "Request failed"}`));
  }
);
