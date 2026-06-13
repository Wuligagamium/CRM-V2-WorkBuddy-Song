import { useAuth } from "@/lib/auth-context";
import { useMemo } from "react";

/**
 * 根据当前页面的名称，获取该页面的权限配置
 */
export function usePagePermission(pageName: string) {
  const { permissions, user, isReady } = useAuth();

  const perms = permissions ?? [];

  const pagePerm = useMemo(
    () => perms.find((p) => p.page === pageName) ?? null,
    [perms, pageName],
  );

  /** 是否有该页面的访问权限（isReady 前默认可访问，避免初始空状态） */
  const canViewPage = !isReady || pagePerm !== null;

  /** 是否有指定功能权限 */
  const can = (fn: "查看" | "修改" | "增加" | "删除") =>
    pagePerm?.functions.includes(fn) ?? false;

  /** 数据范围："全部" | "仅自己" | null（无权限时） */
  const dataScope = pagePerm?.dataScope ?? null;

  return {
    canViewPage,
    can,
    dataScope,
    userName: user?.name ?? "",
    isAuthenticated: user !== null,
  };
}

/**
 * 根据数据权限过滤数据
 * @param items 数据列表
 * @param dataScope "全部" | "仅自己"
 * @param userName 当前用户名（用于匹配 "仅自己"）
 * @param getOwner 从数据项中获取所有者字段的回调
 */
export function filterByDataScope<T>(
  items: T[],
  dataScope: "全部" | "仅自己" | null,
  userName: string,
  getOwner: (item: T) => string,
): T[] {
  // null = 权限数据尚未加载完成，暂时显示全部
  if (!dataScope) return items;
  if (dataScope === "全部") return items;
  // 仅自己
  return items.filter((item) => getOwner(item) === userName);
}
