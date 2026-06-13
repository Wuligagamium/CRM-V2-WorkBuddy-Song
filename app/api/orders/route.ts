import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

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

const filePath = path.join(process.cwd(), "data", "orders.json");

async function readOrders() {
  const file = await fs.readFile(filePath, "utf8");
  return JSON.parse(file) as Order[];
}

async function writeOrders(orders: Order[]) {
  await fs.writeFile(filePath, `${JSON.stringify(orders, null, 2)}\n`, "utf8");
}

function validateOrderPayload(order: Partial<Order>) {
  return Boolean(
    order.id &&
      order.createdAt &&
      order.customerPhone?.trim() &&
      order.customerName?.trim() &&
      order.productId?.trim() &&
      order.productCode?.trim() &&
      order.productName?.trim() &&
      typeof order.amount === "number" &&
      order.amount >= 0,
  );
}

export async function GET() {
  const orders = await readOrders();
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  const order = (await request.json()) as Order;

  if (!validateOrderPayload(order)) {
    return NextResponse.json({ message: "订单信息不完整" }, { status: 400 });
  }

  const orders = await readOrders();
  const nextOrders = [order, ...orders];
  await writeOrders(nextOrders);

  return NextResponse.json({ orders: nextOrders });
}

export async function PUT(request: Request) {
  const order = (await request.json()) as Order;

  if (!validateOrderPayload(order)) {
    return NextResponse.json({ message: "订单信息不完整" }, { status: 400 });
  }

  const orders = await readOrders();
  const exists = orders.some((item) => item.id === order.id);

  if (!exists) {
    return NextResponse.json({ message: "订单不存在" }, { status: 404 });
  }

  const nextOrders = orders.map((item) => (item.id === order.id ? order : item));
  await writeOrders(nextOrders);

  return NextResponse.json({ orders: nextOrders });
}

export async function DELETE(request: Request) {
  const { id } = (await request.json()) as { id?: string };

  if (!id) {
    return NextResponse.json({ message: "缺少订单编号" }, { status: 400 });
  }

  const orders = await readOrders();
  const nextOrders = orders.filter((order) => order.id !== id);
  await writeOrders(nextOrders);

  return NextResponse.json({ orders: nextOrders });
}
