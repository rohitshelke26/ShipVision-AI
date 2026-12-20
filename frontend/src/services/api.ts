import axios from "axios";
import type { DetectionRecord, Health, Stats } from "../types";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:8000" : ""),
  timeout: 120_000,
});

export const imageUrl = (path: string) => `${api.defaults.baseURL}${path}`;

export async function fetchHealth() {
  return (await api.get<Health>("/api/health")).data;
}

export async function fetchStats() {
  return (await api.get<Stats>("/api/stats")).data;
}

export async function fetchHistory() {
  return (await api.get<DetectionRecord[]>("/api/history")).data;
}

export async function fetchRecord(id: string) {
  return (await api.get<DetectionRecord>(`/api/history/${id}`)).data;
}

export async function detectImage(file: File, confidence: number) {
  const body = new FormData();
  body.append("image", file);
  body.append("confidence", confidence.toString());
  return (await api.post<DetectionRecord>("/api/detect", body)).data;
}

export function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    return typeof detail === "string" ? detail : error.message;
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}
