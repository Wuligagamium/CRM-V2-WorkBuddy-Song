import { promises as fs } from "node:fs";
import path from "node:path";
import OrderManagementPage from "@/components/order-management-page";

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

export const dynamic = "force-dynamic";

async function readJson<T>(relativePath: string): Promise<T> {
  const filePath = path.join(process.cwd(), "data", relativePath);
  const file = await fs.readFile(filePath, "utf8");
  return JSON.parse(file) as T;
}

export default async function Orders() {
  const [orders, leads, products] = await Promise.all([
    readJson<Order[]>("orders.json"),
    readJson<Lead[]>("leads.json"),
    readJson<Product[]>("products.json"),
  ]);

  return <OrderManagementPage orders={orders} leads={leads} products={products} />;
}
