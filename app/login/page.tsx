"use client";

import type { FormEvent, ReactNode } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

function Icon({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      className={`h-[17px] w-[17px] fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] ${className}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated } = useAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // 如果已登录，直接跳转
  if (isAuthenticated) {
    router.replace("/");
    return null;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!phone.trim() || !password.trim()) {
      setError("请输入手机号和密码");
      return;
    }

    setLoading(true);
    try {
      await login(phone.trim(), password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f8fafc] px-4">
      {/* 背景装饰 */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at top left, rgba(37, 99, 235, 0.08), transparent 32rem), linear-gradient(180deg, #f8fbff 0%, #f8fafc 42%, #eef4fb 100%)",
        }}
      />

      {/* 登录卡片 */}
      <div className="relative w-full max-w-[400px] rounded-[12px] border border-slate-200 bg-white px-8 pb-8 pt-10">
        {/* Logo 区域 */}
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="grid h-[54px] w-[54px] place-items-center rounded-[12px] bg-gradient-to-br from-blue-500 to-emerald-500 shadow-[0_14px_28px_rgba(37,99,235,0.28)]">
            <Icon className="h-7 w-7 text-white">
              <path d="M9 5h6" />
              <path d="M9 9h6" />
              <path d="M9 13h4" />
              <path d="M5 3h14v18H5z" />
            </Icon>
          </div>
          <h1 className="m-0 text-xl font-extrabold text-[#0f172a]">CRM Console</h1>
          <p className="m-0 text-[13px] text-slate-400">销售增长工作台</p>
        </div>

        <form className="grid gap-4" onSubmit={handleSubmit}>
          {error ? (
            <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-bold text-[#dc2626]">
              {error}
            </div>
          ) : null}

          <div className="min-w-0">
            <label
              className="mb-[5px] block text-[11px] font-extrabold text-slate-700"
              htmlFor="phone"
            >
              手机号
            </label>
            <input
              className="h-10 w-full rounded-[8px] border border-slate-300 bg-white px-3 text-[13px] text-[#0f172a] outline-none transition duration-200 focus:border-[#2563eb] focus:ring-4 focus:ring-blue-600/15"
              id="phone"
              type="text"
              placeholder="请输入手机号"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={loading}
              autoFocus
            />
          </div>

          <div className="min-w-0">
            <label
              className="mb-[5px] block text-[11px] font-extrabold text-slate-700"
              htmlFor="password"
            >
              密码
            </label>
            <input
              className="h-10 w-full rounded-[8px] border border-slate-300 bg-white px-3 text-[13px] text-[#0f172a] outline-none transition duration-200 focus:border-[#2563eb] focus:ring-4 focus:ring-blue-600/15"
              id="password"
              type="password"
              placeholder="请输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          <button
            className="mt-2 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-[#2563eb] bg-[#2563eb] px-3 text-[13px] font-bold text-white shadow-[0_12px_26px_rgba(37,99,235,0.22)] transition duration-200 hover:bg-[#1d4ed8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-600/15 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? "登录中..." : "登 录"}
          </button>
        </form>
      </div>
    </div>
  );
}
