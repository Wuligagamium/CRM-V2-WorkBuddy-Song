"use client";

import AuthGuard from "@/components/auth-guard";
import Sidebar from "@/components/sidebar";
import type { ReactNode } from "react";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <div className="grid min-h-screen grid-cols-[244px_minmax(0,1fr)] max-[760px]:block">
        <Sidebar />
        <main className="min-w-0 bg-[#f8fafc] p-[22px] max-[760px]:px-4 max-[760px]:py-5">
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
