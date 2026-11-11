import { toast } from "sonner";
import { api } from "./api";

// Saves a real-exam-mode result (with everything needed to review it later)
export const saveHistory = (body) =>
  api.post("/history", body).then(() => toast.success("Saved to your mock test history")).catch(() => toast.error("Could not save this result to your history."));

export const fmtScore = (exam, v) => (v === null || v === undefined ? "—" : exam === "ielts" ? Number(v).toFixed(1) : v);

export const newMockId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
