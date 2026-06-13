"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

export type RolePermission = {
  page: string;
  functions: string[];
  dataScope: "全部" | "仅自己";
};

export type Role = {
  id: string;
  createdAt: string;
  name: string;
  permissions: RolePermission[];
};

type Filters = {
  name: string;
};

const pageSize = 10;

/** 系统所有可配置的一级导航页面 */
const AVAILABLE_PAGES = [
  "数据仪表盘",
  "线索管理",
  "商品管理",
  "订单管理",
  "角色管理",
  "账号管理",
];

const AVAILABLE_FUNCTIONS = ["查看", "修改", "增加", "删除"];

const emptyFilters: Filters = { name: "" };

function formatDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function createRoleId(roles: Role[]) {
  const n = roles.length + 1;
  return `ROLE${String(n).padStart(3, "0")}`;
}

async function persistRoles(method: "POST" | "PUT" | "DELETE", payload: unknown) {
  const res = await fetch("/api/roles", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.message ?? "保存角色数据失败");
  }
  return (await res.json()) as { roles: Role[] };
}

function PermTag({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-crm-primary leading-5">
      {children}
    </span>
  );
}

export default function RoleManagementPage({ roles }: { roles: Role[] }) {
  const [roleRows, setRoleRows] = useState<Role[]>(roles);
  const [draftName, setDraftName] = useState("");
  const [filterName, setFilterName] = useState("");
  const [deleteRole, setDeleteRole] = useState<Role | null>(null);
  const [renameRole, setRenameRole] = useState<Role | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [permRole, setPermRole] = useState<Role | null>(null);
  const [permDraft, setPermDraft] = useState<RolePermission[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredRoles = useMemo(() => {
    if (!filterName.trim()) return roleRows;
    return roleRows.filter((r) => r.name.includes(filterName.trim()));
  }, [filterName, roleRows]);

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const pageRoles = filteredRoles.slice(startIndex, startIndex + pageSize);
  const displayStart = filteredRoles.length === 0 ? 0 : startIndex + 1;
  const displayEnd = Math.min(startIndex + pageSize, filteredRoles.length);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  function openPermModal(role: Role) {
    setErrorMessage("");
    setPermRole(role);
    setPermDraft(role.permissions.map((p) => ({ ...p, functions: [...p.functions] })));
  }

  function togglePage(page: string, checked: boolean) {
    setPermDraft((prev) => {
      if (checked) {
        if (prev.some((p) => p.page === page)) return prev;
        return [
          ...prev,
          { page, functions: ["查看"], dataScope: "全部" },
        ];
      }
      return prev.filter((p) => p.page !== page);
    });
  }

  function toggleFunction(page: string, fn: string, checked: boolean) {
    setPermDraft((prev) =>
      prev.map((p) => {
        if (p.page !== page) return p;
        const nextFns = checked
          ? [...p.functions, fn]
          : p.functions.filter((f) => f !== fn);
        return { ...p, functions: nextFns };
      }),
    );
  }

  function setDataScope(page: string, scope: "全部" | "仅自己") {
    setPermDraft((prev) =>
      prev.map((p) => (p.page === page ? { ...p, dataScope: scope } : p)),
    );
  }

  function isPageChecked(page: string) {
    return permDraft.some((p) => p.page === page);
  }

  function getPermForPage(page: string) {
    return permDraft.find((p) => p.page === page);
  }

  /* ——— 修改角色名 ——— */
  async function handleRename() {
    if (!renameRole || !renameValue.trim()) return;
    setIsSaving(true);
    setErrorMessage("");
    try {
      const updated: Role = { ...renameRole, name: renameValue.trim() };
      const result = await persistRoles("PUT", updated);
      setRoleRows(result.roles);
      setRenameRole(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "修改失败");
    } finally {
      setIsSaving(false);
    }
  }

  /* ——— 修改权限 ——— */
  async function handlePermSubmit() {
    if (!permRole) return;
    setIsSaving(true);
    setErrorMessage("");
    try {
      const updated: Role = { ...permRole, permissions: permDraft };
      const result = await persistRoles("PUT", updated);
      setRoleRows(result.roles);
      setPermRole(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "保存权限失败");
    } finally {
      setIsSaving(false);
    }
  }

  /* ——— 新增 ——— */
  async function handleAdd() {
    if (!addName.trim()) return;
    setIsSaving(true);
    setErrorMessage("");
    try {
      const newRole: Role = {
        id: createRoleId(roleRows),
        createdAt: formatDate(),
        name: addName.trim(),
        permissions: [],
      };
      const result = await persistRoles("POST", newRole);
      setRoleRows(result.roles);
      setAddName("");
      setIsAddOpen(false);
      setCurrentPage(1);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "新增失败");
    } finally {
      setIsSaving(false);
    }
  }

  /* ——— 删除 ——— */
  async function confirmDelete() {
    if (!deleteRole) return;
    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistRoles("DELETE", { id: deleteRole.id });
      setRoleRows(result.roles);
      setDeleteRole(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "删除失败");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      {/* ===== 主区域 ===== */}
        <header className="mb-4 flex items-start justify-between gap-5 max-[760px]:flex-col max-[760px]:items-stretch">
          <div>
            <h1 className="m-0 text-[30px] font-bold leading-[1.16] text-[#1e293b] max-[760px]:text-2xl">
              角色与权限管理
            </h1>
            <p className="mt-2 max-w-[720px] text-[13px] leading-[1.65] text-slate-500">
              管理系统角色及其页面访问权限、功能操作权限与数据查看范围。
            </p>
          </div>
          <Button onClick={() => setIsAddOpen(true)}>
            <Icon><path d="M12 5v14" /><path d="M5 12h14" /></Icon>
            新增角色
          </Button>
        </header>

        {errorMessage ? (
          <div className="mb-3 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-bold text-[#dc2626]">
            {errorMessage}
          </div>
        ) : null}

        <section
          className="overflow-hidden rounded-[8px] border border-slate-200 bg-white/90"
          aria-label="角色数据"
        >
          {/* 筛选区 */}
          <div className="border-b border-slate-200 bg-gradient-to-b from-white to-[#f8fbff] p-4">
            <form
              className="flex items-end gap-2 max-[760px]:flex-col"
              onSubmit={(e) => {
                e.preventDefault();
                setFilterName(draftName.trim());
                setCurrentPage(1);
              }}
            >
              <Field label="角色名称" htmlFor="roleName">
                <input
                  className="crm-control"
                  id="roleName"
                  type="search"
                  placeholder="输入角色名称"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                />
              </Field>
              <Button type="submit">
                <Icon><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></Icon>
                查询
              </Button>
            </form>
          </div>

          {/* 表格 */}
          <div className="w-full overflow-x-auto bg-white">
            <table className="w-full table-fixed border-collapse">
              <thead>
                <tr className="[&>th]:border-b [&>th]:border-slate-200 [&>th]:bg-slate-50 [&>th]:px-2.5 [&>th]:py-3 [&>th]:text-left [&>th]:text-[11px] [&>th]:font-extrabold [&>th]:text-slate-600">
                  <th className="w-[14%]">创建时间</th>
                  <th className="w-[14%]">角色名</th>
                  <th className="w-[auto]">角色权限</th>
                  <th className="w-[260px] text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {pageRoles.map((role) => (
                  <tr
                    className="[&>td]:overflow-hidden [&>td]:whitespace-nowrap [&>td]:border-b [&>td]:border-slate-200 [&>td]:px-2.5 [&>td]:py-3 [&>td]:text-[13px] [&>td]:font-normal [&>td]:text-slate-800 [&>td]:text-ellipsis"
                    key={role.id}
                  >
                    <td className="text-slate-500">{role.createdAt}</td>
                    <td className="font-extrabold text-[#1e293b]">{role.name}</td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {role.permissions.length === 0 ? (
                          <span className="text-[11px] text-slate-400">未配置</span>
                        ) : (
                          role.permissions.map((p) => (
                            <PermTag key={p.page}>
                              {p.page}（{p.functions.join("、")}，{p.dataScope}）
                            </PermTag>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="!overflow-visible text-right">
                      <div className="flex justify-end gap-[5px]">
                        <IconButton
                          label="修改角色名"
                          onClick={() => {
                            setErrorMessage("");
                            setRenameRole(role);
                            setRenameValue(role.name);
                          }}
                        >
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                          <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z" />
                        </IconButton>
                        <IconButton label="修改权限" onClick={() => openPermModal(role)}>
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        </IconButton>
                        <IconButton
                          label="删除"
                          danger
                          onClick={() => setDeleteRole(role)}
                        >
                          <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
                {pageRoles.length === 0 ? (
                  <tr>
                    <td className="border-b border-slate-200 px-4 py-10 text-center text-[13px] text-slate-400" colSpan={4}>
                      没有匹配的角色数据
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          {/* 分页 */}
          <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-white px-4 py-3 max-[760px]:flex-col max-[760px]:items-stretch">
            <div className="text-xs text-slate-400">
              共 <strong className="font-extrabold text-[#1e293b]">{filteredRoles.length}</strong> 条筛选结果，
              当前展示 <strong className="font-extrabold text-[#1e293b]">{displayStart}-{displayEnd}</strong> 条
            </div>
            {totalPages > 1 ? (
              <div className="flex items-center gap-1.5 max-[760px]:justify-end" aria-label="分页">
                <PageButton disabled={currentPage === 1} label="上一页" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>&lt;</PageButton>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <PageButton active={page === currentPage} key={page} onClick={() => setCurrentPage(page)}>{page}</PageButton>
                ))}
                <PageButton disabled={currentPage === totalPages} label="下一页" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>&gt;</PageButton>
              </div>
            ) : null}
          </div>
        </section>

      {/* ===== 修改角色名弹窗 ===== */}
      <Modal title="修改角色名" open={Boolean(renameRole)} onClose={() => setRenameRole(null)}>
        <div className="grid gap-3">
          <Field label="角色名称" htmlFor="rename">
            <input className="crm-control" id="rename" value={renameValue} onChange={(e) => setRenameValue(e.target.value)} disabled={isSaving} />
          </Field>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRenameRole(null)}>取消</Button>
            <Button onClick={handleRename} disabled={isSaving || !renameValue.trim()}>
              {isSaving ? "修改中..." : "确认"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ===== 权限设置弹窗 ===== */}
      <Modal title={`权限设置 — ${permRole?.name ?? ""}`} open={Boolean(permRole)} onClose={() => setPermRole(null)} wide>
        <div className="grid gap-4">
          {AVAILABLE_PAGES.map((page) => {
            const checked = isPageChecked(page);
            const perm = getPermForPage(page);
            return (
              <div
                key={page}
                className="rounded-[8px] border border-slate-200 bg-white p-3 transition-colors duration-200"
              >
                {/* 页面权限勾选 */}
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    className="h-4 w-4 cursor-pointer accent-[#2563eb]"
                    checked={checked}
                    onChange={(e) => togglePage(page, e.target.checked)}
                  />
                  <span className="text-[13px] font-extrabold text-[#1e293b]">{page}</span>
                </label>

                {/* 展开的功能权限 + 数据权限 */}
                {checked && perm ? (
                  <div className="ml-6 mt-3 grid gap-3">
                    {/* 功能权限 */}
                    <div>
                      <div className="mb-1.5 text-[11px] font-extrabold text-slate-500">功能权限</div>
                      <div className="flex flex-wrap gap-2">
                        {AVAILABLE_FUNCTIONS.map((fn) => (
                          <label key={fn} className="flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              className="h-3.5 w-3.5 cursor-pointer accent-[#2563eb]"
                              checked={perm.functions.includes(fn)}
                              onChange={(e) => toggleFunction(page, fn, e.target.checked)}
                            />
                            <span className="text-[12px] text-slate-700">{fn}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* 数据权限 */}
                    <div>
                      <div className="mb-1.5 text-[11px] font-extrabold text-slate-500">数据权限</div>
                      <div className="flex gap-4">
                        {(["全部", "仅自己"] as const).map((scope) => (
                          <label key={scope} className="flex cursor-pointer items-center gap-1.5">
                            <input
                              type="radio"
                              className="h-3.5 w-3.5 cursor-pointer accent-[#2563eb]"
                              name={`dataScope-${page}`}
                              checked={perm.dataScope === scope}
                              onChange={() => setDataScope(page, scope)}
                            />
                            <span className="text-[12px] text-slate-700">{scope}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}

          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPermRole(null)}>取消</Button>
            <Button onClick={handlePermSubmit} disabled={isSaving}>
              {isSaving ? "保存中..." : "保存权限"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ===== 新增角色弹窗 ===== */}
      <Modal title="新增角色" open={isAddOpen} onClose={() => setIsAddOpen(false)}>
        <div className="grid gap-3">
          <Field label="角色名称" htmlFor="addRoleName">
            <input className="crm-control" id="addRoleName" placeholder="输入角色名称" value={addName} onChange={(e) => setAddName(e.target.value)} disabled={isSaving} />
          </Field>
          <p className="text-[11px] text-slate-400">新增阶段暂不设置权限，后续可通过修改权限单独配置。</p>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => { setIsAddOpen(false); setAddName(""); }}>取消</Button>
            <Button onClick={handleAdd} disabled={isSaving || !addName.trim()}>
              {isSaving ? "添加中..." : "添加"}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ===== 删除确认弹窗 ===== */}
      <Modal title="删除确认" open={Boolean(deleteRole)} onClose={() => setDeleteRole(null)}>
        <p className="m-0 text-[13px] leading-6 text-slate-500">
          确认删除角色 <strong className="font-extrabold text-[#1e293b]">{deleteRole?.name}</strong>
          吗？删除后该角色及其权限配置将不再可用。
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteRole(null)}>取消</Button>
          <Button variant="danger" onClick={confirmDelete} disabled={isSaving}>
            {isSaving ? "删除中..." : "确认删除"}
          </Button>
        </div>
      </Modal>
    </>
  );
}

/* ========== Shared UI Components ========== */

function Icon({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg className={`h-[17px] w-[17px] fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      {children}
    </svg>
  );
}

function Button({
  children, disabled = false, variant = "primary", type = "button", onClick,
}: {
  children: ReactNode; disabled?: boolean; variant?: "primary" | "secondary" | "danger"; type?: "button" | "submit" | "reset"; onClick?: () => void;
}) {
  return (
    <button
      className={[
        "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] px-3 text-[13px] font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" ? "border border-[#2563eb] bg-[#2563eb] text-white hover:bg-[#1d4ed8] focus-visible:ring-blue-600/15" : "",
        variant === "secondary" ? "border border-slate-300 bg-white text-[#1e293b] hover:border-[#2563eb] focus-visible:ring-blue-600/15" : "",
        variant === "danger" ? "border border-[#dc2626] bg-[#dc2626] text-white hover:bg-red-700 focus-visible:ring-red-600/15" : "",
      ].join(" ")}
      type={type}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

function Field({ children, htmlFor, label }: { children: ReactNode; htmlFor: string; label: string }) {
  return (
    <div className="min-w-0">
      <label className="mb-[5px] block text-[11px] font-extrabold text-slate-700" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  );
}

function IconButton({
  children, danger = false, label, onClick,
}: {
  children: ReactNode; danger?: boolean; label: string; onClick: () => void;
}) {
  return (
    <button
      className={[
        "grid h-[31px] w-[31px] cursor-pointer place-items-center rounded-[8px] border border-slate-200 bg-white text-slate-400 transition-colors duration-200 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb] focus-visible:border-[#2563eb] focus-visible:bg-blue-50 focus-visible:text-[#2563eb] focus-visible:outline-none",
        danger ? "hover:border-[#dc2626] hover:bg-red-50 hover:text-[#dc2626] focus-visible:border-[#dc2626] focus-visible:bg-red-50 focus-visible:text-[#dc2626]" : "",
      ].join(" ")}
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      <Icon>{children}</Icon>
    </button>
  );
}

function PageButton({
  active = false, children, disabled = false, label, onClick,
}: {
  active?: boolean; children: ReactNode; disabled?: boolean; label?: string; onClick?: () => void;
}) {
  return (
    <button
      className={[
        "grid h-8 min-w-8 cursor-pointer place-items-center rounded-[8px] border text-xs font-bold transition-colors duration-200 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb] focus-visible:border-[#2563eb] focus-visible:bg-blue-50 focus-visible:text-[#2563eb] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-400",
        active ? "border-[#2563eb] bg-[#2563eb] text-white" : "border-slate-200 bg-white text-slate-400",
      ].join(" ")}
      type="button"
      aria-current={active ? "page" : undefined}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Modal({
  children, onClose, open, title, wide = false,
}: {
  children: ReactNode; onClose: () => void; open: boolean; title: string; wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/35 px-4" role="dialog" aria-modal="true">
      <div className={`w-full overflow-hidden rounded-[8px] border border-slate-200 bg-white ${wide ? "max-w-[620px]" : "max-w-[460px]"}`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="m-0 text-lg font-bold text-[#1e293b]">{title}</h2>
          <button
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] border border-slate-200 bg-white text-slate-400 transition-colors duration-200 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb]"
            type="button"
            aria-label="关闭"
            onClick={onClose}
          >
            x
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
