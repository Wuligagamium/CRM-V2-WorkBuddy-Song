"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

function EyeIcon() {
  return (
    <svg className="h-[15px] w-[15px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export default function UserCenter() {
  const { user, logout, isReady } = useAuth();
  const router = useRouter();
  const [showInfo, setShowInfo] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [showLogout, setShowLogout] = useState(false);

  // 修改密码表单
  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState(false);

  function resetPwdForm() {
    setOldPwd("");
    setNewPwd("");
    setConfirmPwd("");
    setPwdError("");
    setPwdSuccess(false);
  }

  async function handleChangePassword() {
    setPwdError("");
    setPwdSuccess(false);

    if (!oldPwd.trim()) {
      setPwdError("请输入原密码");
      return;
    }
    if (!newPwd.trim() || newPwd.trim().length < 6) {
      setPwdError("新密码长度不能少于6位");
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError("两次输入的新密码不一致");
      return;
    }

    setPwdLoading(true);
    try {
      const res = await fetch("/api/accounts/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user?.id, oldPassword: oldPwd, newPassword: newPwd }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdError(data.message || "修改失败");
        return;
      }
      setPwdSuccess(true);
      setOldPwd("");
      setNewPwd("");
      setConfirmPwd("");
    } catch {
      setPwdError("网络异常，请重试");
    } finally {
      setPwdLoading(false);
    }
  }

  async function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <>
      {/* 左下角用户入口（isReady 后才展示，避免闪动） */}
      {isReady ? (
      <div className="mt-auto border-t border-white/10 pt-3 max-[760px]:hidden">
        <button
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-[8px] border border-transparent px-[11px] py-2 text-left transition-colors duration-200 hover:bg-white/5"
          type="button"
          onClick={() => setShowInfo(true)}
        >
          {/* 默认头像 */}
          <div className="grid h-[32px] w-[32px] shrink-0 place-items-center rounded-full bg-gradient-to-br from-blue-400 to-emerald-400 text-white">
            <svg className="h-[16px] w-[16px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold text-slate-200">
              {user?.name ?? ""}
            </div>
            <div className="truncate text-[11px] text-[#94a3b8]">{user?.phone ?? ""}</div>
          </div>
        </button>
      </div>
      ) : null}

      {/* ===== 用户信息弹窗 ===== */}
      {showInfo ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/35 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[420px] overflow-hidden rounded-[8px] border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="m-0 text-lg font-bold text-[#1e293b]">用户中心</h2>
              <button
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] border border-slate-200 bg-white text-slate-400 transition-colors duration-200 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb]"
                type="button"
                aria-label="关闭"
                onClick={() => setShowInfo(false)}
              >
                x
              </button>
            </div>

            <div className="p-6">
              {/* 头像区域 */}
              <div className="mb-6 flex flex-col items-center gap-3">
                <div className="grid h-[72px] w-[72px] place-items-center rounded-full bg-gradient-to-br from-blue-400 to-emerald-400 text-white shadow-lg">
                  <svg className="h-[34px] w-[34px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div className="text-center">
                  <div className="text-base font-extrabold text-[#1e293b]">{user?.name}</div>
                  <div className="mt-0.5 text-[12px] text-slate-400">{user?.phone}</div>
                </div>
              </div>

              {/* 信息展示 */}
              <div className="mb-5 grid gap-2.5">
                <div className="rounded-[8px] border border-slate-100 bg-slate-50 px-3.5 py-2.5">
                  <div className="text-[11px] font-extrabold text-slate-500">用户姓名</div>
                  <div className="mt-0.5 text-[13px] font-bold text-[#1e293b]">{user?.name}</div>
                </div>
                <div className="rounded-[8px] border border-slate-100 bg-slate-50 px-3.5 py-2.5">
                  <div className="text-[11px] font-extrabold text-slate-500">手机号</div>
                  <div className="mt-0.5 text-[13px] font-bold text-[#1e293b]">{user?.phone}</div>
                </div>
                <div className="rounded-[8px] border border-slate-100 bg-slate-50 px-3.5 py-2.5">
                  <div className="text-[11px] font-extrabold text-slate-500">所属角色</div>
                  <div className="mt-0.5 text-[13px] font-bold text-[#1e293b]">{user?.roleName}</div>
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="grid gap-2.5">
                <button
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-[#2563eb] bg-[#2563eb] text-[13px] font-bold text-white transition-colors duration-200 hover:bg-[#1d4ed8]"
                  type="button"
                  onClick={() => {
                    setShowInfo(false);
                    resetPwdForm();
                    setShowPwd(true);
                  }}
                >
                  <EyeIcon />
                  修改密码
                </button>
                <button
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-slate-300 bg-white text-[13px] font-bold text-slate-600 transition-colors duration-200 hover:border-red-300 hover:bg-red-50 hover:text-[#dc2626]"
                  type="button"
                  onClick={() => {
                    setShowInfo(false);
                    setShowLogout(true);
                  }}
                >
                  <svg className="h-[15px] w-[15px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                  退出登录
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ===== 修改密码弹窗 ===== */}
      {showPwd ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/35 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[420px] overflow-hidden rounded-[8px] border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="m-0 text-lg font-bold text-[#1e293b]">修改密码</h2>
              <button
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-[8px] border border-slate-200 bg-white text-slate-400 transition-colors duration-200 hover:border-[#2563eb] hover:bg-blue-50 hover:text-[#2563eb]"
                type="button"
                aria-label="关闭"
                onClick={() => { setShowPwd(false); resetPwdForm(); }}
              >
                x
              </button>
            </div>
            <div className="p-5">
              {pwdSuccess ? (
                <div className="text-center">
                  <div className="mx-auto mb-3 grid h-[48px] w-[48px] place-items-center rounded-full bg-green-50 text-[#059669]">
                    <svg className="h-[22px] w-[22px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div className="text-[15px] font-extrabold text-[#1e293b]">密码修改成功</div>
                  <div className="mt-1 text-[13px] text-slate-500">请牢记您的新密码</div>
                  <button
                    className="mt-4 inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] border border-[#2563eb] bg-[#2563eb] px-5 text-[13px] font-bold text-white transition-colors duration-200 hover:bg-[#1d4ed8]"
                    type="button"
                    onClick={() => { setShowPwd(false); resetPwdForm(); }}
                  >
                    我知道了
                  </button>
                </div>
              ) : (
                <div className="grid gap-3">
                  {pwdError ? (
                    <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-bold text-[#dc2626]">{pwdError}</div>
                  ) : null}

                  <div className="min-w-0">
                    <label className="mb-[5px] block text-[11px] font-extrabold text-slate-700" htmlFor="oldPwd">原密码</label>
                    <input className="crm-control" id="oldPwd" type="password" placeholder="输入原密码" value={oldPwd} onChange={(e) => setOldPwd(e.target.value)} disabled={pwdLoading} />
                  </div>
                  <div className="min-w-0">
                    <label className="mb-[5px] block text-[11px] font-extrabold text-slate-700" htmlFor="newPwd">新密码</label>
                    <input className="crm-control" id="newPwd" type="password" placeholder="输入新密码（至少6位）" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} disabled={pwdLoading} />
                  </div>
                  <div className="min-w-0">
                    <label className="mb-[5px] block text-[11px] font-extrabold text-slate-700" htmlFor="confirmPwd">确认新密码</label>
                    <input className="crm-control" id="confirmPwd" type="password" placeholder="再次输入新密码" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} disabled={pwdLoading} />
                  </div>
                  <div className="mt-1 flex justify-end gap-2">
                    <button
                      className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] border border-slate-300 bg-white px-3 text-[13px] font-bold text-[#1e293b] transition-colors duration-200 hover:border-[#2563eb]"
                      type="button"
                      onClick={() => { setShowPwd(false); resetPwdForm(); }}
                    >
                      取消
                    </button>
                    <button
                      className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] border border-[#2563eb] bg-[#2563eb] px-3 text-[13px] font-bold text-white transition-colors duration-200 hover:bg-[#1d4ed8] disabled:opacity-60"
                      type="button"
                      disabled={pwdLoading}
                      onClick={handleChangePassword}
                    >
                      {pwdLoading ? "提交中..." : "确认修改"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* ===== 退出确认弹窗 ===== */}
      {showLogout ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/35 px-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[400px] overflow-hidden rounded-[8px] border border-slate-200 bg-white p-5">
            <div className="mb-4 text-center">
              <div className="mx-auto mb-3 grid h-[48px] w-[48px] place-items-center rounded-full bg-orange-50 text-[#d97706]">
                <svg className="h-[22px] w-[22px] fill-none stroke-current stroke-2" viewBox="0 0 24 24">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <div className="text-[15px] font-extrabold text-[#1e293b]">确认退出</div>
              <div className="mt-1 text-[13px] text-slate-500">退出后需要重新登录，是否继续？</div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] border border-slate-300 bg-white px-4 text-[13px] font-bold text-[#1e293b] transition-colors duration-200 hover:border-[#2563eb]"
                type="button"
                onClick={() => setShowLogout(false)}
              >
                取消
              </button>
              <button
                className="inline-flex h-9 cursor-pointer items-center justify-center rounded-[8px] border border-[#dc2626] bg-[#dc2626] px-4 text-[13px] font-bold text-white transition-colors duration-200 hover:bg-red-700"
                type="button"
                onClick={handleLogout}
              >
                确认退出
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
