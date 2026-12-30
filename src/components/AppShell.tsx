"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Bookmark,
  BookOpen,
  Bot,
  Brain,
  ClipboardCheck,
  Dna,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Network,
  NotebookPen,
  Repeat,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Timer,
  X,
} from "lucide-react";
import { cn } from "@/lib/format";

export interface ShellUser {
  id: number;
  name: string;
  email: string;
  role: "student" | "admin";
  target_exam_id: number | null;
}

interface NotificationRow {
  id: number;
  title: string;
  body: string;
  link: string;
  is_read: number;
  created_at: string;
}

const NAV_GROUPS = [
  {
    label: "Study",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/exams", label: "Exam Library", icon: BookOpen },
      { href: "/practice", label: "Practice Zone", icon: Target },
      { href: "/pyq", label: "Question Bank", icon: Sparkles },
      { href: "/mock-tests", label: "Mock Tests", icon: ClipboardCheck },
    ],
  },
  {
    label: "Intelligence",
    items: [
      { href: "/exam-dna", label: "Exam DNA & Trends", icon: Dna },
      { href: "/concept-map", label: "Concept Map", icon: Network },
      { href: "/adaptive", label: "Adaptive Engine", icon: Activity },
      { href: "/revision", label: "Smart Revision", icon: Repeat },
      { href: "/tutor", label: "AI Tutor", icon: Bot },
    ],
  },
  {
    label: "Workspace",
    items: [
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
      { href: "/notes", label: "Personal Notes", icon: NotebookPen },
      { href: "/study-timer", label: "Study Timer", icon: Timer },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AppShell({
  user,
  aiConfigured,
  children,
}: {
  user: ShellUser;
  aiConfigured: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [dark, setDark] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("examprep_theme") : null;
    if (saved === "dark") {
      document.documentElement.classList.add("dark");
      setDark(true);
    }
    fetch("/api/notifications")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setNotifications(d.notifications ?? []);
          setUnread(d.unreadCount ?? 0);
        }
      })
      .catch(() => {});
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("examprep_theme", next ? "dark" : "light");
  }

  async function markAllRead() {
    const r = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    if (r.ok) {
      setUnread(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const navContent = (
    <div className="flex h-full flex-col bg-[#0b1120] text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <Link href="/dashboard" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-none text-white">ExamPrep AI</p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-widest text-indigo-300">Web Platform</p>
          </div>
        </Link>
        <button onClick={() => setOpen(false)} className="rounded-md p-1 text-slate-400 hover:text-white lg:hidden" aria-label="Close navigation">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + "/");
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm font-medium transition",
                      active ? "bg-indigo-600/20 text-indigo-300 ring-1 ring-inset ring-indigo-500/30" : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                    {item.href === "/tutor" && (
                      <span
                        title={aiConfigured ? "Gemini AI connected" : "GEMINI_API_KEY not configured"}
                        className={cn("ml-auto h-2 w-2 rounded-full", aiConfigured ? "bg-emerald-400" : "bg-amber-400")}
                      />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {user.role === "admin" && (
          <div>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">Administration</p>
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm font-medium transition",
                pathname.startsWith("/admin")
                  ? "bg-indigo-600/20 text-indigo-300 ring-1 ring-inset ring-indigo-500/30"
                  : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
              )}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Studio</span>
            </Link>
          </div>
        )}
      </nav>

      <div className="border-t border-slate-800 p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-sm font-semibold text-indigo-300">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-400">
              {user.role === "admin" ? "Admin" : "Student"} · {user.email}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          {loggingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-64">{navContent}</aside>

      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[80vw]">{navContent}</aside>
        </div>
      )}

      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button onClick={() => setOpen(true)} className="rounded-lg border border-slate-200 p-1.5 text-slate-700 lg:hidden" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-slate-900 lg:hidden">ExamPrep AI</span>
            <span className="hidden text-xs font-medium text-slate-500 lg:inline">
              Signed in as <strong className="text-slate-800">{user.name}</strong>
            </span>
          </div>

          <div className="relative flex items-center gap-2">
            <Link
              href="/settings"
              className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 sm:flex"
              title="Profile & settings"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-32 truncate">{user.name}</span>
              <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                {user.role}
              </span>
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label="Toggle dark mode"
              title="Toggle light/dark mode"
            >
              {dark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-11 z-40 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">Notifications</span>
                  {unread > 0 && (
                    <button type="button" onClick={markAllRead} className="text-[11px] font-medium text-indigo-600 hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500">No notifications yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link || "/dashboard"}
                        onClick={() => setNotifOpen(false)}
                        className={cn(
                          "block rounded-lg border p-2.5 text-xs transition hover:border-indigo-300",
                          n.is_read ? "border-slate-100 bg-slate-50/50" : "border-indigo-200 bg-indigo-50/50"
                        )}
                      >
                        <p className="font-semibold text-slate-900">{n.title}</p>
                        <p className="mt-0.5 text-slate-600">{n.body}</p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
