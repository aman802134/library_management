import axios from "axios";
import type { AxiosRequestConfig, AxiosError } from "axios";
import toast from "react-hot-toast";

export const API_CONFIG: AxiosRequestConfig = {
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000",
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
};

export const axiosInstance = axios.create(API_CONFIG);

axiosInstance.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;

    if (status === 401) {
      toast.error("Session expired. Please login again.");
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        // Optional: window.location.href = '/login';
      }
    }

    if (status === 403) {
      toast.error("You are not authorized to perform this action.");
    }

    return Promise.reject(error);
  }
);
