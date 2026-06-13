"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

export type Account = {
  id: string;
  createdAt: string;
  phone: string;
  name: string;
  roleId: string;
  roleName: string;
  password: string;
};

export type Role = {
  id: string;
  createdAt: string;
  name: string;
  permissions: unknown[];
};

type Filters = {
  createdAt: string;
  phone: string;
  name: string;
  roleName: string;
};

type AccountForm = {
  phone: string;
  name: string;
  roleId: string;
  roleName: string;
};

const pageSize = 10;

const emptyFilters: Filters = { createdAt: "", phone: "", name: "", roleName: "" };
const emptyForm: AccountForm = { phone: "", name: "", roleId: "", roleName: "" };
const defaultPassword = "123123";

function formatDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function createAccountId(accounts: Account[]) {
  const n = accounts.length + 1;
  return `ACC${String(n).padStart(3, "0")}`;
}

async function persistAccounts(method: "POST" | "PUT" | "DELETE", payload: unknown) {
  const res = await fetch("/api/accounts", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.message ?? "保存账号数据失败");
  }
  return (await res.json()) as { accounts: Account[] };
}

export default function AccountManagementPage({
  accounts,
  roles,
}: {
  accounts: Account[];
  roles: Role[];
}) {
  const [rows, setRows] = useState<Account[]>(accounts);
  const [draftFilters, setDraftFilters] = useState<Filters>(emptyFilters);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [editAccount, setEditAccount] = useState<Account | null>(null);
  const [editForm, setEditForm] = useState<AccountForm>(emptyForm);
  const [resetAccount, setResetAccount] = useState<Account | null>(null);
  const [deleteAccount, setDeleteAccount] = useState<Account | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState<AccountForm>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const roleMap = useMemo(() => {
    const m = new Map<string, Role>();
    roles.forEach((r) => m.set(r.id, r));
    return m;
  }, [roles]);

  const filteredRows = useMemo(() => {
    return rows.filter((a) => {
      return (
        (!filters.createdAt || a.createdAt === filters.createdAt) &&
        (!filters.phone.trim() || a.phone.includes(filters.phone.trim())) &&
        (!filters.name.trim() || a.name.includes(filters.name.trim())) &&
        (!filters.roleName.trim() || a.roleName.includes(filters.roleName.trim()))
      );
    });
  }, [filters, rows]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const pageRows = filteredRows.slice(startIndex, startIndex + pageSize);
  const displayStart = filteredRows.length === 0 ? 0 : startIndex + 1;
  const displayEnd = Math.min(startIndex + pageSize, filteredRows.length);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  function updateFilter(key: keyof Filters, value: string) {
    setDraftFilters((prev) => ({ ...prev, [key]: value }));
  }

  function handleQuery(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFilters({
      createdAt: draftFilters.createdAt,
      phone: draftFilters.phone.trim(),
      name: draftFilters.name.trim(),
      roleName: draftFilters.roleName.trim(),
    });
    setCurrentPage(1);
  }

  function openEditDrawer(acc: Account) {
    setErrorMessage("");
    setEditAccount(acc);
    setEditForm({ phone: acc.phone, name: acc.name, roleId: acc.roleId, roleName: acc.roleName });
  }

  async function handleEditSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editAccount) return;
    if (!editForm.phone.trim() || !editForm.name.trim() || !editForm.roleId) {
      setErrorMessage("请完整填写手机号和用户姓名");
      return;
    }
    const role = roleMap.get(editForm.roleId);
    const next: Account = {
      ...editAccount,
      phone: editForm.phone.trim(),
      name: editForm.name.trim(),
      roleId: editForm.roleId,
      roleName: role?.name ?? "",
    };
    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistAccounts("PUT", next);
      setRows(result.accounts);
      setEditAccount(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "保存失败");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleResetPassword() {
    if (!resetAccount) return;
    const next: Account = { ...resetAccount, password: defaultPassword };
    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistAccounts("PUT", next);
      setRows(result.accounts);
      setResetAccount(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "重置失败");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!addForm.phone.trim() || !addForm.name.trim() || !addForm.roleId) {
      setErrorMessage("请完整填写手机号、用户姓名和所属角色");
      return;
    }
    const role = roleMap.get(addForm.roleId);
    const next: Account = {
      id: createAccountId(rows),
      createdAt: formatDate(),
      phone: addForm.phone.trim(),
      name: addForm.name.trim(),
      roleId: addForm.roleId,
      roleName: role?.name ?? "",
      password: defaultPassword,
    };
    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistAccounts("POST", next);
      setRows(result.accounts);
      setAddForm(emptyForm);
      setIsAddOpen(false);
      setCurrentPage(1);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "新增失败");
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteAccount) return;
    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistAccounts("DELETE", { id: deleteAccount.id });
      setRows(result.accounts);
      setDeleteAccount(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "删除失败");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
        <header className="mb-4 flex items-start justify-between gap-5 max-[760px]:flex-col max-[760px]:items-stretch">
          <div>
            <h1 className="m-0 text-[30px] font-bold leading-[1.16] text-[#1e293b] max-[760px]:text-2xl">账号管理</h1>
            <p className="mt-2 max-w-[720px] text-[13px] leading-[1.65] text-slate-500">管理系统登录账号，支持新增、编辑、重置密码与删除操作。</p>
          </div>
          <Button onClick={() => setIsAddOpen(true)}>
            <Icon><path d="M12 5v14" /><path d="M5 12h14" /></Icon>
            新增账号
          </Button>
        </header>

        {errorMessage ? (
          <div className="mb-3 rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-bold text-[#dc2626]">{errorMessage}</div>
        ) : null}

        <section className="overflow-hidden rounded-[8px] border border-slate-200 bg-white/90" aria-label="账号数据">
          <div className="border-b border-slate-200 bg-gradient-to-b from-white to-[#f8fbff] p-4">
            <form className="grid grid-cols-[minmax(150px,1fr)_minmax(132px,0.86fr)_minmax(150px,1fr)_minmax(132px,0.86fr)_max-content] items-end gap-2 max-[1080px]:grid-cols-2 max-[760px]:grid-cols-1" onSubmit={handleQuery}>
              <Field label="创建时间" htmlFor="createdAt">
                <input className="crm-control" id="createdAt" type="date" value={draftFilters.createdAt} onChange={(e) => updateFilter("createdAt", e.target.value)} />
              </Field>
              <Field label="手机号" htmlFor="phone">
                <input className="crm-control" id="phone" type="search" placeholder="输入手机号" value={draftFilters.phone} onChange={(e) => updateFilter("phone", e.target.value)} />
              </Field>
              <Field label="用户姓名" htmlFor="name">
                <input className="crm-control" id="name" type="search" placeholder="输入用户姓名" value={draftFilters.name} onChange={(e) => updateFilter("name", e.target.value)} />
              </Field>
              <Field label="所属角色" htmlFor="roleName">
                <input className="crm-control" id="roleName" type="search" placeholder="输入角色名称" value={draftFilters.roleName} onChange={(e) => updateFilter("roleName", e.target.value)} />
              </Field>
              <div className="flex flex-wrap gap-2 max-[1080px]:col-span-full max-[760px]:[&>button]:flex-1">
                <Button type="submit"><Icon><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></Icon>查询</Button>
              </div>
            </form>
          </div>

          <div className="w-full overflow-x-auto bg-white">
            <table className="w-full table-fixed border-collapse">
              <thead>
                <tr className="[&>th]:border-b [&>th]:border-slate-200 [&>th]:bg-slate-50 [&>th]:px-2.5 [&>th]:py-3 [&>th]:text-left [&>th]:text-[11px] [&>th]:font-extrabold [&>th]:text-slate-600">
                  <th className="w-[16%]">账号创建时间</th>
                  <th className="w-[18%]">手机号</th>
                  <th className="w-[16%]">用户姓名</th>
                  <th className="w-[16%]">所属角色</th>
                  <th className="w-[184px] text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((acc) => (
                  <tr className="[&>td]:overflow-hidden [&>td]:whitespace-nowrap [&>td]:border-b [&>td]:border-slate-200 [&>td]:px-2.5 [&>td]:py-3 [&>td]:text-[13px] [&>td]:font-normal [&>td]:text-slate-800 [&>td]:text-ellipsis" key={acc.id}>
                    <td className="text-slate-500">{acc.createdAt}</td>
                    <td className="tabular-nums text-slate-500">{acc.phone}</td>
                    <td className="font-extrabold text-[#1e293b]">{acc.name}</td>
                    <td>{acc.roleName}</td>
                    <td className="!overflow-visible text-right">
                      <div className="flex justify-end gap-[5px]">
                        <IconButton label="修改" onClick={() => openEditDrawer(acc)}>
                          <path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
                        </IconButton>
                        <IconButton label="重置密码" onClick={() => { setErrorMessage(""); setResetAccount(acc); }}>
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" /><circle cx="12" cy="12" r="3" />
                        </IconButton>
                        <IconButton label="删除" danger onClick={() => setDeleteAccount(acc)}>
                          <path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6" /><path d="M14 11v6" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
                {pageRows.length === 0 ? (
                  <tr><td className="border-b border-slate-200 px-4 py-10 text-center text-[13px] text-slate-400" colSpan={5}>没有匹配的账号数据</td></tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-slate-200 bg-white px-4 py-3 max-[760px]:flex-col max-[760px]:items-stretch">
            <div className="text-xs text-slate-400">
              共 <strong className="font-extrabold text-[#1e293b]">{filteredRows.length}</strong> 条筛选结果，当前展示 <strong className="font-extrabold text-[#1e293b]">{displayStart}-{displayEnd}</strong> 条
            </div>
            {totalPages > 1 ? (
              <div className="flex items-center gap-1.5 max-[760px]:justify-end" aria-label="分页">
                <PageButton disabled={currentPage === 1} label="上一页" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>&lt;</PageButton>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <PageButton active={p === currentPage} key={p} onClick={() => setCurrentPage(p)}>{p}</PageButton>
                ))}
                <PageButton disabled={currentPage === totalPages} label="下一页" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}>&gt;</PageButton>
              </div>
            ) : null}
          </div>
        </section>

      {/* ===== 修改抽屉 ===== */}
      <Drawer title="账号修改" open={Boolean(editAccount)} onClose={() => setEditAccount(null)}>
        <form className="grid gap-3" onSubmit={handleEditSubmit}>
          <Field label="手机号" htmlFor="editPhone">
            <input className="crm-control" id="editPhone" required placeholder="输入手机号" value={editForm.phone} onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))} disabled={isSaving} />
          </Field>
          <Field label="用户姓名" htmlFor="editName">
            <input className="crm-control" id="editName" required placeholder="输入用户姓名" value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} disabled={isSaving} />
          </Field>
          <Field label="所属角色" htmlFor="editRole">
            <select className="crm-control" id="editRole" required value={editForm.roleId} onChange={(e) => {
              const r = roleMap.get(e.target.value);
              setEditForm((p) => ({ ...p, roleId: e.target.value, roleName: r?.name ?? "" }));
            }} disabled={isSaving}>
              <option value="">请选择角色</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setEditAccount(null)}>取消</Button>
            <Button type="submit" disabled={isSaving}>{isSaving ? "保存中..." : "保存修改"}</Button>
          </div>
        </form>
      </Drawer>

      {/* ===== 新增弹窗 ===== */}
      <Modal title="新增账号" open={isAddOpen} onClose={() => setIsAddOpen(false)}>
        <form className="grid gap-3" onSubmit={handleAddSubmit}>
          <Field label="手机号" htmlFor="addPhone">
            <input className="crm-control" id="addPhone" required placeholder="输入手机号" value={addForm.phone} onChange={(e) => setAddForm((p) => ({ ...p, phone: e.target.value }))} disabled={isSaving} />
          </Field>
          <Field label="用户姓名" htmlFor="addName">
            <input className="crm-control" id="addName" required placeholder="输入用户姓名" value={addForm.name} onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))} disabled={isSaving} />
          </Field>
          <Field label="所属角色" htmlFor="addRole">
            <select className="crm-control" id="addRole" required value={addForm.roleId} onChange={(e) => {
              const r = roleMap.get(e.target.value);
              setAddForm((p) => ({ ...p, roleId: e.target.value, roleName: r?.name ?? "" }));
            }} disabled={isSaving}>
              <option value="">请选择角色</option>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
          <p className="text-[11px] text-slate-400">默认密码为 {defaultPassword}，新增后可修改。</p>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => { setIsAddOpen(false); setAddForm(emptyForm); }}>取消</Button>
            <Button type="submit" disabled={isSaving}>{isSaving ? "添加中..." : "添加"}</Button>
          </div>
        </form>
      </Modal>

      {/* ===== 重置密码弹窗 ===== */}
      <Modal title="密码重置确认" open={Boolean(resetAccount)} onClose={() => setResetAccount(null)}>
        <p className="m-0 text-[13px] leading-6 text-slate-500">
          确认将账号 <strong className="font-extrabold text-[#1e293b]">{resetAccount?.name}</strong>
          （{resetAccount?.phone}）的密码重置为 <strong className="font-extrabold text-[#1e293b]">{defaultPassword}</strong> 吗？
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setResetAccount(null)}>取消</Button>
          <Button onClick={handleResetPassword} disabled={isSaving}>{isSaving ? "重置中..." : "确认重置"}</Button>
        </div>
      </Modal>

      {/* ===== 删除弹窗 ===== */}
      <Modal title="删除确认" open={Boolean(deleteAccount)} onClose={() => setDeleteAccount(null)}>
        <p className="m-0 text-[13px] leading-6 text-slate-500">
          确认删除账号 <strong className="font-extrabold text-[#1e293b]">{deleteAccount?.name}</strong>
          （{deleteAccount?.phone}）吗？删除后该账号将无法登录系统。
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteAccount(null)}>取消</Button>
          <Button variant="danger" onClick={confirmDelete} disabled={isSaving}>{isSaving ? "删除中..." : "确认删除"}</Button>
        </div>
      </Modal>
    </>
  );
}

