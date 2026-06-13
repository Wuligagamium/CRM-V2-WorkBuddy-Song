"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

export type Lead = {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  priority: string;
  source: string;
  owner: string;
};

export type Product = {
  id: string;
  createdAt: string;
  code: string;
  name: string;
  price: number;
};

export type Order = {
  id: string;
  createdAt: string;
  customerPhone: string;
  customerName: string;
  productId: string;
  productCode: string;
  productName: string;
  amount: number;
};

type Filters = {
  createdAt: string;
  id: string;
  customerName: string;
  customerPhone: string;
  productName: string;
};

type OrderFormValues = {
  customerPhone: string;
  productId: string;
  amount: string;
};

const pageSize = 10;

const emptyFilters: Filters = {
  createdAt: "",
  id: "",
  customerName: "",
  customerPhone: "",
  productName: "",
};

const emptyOrderForm: OrderFormValues = {
  customerPhone: "",
  productId: "",
  amount: "",
};

function formatDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createOrderId(orders: Order[]) {
  const datePart = formatDate().replace(/-/g, "");
  const todayCount = orders.filter((o) => o.id.includes(datePart)).length + 1;
  return `DD${datePart}${String(todayCount).padStart(3, "0")}`;
}

function formatPrice(price: number) {
  return `¥${price.toLocaleString("zh-CN")}`;
}

async function persistOrders(method: "POST" | "PUT" | "DELETE", payload: unknown) {
  const response = await fetch("/api/orders", {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.message ?? "保存订单数据失败");
  }

  return (await response.json()) as { orders: Order[] };
}

function buildLookupMaps(leads: Lead[], products: Product[]) {
  const leadByPhone = new Map<string, Lead>();
  for (const lead of leads) {
    leadByPhone.set(lead.phone, lead);
  }

  const productById = new Map<string, Product>();
  for (const product of products) {
    productById.set(product.id, product);
  }

  return { leadByPhone, productById };
}

