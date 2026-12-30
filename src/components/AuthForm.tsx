"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Brain, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button, Card, ErrorBanner, Input, Select } from "./ui";

interface ExamOption {
  id: number;
  name: string;
  short_name: string;
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [targetExamId, setTargetExamId] = useState<string>("");
  const [exams, setExams] = useState<ExamOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mode === "register") {
      fetch("/api/exams")
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.exams)) {
            setExams(d.exams);
            if (d.exams[0]) setTargetExamId(String(d.exams[0].id));
          }
        })
        .catch(() => {});
    }
  }, [mode]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (mode === "register") {
      if (name.trim().length < 2) {
        setError("Please enter your full name (at least 2 characters).");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { email: email.trim(), password }
          : { name: name.trim(), email: email.trim(), password, targetExamId: targetExamId ? Number(targetExamId) : null };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Check that the server is running.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Link href="/" className="mb-6 flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
          <Brain className="h-6 w-6" />
        </div>
        <span className="text-xl font-bold tracking-tight text-slate-900">ExamPrep AI</span>
      </Link>

      <Card className="w-full max-w-md p-7">
        <h1 className="text-xl font-bold text-slate-900">
          {mode === "login" ? "Login to your account" : "Register your study account"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {mode === "login"
            ? "Access your saved tests, concept mastery graph, and SM-2 revision queue."
            : "Backed by real SQLite sessions & scrypt password hashing."}
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          {error && <ErrorBanner message={error} />}

          {mode === "register" && (
            <div>
              <label htmlFor="name" className="mb-1 block text-xs font-medium text-slate-700">
                Full name
              </label>
              <Input
                id="name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                autoComplete="name"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="mb-1 block text-xs font-medium text-slate-700">
              Email address
            </label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-medium text-slate-700">
              Password
            </label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={mode === "register" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "register" ? "At least 8 characters" : "Enter your password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800"
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mode === "register" && (
            <div>
              <label htmlFor="confirmPassword" className="mb-1 block text-xs font-medium text-slate-700">
                Confirm password
              </label>
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                autoComplete="new-password"
              />
            </div>
          )}

          {mode === "register" && exams.length > 0 && (
            <div>
              <label htmlFor="exam" className="mb-1 block text-xs font-medium text-slate-700">
                Target exam
              </label>
              <Select id="exam" value={targetExamId} onChange={(e) => setTargetExamId(e.target.value)}>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full" size="lg">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login" ? "Login" : "Create account"}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-600">
          {mode === "login" ? (
            <>
              New here?{" "}
              <Link href="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
                Register an account
              </Link>
            </>
          ) : (
            <>
              Already registered?{" "}
              <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
                Login
              </Link>
            </>
          )}
        </p>
      </Card>

      <Link href="/" className="mt-4 text-xs font-medium text-slate-500 hover:text-slate-800">
        ← Back to ExamPrep AI home
      </Link>
    </div>
  );
}
