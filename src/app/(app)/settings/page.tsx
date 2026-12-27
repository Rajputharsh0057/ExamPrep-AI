"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button, Card, ErrorBanner, Input, LoadingState, PageHeader, Select } from "@/components/ui";

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [targetExamId, setTargetExamId] = useState("");
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState("90");
  const [examDate, setExamDate] = useState("");
  const [exams, setExams] = useState<Array<{ id: number; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/exams").then((r) => r.json()),
    ])
      .then(([me, ex]) => {
        if (me.user) {
          setName(me.user.name);
          setEmail(me.user.email);
          setRole(me.user.role);
          setTargetExamId(me.user.target_exam_id ? String(me.user.target_exam_id) : "");
          setDailyGoalMinutes(String(me.user.daily_goal_minutes ?? 90));
          setExamDate(me.user.exam_date || "");
        }
        setExams(ex.exams ?? []);
      })
      .catch(() => setError("Failed to load profile"))
      .finally(() => setLoading(false));
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          targetExamId: targetExamId ? Number(targetExamId) : null,
          dailyGoalMinutes: Number(dailyGoalMinutes),
          examDate: examDate || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to save settings");
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState />;

  return (
    <div className="max-w-2xl">
      <PageHeader title="Account & Study Settings" description="Saved directly to the users table in the database." />

      <Card className="p-6">
        <form onSubmit={saveProfile} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          {saved && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Settings saved to database.
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Email (read-only)</label>
            <Input value={email} disabled className="bg-slate-50" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Role</label>
            <Input value={role} disabled className="bg-slate-50 capitalize" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Full name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Target exam</label>
            <Select value={targetExamId} onChange={(e) => setTargetExamId(e.target.value)}>
              <option value="">None</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.name}</option>
              ))}
            </Select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Daily goal (minutes)</label>
              <Input type="number" min={15} max={720} value={dailyGoalMinutes} onChange={(e) => setDailyGoalMinutes(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Target exam date</label>
              <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            </div>
          </div>

          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</Button>
        </form>
      </Card>
    </div>
  );
}