export default function OrderManagementPage({
  orders,
  leads,
  products,
}: {
  orders: Order[];
  leads: Lead[];
  products: Product[];
}) {
  const [orderRows, setOrderRows] = useState<Order[]>(orders);
  const [draftFilters, setDraftFilters] = useState<Filters>(emptyFilters);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editForm, setEditForm] = useState<OrderFormValues>(emptyOrderForm);
  const [deleteOrder, setDeleteOrder] = useState<Order | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState<OrderFormValues>(emptyOrderForm);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const { leadByPhone, productById } = useMemo(
    () => buildLookupMaps(leads, products),
    [leads, products],
  );

  const filteredOrders = useMemo(() => {
    return orderRows.filter((order) => {
      return (
        (!filters.createdAt || order.createdAt === filters.createdAt) &&
        (!filters.id.trim() || order.id.includes(filters.id.trim())) &&
        (!filters.customerName.trim() ||
          order.customerName.includes(filters.customerName.trim())) &&
        (!filters.customerPhone.trim() ||
          order.customerPhone.includes(filters.customerPhone.trim())) &&
        (!filters.productName.trim() ||
          order.productName.includes(filters.productName.trim()))
      );
    });
  }, [filters, orderRows]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
  const pageStartIndex = (currentPage - 1) * pageSize;
  const pageOrders = filteredOrders.slice(pageStartIndex, pageStartIndex + pageSize);
  const displayStart = filteredOrders.length === 0 ? 0 : pageStartIndex + 1;
  const displayEnd = Math.min(pageStartIndex + pageSize, filteredOrders.length);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  function updateFilter(key: keyof Filters, value: string) {
    setDraftFilters((current) => ({ ...current, [key]: value }));
  }

  function handleQuery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFilters({
      createdAt: draftFilters.createdAt,
      id: draftFilters.id.trim(),
      customerName: draftFilters.customerName.trim(),
      customerPhone: draftFilters.customerPhone.trim(),
      productName: draftFilters.productName.trim(),
    });
    setCurrentPage(1);
  }

  function openEditDrawer(order: Order) {
    setErrorMessage("");
    setDetailOrder(null);
    setEditingOrder(order);
    setEditForm({
      customerPhone: order.customerPhone,
      productId: order.productId,
      amount: String(order.amount),
    });
  }

  async function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingOrder) return;

    const amount = Number(editForm.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      setErrorMessage("请输入有效的下单金额");
      return;
    }

    const matchedLead = leadByPhone.get(editForm.customerPhone);
    const matchedProduct = productById.get(editForm.productId);

    if (!matchedLead) {
      setErrorMessage("未找到所选客户线索数据");
      return;
    }
    if (!matchedProduct) {
      setErrorMessage("未找到所选商品数据");
      return;
    }

    const nextOrder: Order = {
      ...editingOrder,
      customerPhone: editForm.customerPhone,
      customerName: matchedLead.name,
      productId: editForm.productId,
      productCode: matchedProduct.code,
      productName: matchedProduct.name,
      amount,
    };

    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistOrders("PUT", nextOrder);
      setOrderRows(result.orders);
      setEditingOrder(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "保存订单数据失败");
    } finally {
      setIsSaving(false);
    }
  }

  function handleAddFormChange(values: OrderFormValues) {
    const matchedLead = leadByPhone.get(values.customerPhone);
    const matchedProduct = productById.get(values.productId);

    setAddForm({
      ...values,
      amount: matchedProduct ? String(matchedProduct.price) : values.amount,
    });
  }

  async function handleAddSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const amount = Number(addForm.amount);
    if (!Number.isFinite(amount) || amount < 0) {
      setErrorMessage("请输入有效的下单金额");
      return;
    }

    const matchedLead = leadByPhone.get(addForm.customerPhone);
    const matchedProduct = productById.get(addForm.productId);

    if (!matchedLead) {
      setErrorMessage("请选择有效的客户电话");
      return;
    }
    if (!matchedProduct) {
      setErrorMessage("请选择有效的商品");
      return;
    }

    const nextOrder: Order = {
      id: createOrderId(orderRows),
      createdAt: formatDate(),
      customerPhone: addForm.customerPhone,
      customerName: matchedLead.name,
      productId: addForm.productId,
      productCode: matchedProduct.code,
      productName: matchedProduct.name,
      amount,
    };

    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistOrders("POST", nextOrder);
      setOrderRows(result.orders);
      setCurrentPage(1);
      setAddForm(emptyOrderForm);
      setIsAddOpen(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "保存订单数据失败");
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteOrder) return;

    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistOrders("DELETE", { id: deleteOrder.id });
      setOrderRows(result.orders);
      setDeleteOrder(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "删除订单失败");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
        <header className="mb-4 flex items-start justify-between gap-5 max-[760px]:flex-col max-[760px]:items-stretch">
          <div>
            <h1 className="m-0 text-[30px] font-bold leading-[1.16] text-crm-text max-[760px]:text-2xl">
              订单管理
            </h1>
            <p className="mt-2 max-w-[720px] text-[13px] leading-[1.65] text-crm-muted">
              管理客户下单记录，支持新增、编辑与作废操作，订单数据关联客户线索与商品信息。
            </p>
          </div>
          <Button onClick={() => setIsAddOpen(true)}>
            <Icon>
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </Icon>
            新增订单
          </Button>
        </header>

        {errorMessage ? (
          <div className="mb-3 rounded-crm border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-bold text-crm-danger">
            {errorMessage}
          </div>
        ) : null}

        <section
          className="overflow-hidden rounded-crm border border-crm-border bg-white/90 shadow-crm-panel"
          aria-label="订单数据"
        >
          <div className="border-b border-crm-border bg-gradient-to-b from-white to-crm-surface-soft p-4">
            <form
              className="grid grid-cols-[minmax(130px,1fr)_minmax(120px,0.7fr)_minmax(130px,1fr)_minmax(120px,0.7fr)_minmax(130px,1fr)_max-content] items-end gap-2 max-[1080px]:grid-cols-3 max-[760px]:grid-cols-1"
              onSubmit={handleQuery}
            >
              <Field label="创建时间" htmlFor="createdAt">
                <input
                  className="crm-control"
                  id="createdAt"
                  type="date"
                  value={draftFilters.createdAt}
                  onChange={(event) => updateFilter("createdAt", event.target.value)}
                />
              </Field>
              <Field label="订单编号" htmlFor="id">
                <input
                  className="crm-control"
                  id="id"
                  type="search"
                  placeholder="输入订单编号"
                  value={draftFilters.id}
                  onChange={(event) => updateFilter("id", event.target.value)}
                />
              </Field>
              <Field label="客户名" htmlFor="customerName">
                <input
                  className="crm-control"
                  id="customerName"
                  type="search"
                  placeholder="输入客户名"
                  value={draftFilters.customerName}
                  onChange={(event) => updateFilter("customerName", event.target.value)}
                />
              </Field>
              <Field label="客户电话" htmlFor="customerPhone">
                <input
                  className="crm-control"
                  id="customerPhone"
                  type="search"
                  placeholder="输入客户电话"
                  value={draftFilters.customerPhone}
                  onChange={(event) => updateFilter("customerPhone", event.target.value)}
                />
              </Field>
              <Field label="商品名" htmlFor="productName">
                <input
                  className="crm-control"
                  id="productName"
                  type="search"
                  placeholder="输入商品名称"
                  value={draftFilters.productName}
                  onChange={(event) => updateFilter("productName", event.target.value)}
                />
              </Field>
              <div className="flex flex-wrap gap-2 max-[1080px]:col-span-full max-[760px]:[&>button]:flex-1">
                <Button type="submit">
                  <Icon>
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.35-4.35" />
                  </Icon>
                  查询
                </Button>
              </div>
            </form>
          </div>

          <div className="w-full overflow-x-auto bg-white">
            <table className="w-full table-fixed border-collapse">
              <thead>
                <tr className="[&>th]:border-b [&>th]:border-crm-border [&>th]:bg-slate-50 [&>th]:px-2.5 [&>th]:py-3 [&>th]:text-left [&>th]:text-[11px] [&>th]:font-extrabold [&>th]:text-slate-600">
                  <th className="w-[12%]">创建时间</th>
                  <th className="w-[12%]">订单编号</th>
                  <th className="w-[11%]">客户名称</th>
                  <th className="w-[13%]">客户电话</th>
                  <th className="w-[10%]">商品编号</th>
                  <th className="w-[14%]">商品名称</th>
                  <th className="w-[10%]">下单金额</th>
                  <th className="w-[118px] text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {pageOrders.map((order) => (
                  <tr
                    className="[&>td]:overflow-hidden [&>td]:whitespace-nowrap [&>td]:border-b [&>td]:border-crm-border [&>td]:px-2.5 [&>td]:py-3 [&>td]:text-[13px] [&>td]:font-normal [&>td]:text-slate-800 [&>td]:text-ellipsis"
                    key={order.id}
                  >
                    <td className="text-crm-muted">{order.createdAt}</td>
                    <td className="tabular-nums text-crm-muted">{order.id}</td>
                    <td>{order.customerName}</td>
                    <td className="text-crm-muted">{order.customerPhone}</td>
                    <td className="tabular-nums text-crm-muted">{order.productCode}</td>
                    <td>{order.productName}</td>
                    <td className="tabular-nums font-extrabold text-crm-text">
                      {formatPrice(order.amount)}
                    </td>
                    <td className="!overflow-visible text-right">
                      <div className="flex justify-end gap-[5px]">
                        <IconButton label="详情" onClick={() => setDetailOrder(order)}>
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </IconButton>
                        <IconButton label="修改" onClick={() => openEditDrawer(order)}>
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
                        </IconButton>
                        <IconButton label="删除" danger onClick={() => setDeleteOrder(order)}>
                          <path d="M3 6h18" />
                          <path d="M8 6V4h8v2" />
                          <path d="M19 6l-1 14H6L5 6" />
                          <path d="M10 11v6" />
                          <path d="M14 11v6" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
                {pageOrders.length === 0 ? (
                  <tr>
                    <td
                      className="border-b border-crm-border px-4 py-10 text-center text-[13px] text-crm-muted"
                      colSpan={8}
                    >
                      没有匹配的订单数据
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-crm-border bg-white px-4 py-3 max-[760px]:flex-col max-[760px]:items-stretch">
            <div className="text-xs text-crm-muted">
              共{" "}
              <strong className="font-extrabold text-crm-text">
                {filteredOrders.length}
              </strong>{" "}
              条筛选结果，当前展示{" "}
              <strong className="font-extrabold text-crm-text">
                {displayStart}-{displayEnd}
              </strong>{" "}
              条
            </div>
            {totalPages > 1 ? (
              <div
                className="flex items-center gap-1.5 max-[760px]:justify-end"
                aria-label="分页"
              >
                <PageButton
                  disabled={currentPage === 1}
                  label="上一页"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                >
                  &lt;
                </PageButton>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                  <PageButton
                    active={page === currentPage}
                    key={page}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </PageButton>
                ))}
                <PageButton
                  disabled={currentPage === totalPages}
                  label="下一页"
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                >
                  &gt;
                </PageButton>
              </div>
            ) : null}
          </div>
        </section>

      <Drawer
        title="订单详情"
        open={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
      >
        {detailOrder ? (
          <div className="grid gap-3">
            <DetailRow label="创建时间" value={detailOrder.createdAt} />
            <DetailRow label="订单编号" value={detailOrder.id} />
            <DetailRow label="客户名称" value={detailOrder.customerName} />
            <DetailRow label="客户电话" value={detailOrder.customerPhone} />
            <DetailRow label="商品编号" value={detailOrder.productCode} />
            <DetailRow label="商品名称" value={detailOrder.productName} />
            <DetailRow label="下单金额" value={formatPrice(detailOrder.amount)} />
          </div>
        ) : null}
      </Drawer>

      <Drawer
        title="订单修改"
        open={Boolean(editingOrder)}
        onClose={() => setEditingOrder(null)}
      >
        <OrderEditForm
          disabled={isSaving}
          editForm={editForm}
          leads={leads}
          products={products}
          submitText={isSaving ? "保存中..." : "保存修改"}
          onChange={setEditForm}
          onSubmit={handleEditSubmit}
        />
      </Drawer>

      <Modal title="新增订单" open={isAddOpen} onClose={() => setIsAddOpen(false)}>
        <OrderAddForm
          addForm={addForm}
          disabled={isSaving}
          leads={leads}
          products={products}
          submitText={isSaving ? "添加中..." : "添加"}
          onChange={handleAddFormChange}
          onSubmit={handleAddSubmit}
        />
      </Modal>

      <Modal
        title="删除确认"
        open={Boolean(deleteOrder)}
        onClose={() => setDeleteOrder(null)}
      >
        <p className="m-0 text-[13px] leading-6 text-crm-muted">
          确认删除订单编号{" "}
          <strong className="font-extrabold text-crm-text">{deleteOrder?.id}</strong>
          （客户：{deleteOrder?.customerName}）吗？删除后当前列表中将不再展示该订单。
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteOrder(null)}>
            取消
          </Button>
          <Button variant="danger" onClick={confirmDelete} disabled={isSaving}>
            {isSaving ? "删除中..." : "确认删除"}
          </Button>
        </div>
      </Modal>
    </>
  );
}

