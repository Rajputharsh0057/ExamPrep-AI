import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "ExamPrep AI — Adaptive Competitive Exam Preparation Platform",
  description:
    "Full-stack competitive exam prep website with FTS5 question bank, CBT Mock Test Engine, Exam DNA analytics, Concept Dependency DAG, IRT Adaptive Engine, SM-2 Smart Revision, and Gemini AI Tutor.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
