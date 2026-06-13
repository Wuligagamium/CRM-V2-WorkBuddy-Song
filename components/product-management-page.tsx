"use client";

import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

export type Product = {
  id: string;
  createdAt: string;
  code: string;
  name: string;
  price: number;
};

type Filters = {
  createdAt: string;
  code: string;
  name: string;
};

type ProductFormValues = {
  code: string;
  name: string;
  price: string;
};

const pageSize = 10;

const emptyFilters: Filters = {
  createdAt: "",
  code: "",
  name: "",
};

const emptyProductForm: ProductFormValues = {
  code: "",
  name: "",
  price: "",
};

function formatDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createProductId(products: Product[]) {
  const datePart = formatDate().replace(/-/g, "");
  const todayCount = products.filter((product) => product.id.includes(datePart)).length + 1;
  return `SP${datePart}${String(todayCount).padStart(3, "0")}`;
}

function formatPrice(price: number) {
  return `¥${price.toLocaleString("zh-CN")}`;
}

async function persistProducts(method: "POST" | "PUT" | "DELETE", payload: unknown) {
  const response = await fetch("/api/products", {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.message ?? "保存商品数据失败");
  }

  return (await response.json()) as { products: Product[] };
}

export default function ProductManagementPage({ products }: { products: Product[] }) {
  const [productRows, setProductRows] = useState<Product[]>(products);
  const [draftFilters, setDraftFilters] = useState<Filters>(emptyFilters);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editValues, setEditValues] = useState<ProductFormValues>(emptyProductForm);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addValues, setAddValues] = useState<ProductFormValues>(emptyProductForm);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredProducts = useMemo(() => {
    return productRows.filter((product) => {
      return (
        (!filters.createdAt || product.createdAt === filters.createdAt) &&
        (!filters.code.trim() || product.code.includes(filters.code.trim())) &&
        (!filters.name.trim() || product.name.includes(filters.name.trim()))
      );
    });
  }, [filters, productRows]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const pageStartIndex = (currentPage - 1) * pageSize;
  const pageProducts = filteredProducts.slice(pageStartIndex, pageStartIndex + pageSize);
  const displayStart = filteredProducts.length === 0 ? 0 : pageStartIndex + 1;
  const displayEnd = Math.min(pageStartIndex + pageSize, filteredProducts.length);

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
      ...draftFilters,
      code: draftFilters.code.trim(),
      name: draftFilters.name.trim(),
    });
    setCurrentPage(1);
  }

  function openEditDrawer(product: Product) {
    setErrorMessage("");
    setDetailProduct(null);
    setEditingProduct(product);
    setEditValues({
      code: product.code,
      name: product.name,
      price: String(product.price),
    });
  }

  async function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingProduct) return;

    const price = Number(editValues.price);
    if (!Number.isFinite(price) || price < 0) {
      setErrorMessage("请输入有效的商品价格");
      return;
    }

    const nextProduct: Product = {
      ...editingProduct,
      code: editValues.code.trim(),
      name: editValues.name.trim(),
      price,
    };

    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistProducts("PUT", nextProduct);
      setProductRows(result.products);
      setEditingProduct(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "保存商品数据失败");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const price = Number(addValues.price);
    if (!Number.isFinite(price) || price < 0) {
      setErrorMessage("请输入有效的商品价格");
      return;
    }

    const nextProduct: Product = {
      id: createProductId(productRows),
      createdAt: formatDate(),
      code: addValues.code.trim(),
      name: addValues.name.trim(),
      price,
    };

    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistProducts("POST", nextProduct);
      setProductRows(result.products);
      setCurrentPage(1);
      setAddValues(emptyProductForm);
      setIsAddOpen(false);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "保存商品数据失败");
    } finally {
      setIsSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteProduct) return;

    setIsSaving(true);
    setErrorMessage("");
    try {
      const result = await persistProducts("DELETE", { id: deleteProduct.id });
      setProductRows(result.products);
      setDeleteProduct(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "删除商品失败");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
        <header className="mb-4 flex items-start justify-between gap-5 max-[760px]:flex-col max-[760px]:items-stretch">
          <div>
            <h1 className="m-0 text-[30px] font-bold leading-[1.16] text-crm-text max-[760px]:text-2xl">
              商品管理
            </h1>
            <p className="mt-2 max-w-[720px] text-[13px] leading-[1.65] text-crm-muted">
              维护商品目录与定价信息，支持新增、编辑与下架操作，确保销售数据准确一致。
            </p>
          </div>
          <Button onClick={() => setIsAddOpen(true)}>
            <Icon>
              <path d="M12 5v14" />
              <path d="M5 12h14" />
            </Icon>
            新增商品
          </Button>
        </header>

        {errorMessage ? (
          <div className="mb-3 rounded-crm border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-bold text-crm-danger">
            {errorMessage}
          </div>
        ) : null}

        <section
          className="overflow-hidden rounded-crm border border-crm-border bg-white/90 shadow-crm-panel"
          aria-label="商品数据"
        >
          <div className="border-b border-crm-border bg-gradient-to-b from-white to-crm-surface-soft p-4">
            <form
              className="grid grid-cols-[minmax(150px,1fr)_minmax(132px,0.86fr)_minmax(150px,1fr)_max-content] items-end gap-2 max-[1080px]:grid-cols-2 max-[760px]:grid-cols-1"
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
              <Field label="商品编号" htmlFor="code">
                <input
                  className="crm-control"
                  id="code"
                  type="search"
                  placeholder="输入商品编号"
                  value={draftFilters.code}
                  onChange={(event) => updateFilter("code", event.target.value)}
                />
              </Field>
              <Field label="商品名称" htmlFor="name">
                <input
                  className="crm-control"
                  id="name"
                  type="search"
                  placeholder="输入商品名称"
                  value={draftFilters.name}
                  onChange={(event) => updateFilter("name", event.target.value)}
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

          <div className="w-full overflow-x-hidden bg-white">
            <table className="w-full table-fixed border-collapse">
              <thead>
                <tr className="[&>th]:border-b [&>th]:border-crm-border [&>th]:bg-slate-50 [&>th]:px-2.5 [&>th]:py-3 [&>th]:text-left [&>th]:text-[11px] [&>th]:font-extrabold [&>th]:text-slate-600">
                  <th className="w-[16%]">商品编号</th>
                  <th className="w-[16%]">创建时间</th>
                  <th className="w-[22%]">商品名称</th>
                  <th className="w-[14%]">商品价格</th>
                  <th className="w-[118px] text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {pageProducts.map((product) => (
                  <tr
                    className="[&>td]:overflow-hidden [&>td]:whitespace-nowrap [&>td]:border-b [&>td]:border-crm-border [&>td]:px-2.5 [&>td]:py-3 [&>td]:text-[13px] [&>td]:font-normal [&>td]:text-slate-800 [&>td]:text-ellipsis"
                    key={product.id}
                  >
                    <td className="tabular-nums text-crm-muted">{product.code}</td>
                    <td className="text-crm-muted">{product.createdAt}</td>
                    <td>{product.name}</td>
                    <td className="tabular-nums font-extrabold text-crm-text">
                      {formatPrice(product.price)}
                    </td>
                    <td className="!overflow-visible text-right">
                      <div className="flex justify-end gap-[5px]">
                        <IconButton label="详情" onClick={() => setDetailProduct(product)}>
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </IconButton>
                        <IconButton label="修改" onClick={() => openEditDrawer(product)}>
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
                        </IconButton>
                        <IconButton label="删除" danger onClick={() => setDeleteProduct(product)}>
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
                {pageProducts.length === 0 ? (
                  <tr>
                    <td
                      className="border-b border-crm-border px-4 py-10 text-center text-[13px] text-crm-muted"
                      colSpan={5}
                    >
                      没有匹配的商品数据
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
                {filteredProducts.length}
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
        title="商品详情"
        open={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
      >
        {detailProduct ? (
          <div className="grid gap-3">
            <DetailRow label="商品编号" value={detailProduct.code} />
            <DetailRow label="创建时间" value={detailProduct.createdAt} />
            <DetailRow label="商品名称" value={detailProduct.name} />
            <DetailRow label="商品价格" value={formatPrice(detailProduct.price)} />
          </div>
        ) : null}
      </Drawer>

      <Drawer
        title="商品修改"
        open={Boolean(editingProduct)}
        onClose={() => setEditingProduct(null)}
      >
        <ProductForm
          disabled={isSaving}
          values={editValues}
          submitText={isSaving ? "保存中..." : "保存修改"}
          onChange={setEditValues}
          onSubmit={handleEditSubmit}
        />
      </Drawer>

      <Modal title="新增商品" open={isAddOpen} onClose={() => setIsAddOpen(false)}>
        <ProductForm
          disabled={isSaving}
          layout="grid"
          values={addValues}
          submitText={isSaving ? "添加中..." : "添加"}
          onChange={setAddValues}
          onSubmit={handleAddSubmit}
        />
      </Modal>

      <Modal
        title="删除确认"
        open={Boolean(deleteProduct)}
        onClose={() => setDeleteProduct(null)}
      >
        <p className="m-0 text-[13px] leading-6 text-crm-muted">
          确认删除商品{" "}
          <strong className="font-extrabold text-crm-text">{deleteProduct?.name}</strong>
          吗？删除后当前列表中将不再展示该商品。
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteProduct(null)}>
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

function Icon({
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

function ProductForm({
  disabled = false,
  layout = "stack",
  onChange,
  onSubmit,
  submitText,
  values,
}: {
  disabled?: boolean;
  layout?: "stack" | "grid";
  onChange: (values: ProductFormValues) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitText: string;
  values: ProductFormValues;
}) {
  function updateValue(key: keyof ProductFormValues, value: string) {
    onChange({ ...values, [key]: value });
  }

  return (
    <form
      className={[
        "grid gap-3",
        layout === "grid" ? "grid-cols-2 max-[520px]:grid-cols-1" : "",
      ].join(" ")}
      onSubmit={onSubmit}
    >
      <Field label="商品编号" htmlFor={`${submitText}-code`}>
        <input
          className="crm-control"
          id={`${submitText}-code`}
          required
          placeholder="例如：PROD-009"
          value={values.code}
          onChange={(event) => updateValue("code", event.target.value)}
          disabled={disabled}
        />
      </Field>
      <Field label="商品名称" htmlFor={`${submitText}-name`}>
        <input
          className="crm-control"
          id={`${submitText}-name`}
          required
          placeholder="输入商品名称"
          value={values.name}
          onChange={(event) => updateValue("name", event.target.value)}
          disabled={disabled}
        />
      </Field>
      <Field label="商品价格（元）" htmlFor={`${submitText}-price`}>
        <input
          className="crm-control"
          id={`${submitText}-price`}
          type="number"
          required
          min="0"
          step="0.01"
          placeholder="例如：19999"
          value={values.price}
          onChange={(event) => updateValue("price", event.target.value)}
          disabled={disabled}
        />
      </Field>
      <div
        className={[
          "mt-2 flex justify-end",
          layout === "grid" ? "col-span-2 max-[520px]:col-span-1" : "",
        ].join(" ")}
      >
        <Button type="submit" disabled={disabled}>
          {submitText}
        </Button>
      </div>
    </form>
  );
}