/* ========== Shared UI Components ========== */function Icon({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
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

function Button({
  children,
  disabled = false,
  variant = "primary",
  type = "button",
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
}) {
  return (
    <button
      className={[
        "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-crm px-3 text-[13px] font-bold transition duration-200 hover:-translate-y-px focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0",
        variant === "primary"
          ? "border border-crm-primary bg-crm-primary text-white shadow-crm-button hover:bg-crm-primary-hover focus-visible:ring-blue-600/15"
          : "",
        variant === "secondary"
          ? "border border-crm-border-strong bg-white text-crm-text hover:border-crm-primary focus-visible:ring-blue-600/15"
          : "",
        variant === "danger"
          ? "border border-crm-danger bg-crm-danger text-white hover:bg-red-700 focus-visible:ring-red-600/15"
          : "",
      ].join(" ")}
      type={type}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

function Field({
  children,
  htmlFor,
  label,
}: {
  children: ReactNode;
  htmlFor: string;
  label: string;
}) {
  return (
    <div className="min-w-0">
      <label
        className="mb-[5px] block text-[11px] font-extrabold text-slate-700"
        htmlFor={htmlFor}
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function IconButton({
  children,
  danger = false,
  label,
  onClick,
}: {
  children: ReactNode;
  danger?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "grid h-[31px] w-[31px] place-items-center rounded-crm border border-crm-border bg-white text-crm-muted transition duration-200 hover:border-crm-primary hover:bg-blue-50 hover:text-crm-primary focus-visible:border-crm-primary focus-visible:bg-blue-50 focus-visible:text-crm-primary focus-visible:outline-none",
        danger
          ? "hover:border-crm-danger hover:bg-red-50 hover:text-crm-danger focus-visible:border-crm-danger focus-visible:bg-red-50 focus-visible:text-crm-danger"
          : "",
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
  active = false,
  children,
  disabled = false,
  label,
  onClick,
}: {
  active?: boolean;
  children: ReactNode;
  disabled?: boolean;
  label?: string;
  onClick?: () => void;
}) {
  return (
    <button
      className={[
        "grid h-8 min-w-8 place-items-center rounded-crm border text-xs font-bold transition duration-200 hover:border-crm-primary hover:bg-blue-50 hover:text-crm-primary focus-visible:border-crm-primary focus-visible:bg-blue-50 focus-visible:text-crm-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-crm-border disabled:hover:bg-white disabled:hover:text-crm-muted",
        active
          ? "border-crm-primary bg-crm-primary text-white"
          : "border-crm-border bg-white text-crm-muted",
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

function Drawer({
  children,
  onClose,
  open,
  title,
}: {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/30" role="dialog" aria-modal="true">
      <div className="absolute right-0 top-0 flex h-full w-[420px] max-w-full flex-col border-l border-crm-border bg-white shadow-crm-panel">
        <div className="flex items-center justify-between border-b border-crm-border px-5 py-4">
          <h2 className="m-0 text-lg font-bold text-crm-text">{title}</h2>
          <button
            className="grid h-8 w-8 place-items-center rounded-crm border border-crm-border bg-white text-crm-muted hover:border-crm-primary hover:bg-blue-50 hover:text-crm-primary"
            type="button"
            aria-label="关闭"
            onClick={onClose}
          >
            x
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

function Modal({
  children,
  onClose,
  open,
  title,
}: {
  children: ReactNode;
  onClose: () => void;
  open: boolean;
  title: string;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/35 px-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-[460px] overflow-hidden rounded-crm border border-crm-border bg-white shadow-crm-panel">
        <div className="flex items-center justify-between border-b border-crm-border px-5 py-4">
          <h2 className="m-0 text-lg font-bold text-crm-text">{title}</h2>
          <button
            className="grid h-8 w-8 place-items-center rounded-crm border border-crm-border bg-white text-crm-muted hover:border-crm-primary hover:bg-blue-50 hover:text-crm-primary"
            type="button"
            aria-label="关闭"
            onClick={onClose}
          >
            x
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-crm border border-crm-border bg-slate-50 px-3 py-2">
      <div className="text-[11px] font-extrabold text-slate-500">{label}</div>
      <div className="mt-1 text-[13px] font-bold text-crm-text">{value}</div>
    </div>
  );
}

/* ========== Order-specific Form Components ========== */

function OrderEditForm({
  disabled = false,
  editForm,
  leads,
  products,
  submitText,
  onChange,
  onSubmit,
}: {
  disabled?: boolean;
  editForm: OrderFormValues;
  leads: Lead[];
  products: Product[];
  submitText: string;
  onChange: (values: OrderFormValues) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  function updateValue(key: keyof OrderFormValues, value: string) {
    onChange({ ...editForm, [key]: value });
  }

  const matchedLead = leads.find((l) => l.phone === editForm.customerPhone);
  const matchedProduct = products.find((p) => p.id === editForm.productId);

  return (
    <form className="grid gap-3" onSubmit={onSubmit}>
      <Field label="客户电话" htmlFor={`${submitText}-customerPhone`}>
        <select
          className="crm-control"
          id={`${submitText}-customerPhone`}
          required
          value={editForm.customerPhone}
          onChange={(event) => updateValue("customerPhone", event.target.value)}
          disabled={disabled}
        >
          <option value="">请选择客户电话</option>
          {leads.map((lead) => (
            <option key={lead.phone} value={lead.phone}>
              {lead.name}（{lead.phone}）
            </option>
          ))}
        </select>
      </Field>

      <Field label="客户名称" htmlFor={`${submitText}-customerName`}>
        <input
          className="crm-control bg-slate-50"
          id={`${submitText}-customerName`}
          readOnly
          value={matchedLead?.name ?? ""}
          placeholder="选择客户电话后自动填充"
        />
      </Field>

      <Field label="下单商品" htmlFor={`${submitText}-productId`}>
        <select
          className="crm-control"
          id={`${submitText}-productId`}
          required
          value={editForm.productId}
          onChange={(event) => updateValue("productId", event.target.value)}
          disabled={disabled}
        >
          <option value="">请选择商品</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}（{formatPrice(product.price)}）
            </option>
          ))}
        </select>
      </Field>

      <Field label="商品编号" htmlFor={`${submitText}-productCode`}>
        <input
          className="crm-control bg-slate-50"
          id={`${submitText}-productCode`}
          readOnly
          value={matchedProduct?.code ?? ""}
          placeholder="选择商品后自动填充"
        />
      </Field>

      <Field label="下单金额（元）" htmlFor={`${submitText}-amount`}>
        <input
          className="crm-control"
          id={`${submitText}-amount`}
          type="number"
          required
          min="0"
          step="0.01"
          placeholder="例如：29999"
          value={editForm.amount}
          onChange={(event) => updateValue("amount", event.target.value)}
          disabled={disabled}
        />
      </Field>

      <div className="mt-2 flex justify-end">
        <Button type="submit" disabled={disabled}>
          {submitText}
        </Button>
      </div>
    </form>
  );
}

function OrderAddForm({
  addForm,
  disabled = false,
  leads,
  products,
  submitText,
  onChange,
  onSubmit,
}: {
  addForm: OrderFormValues;
  disabled?: boolean;
  leads: Lead[];
  products: Product[];
  submitText: string;
  onChange: (values: OrderFormValues) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  function updateValue(key: keyof OrderFormValues, value: string) {
    onChange({ ...addForm, [key]: value });
  }

  const matchedLead = leads.find((l) => l.phone === addForm.customerPhone);
  const matchedProduct = products.find((p) => p.id === addForm.productId);

  return (
    <form
      className="grid grid-cols-2 gap-3 max-[520px]:grid-cols-1"
      onSubmit={onSubmit}
    >
      <Field label="客户电话" htmlFor={`${submitText}-customerPhone`}>
        <select
          className="crm-control"
          id={`${submitText}-customerPhone`}
          required
          value={addForm.customerPhone}
          onChange={(event) => updateValue("customerPhone", event.target.value)}
          disabled={disabled}
        >
          <option value="">请选择客户电话</option>
          {leads.map((lead) => (
            <option key={lead.phone} value={lead.phone}>
              {lead.name}（{lead.phone}）
            </option>
          ))}
        </select>
      </Field>

      <Field label="客户名称" htmlFor={`${submitText}-customerName`}>
        <input
          className="crm-control bg-slate-50"
          id={`${submitText}-customerName`}
          readOnly
          value={matchedLead?.name ?? ""}
          placeholder="自动填充"
        />
      </Field>

      <Field label="下单商品" htmlFor={`${submitText}-productId`}>
        <select
          className="crm-control"
          id={`${submitText}-productId`}
          required
          value={addForm.productId}
          onChange={(event) => updateValue("productId", event.target.value)}
          disabled={disabled}
        >
          <option value="">请选择商品</option>
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}（{formatPrice(product.price)}）
            </option>
          ))}
        </select>
      </Field>

      <Field label="商品编号" htmlFor={`${submitText}-productCode`}>
        <input
          className="crm-control bg-slate-50"
          id={`${submitText}-productCode`}
          readOnly
          value={matchedProduct?.code ?? ""}
          placeholder="自动填充"
        />
      </Field>

      <Field label="下单金额（元）" htmlFor={`${submitText}-amount`}>
        <input
          className="crm-control bg-slate-50"
          id={`${submitText}-amount`}
          type="number"
          required
          min="0"
          step="0.01"
          readOnly
          value={addForm.amount}
          placeholder="选择商品后自动填充售价"
        />
      </Field>

      <div className="col-span-2 mt-2 flex justify-end max-[520px]:col-span-1">
        <Button type="submit" disabled={disabled}>
          {submitText}
        </Button>
      </div>
    </form>
  );
}