/* ========== Shared UI ========== */

function Icon({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg className={`h-[17px] w-[17px] fill-none stroke-current stroke-2 [stroke-linecap:round] [stroke-linejoin:round] ${className}`} viewBox="0 0 24 24" aria-hidden="true">{children}</svg>
  );
}

function Button({ children, disabled = false, variant = "primary", type = "button", onClick }: {
  children: ReactNode; disabled?: boolean; variant?: "primary" | "secondary" | "danger"; type?: "button" | "submit" | "reset"; onClick?: () => void;
}) {
  return (
    <button className={[
      "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] px-3 text-[13px] font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60",
      variant === "primary" ? "border border-[#2563eb] bg-[#2563eb] text-white hover:bg-[#1d4ed8] focus-visible:ring-blue-600/15" : "",
      variant === "secondary" ? "border border-slate-300 bg-white text-[#1e293b] hover:border-[#2563eb] focus-visible:ring-blue-600/15" : "",
      variant === "danger" ? "border border-[#dc2626] bg-[#dc2626] text-white hover:bg-red-700 focus-visible:ring-red-600/15" : "",
    ].join(" ")} type={type} onClick={onClick} disabled={disabled}>{children}</button>
  );
}

function Field({ children, htmlFor, label }: { children: ReactNode; htmlFor: string; label: string }) {
  return (
    <div className="min-w-0">
      <label className="mb-[5px] block text-[11px] font-extrabold text-slate-700" htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}

function IconButton({ children, danger = false, label, onClick }: {
  children: ReactNode; danger?: boolean; label: string; onClick: () => void;
}) {
  return (
    <button className={[
      "grid h-[31px] w-[31px] cursor-pointer place-items-center rounded-[8px] border border-slate-200 bg-white text-slate-400 transition-colors duration-200 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb] focus-visible:border-[#2563eb] focus-visible:bg-blue-50 focus-visible:text-[#2563eb] focus-visible:outline-none",
      danger ? "hover:border-[#dc2626] hover:bg-red-50 hover:text-[#dc2626] focus-visible:border-[#dc2626] focus-visible:bg-red-50 focus-visible:text-[#dc2626]" : "",
    ].join(" ")} type="button" title={label} aria-label={label} onClick={onClick}>
      <Icon>{children}</Icon>
    </button>
  );
}

function PageButton({ active = false, children, disabled = false, label, onClick }: {
  active?: boolean; children: ReactNode; disabled?: boolean; label?: string; onClick?: () => void;
}) {
  return (
    <button className={[
      "grid h-8 min-w-8 cursor-pointer place-items-center rounded-[8px] border text-xs font-bold transition-colors duration-200 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb] focus-visible:border-[#2563eb] focus-visible:bg-blue-50 focus-visible:text-[#2563eb] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-400",
      active ? "border-[#2563eb] bg-[#2563eb] text-white" : "border-slate-200 bg-white text-slate-400",
    ].join(" ")} type="button" aria-current={active ? "page" : undefined} aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

function Drawer({ children, onClose, open, title }: {
  children: ReactNode; onClose: () => void; open: boolean; title: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 bg-slate-950/30" role="dialog" aria-modal="true">
      <div className="absolute right-0 top-0 flex h-full w-[420px] max-w-full flex-col border-l border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="m-0 text-lg font-bold text-[#1e293b]">{title}</h2>
          <button className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] border border-slate-200 bg-white text-slate-400 transition-colors duration-200 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb]" type="button" aria-label="关闭" onClick={onClose}>x</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

function Modal({ children, onClose, open, title }: {
  children: ReactNode; onClose: () => void; open: boolean; title: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/35 px-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-[460px] overflow-hidden rounded-[8px] border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="m-0 text-lg font-bold text-[#1e293b]">{title}</h2>
          <button className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] border border-slate-200 bg-white text-slate-400 transition-colors duration-200 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb]" type="button" aria-label="关闭" onClick={onClose}>x</button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
