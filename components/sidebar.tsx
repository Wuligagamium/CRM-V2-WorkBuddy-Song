"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import UserCenter from "@/components/user-center";

/* ─── 小图标 ─── */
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

/* ─── 导航项 ─── */
function NavItem({
  label,
  href,
  active,
  children,
}: {
  label: string;
  href: string;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex min-h-[40px] items-center gap-2.5 rounded-[8px] border px-[11px] py-[9px] text-[13px] font-normal transition-[background,color,border-color] duration-[180ms] ${
        active
          ? "border-[rgba(96,165,250,0.45)] bg-[rgba(37,99,235,0.2)] text-white"
          : "border-transparent text-[#cbd5e1] hover:bg-white/5 hover:text-white"
      }`}
    >
      <Icon>{children}</Icon>
      {label}
    </Link>
  );
}

/* ─── 导航菜单配置 ─── */
const NAV_ITEMS = [
  {
    label: "数据仪表盘",
    href: "/dashboard",
    icon: (
      <>
        <path d="M4 13h6V4H4z" />
        <path d="M14 20h6V4h-6z" />
        <path d="M4 20h6v-3H4z" />
      </>
    ),
  },
  {
    label: "线索管理",
    href: "/",
    icon: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
        <path d="M8 13h8" />
        <path d="M8 17h5" />
      </>
    ),
  },
  {
    label: "商品管理",
    href: "/products",
    icon: (
      <>
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <path d="M3.27 6.96 12 12.01l8.73-5.05" />
        <path d="M12 22.08V12" />
      </>
    ),
  },
  {
    label: "订单管理",
    href: "/orders",
    icon: (
      <>
        <path d="M9 11h6" />
        <path d="M9 15h6" />
        <path d="M8 3h8l2 3v15H6V6z" />
      </>
    ),
  },
  {
    label: "角色管理",
    href: "/roles",
    icon: (
      <>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
  },
  {
    label: "账号管理",
    href: "/accounts",
    icon: (
      <>
        <path d="M20 21a8 8 0 0 0-16 0" />
        <circle cx="12" cy="7" r="4" />
      </>
    ),
  },
];

/* ─── 主侧边栏组件 ─── */
export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="sticky top-0 flex h-screen flex-col border-r border-white/10 bg-[#0f172a] px-4 py-[22px] text-[#e2e8f0] max-[760px]:relative max-[760px]:h-auto max-[760px]:flex-row max-[760px]:flex-wrap max-[760px]:p-4"
      aria-label="主导航"
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-2 pb-6 max-[760px]:px-1 max-[760px]:pb-3.5">
        <div className="grid h-[42px] w-[42px] place-items-center rounded-[8px] bg-gradient-to-br from-blue-500 to-emerald-500 shadow-[0_14px_28px_rgba(37,99,235,0.28)]">
          <Icon className="h-6 w-6">
            <path d="M9 5h6" />
            <path d="M9 9h6" />
            <path d="M9 13h4" />
            <path d="M5 3h14v18H5z" />
          </Icon>
        </div>
        <div>
          <p className="m-0 text-[15px] font-extrabold leading-tight text-white">
            CRM Console
          </p>
          <p className="mt-1 text-[11px] text-[#94a3b8]">销售增长工作台</p>
        </div>
      </div>

      {/* 菜单标题 */}
      <div className="px-2.5 pb-2.5 text-xs font-bold text-[#64748b] max-[760px]:hidden">
        业务菜单
      </div>

      {/* 导航项 */}
      <nav className="mt-2 grid gap-1.5 max-[760px]:grid-cols-5 max-[760px]:gap-2">
        {NAV_ITEMS.map((item) => (
          <NavItem
            key={item.href}
            label={item.label}
            href={item.href}
            active={pathname === item.href}
          >
            {item.icon}
          </NavItem>
        ))}
      </nav>

      {/* 用户中心 */}
      <UserCenter />
    </aside>
  );
}
