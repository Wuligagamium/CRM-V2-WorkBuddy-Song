import { promises as fs } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

export type Product = {
  id: string;
  createdAt: string;
  code: string;
  name: string;
  price: number;
};

export const dynamic = "force-dynamic";

const filePath = path.join(process.cwd(), "data", "products.json");

async function readProducts() {
  const file = await fs.readFile(filePath, "utf8");
  return JSON.parse(file) as Product[];
}

async function writeProducts(products: Product[]) {
  await fs.writeFile(filePath, `${JSON.stringify(products, null, 2)}\n`, "utf8");
}

function validateProductPayload(product: Partial<Product>) {
  return Boolean(
    product.id &&
      product.createdAt &&
      product.code?.trim() &&
      product.name?.trim() &&
      typeof product.price === "number" &&
      product.price >= 0,
  );
}

export async function GET() {
  const products = await readProducts();
  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const product = (await request.json()) as Product;

  if (!validateProductPayload(product)) {
    return NextResponse.json({ message: "商品信息不完整" }, { status: 400 });
  }

  const products = await readProducts();
  const nextProducts = [product, ...products];
  await writeProducts(nextProducts);

  return NextResponse.json({ products: nextProducts });
}

export async function PUT(request: Request) {
  const product = (await request.json()) as Product;

  if (!validateProductPayload(product)) {
    return NextResponse.json({ message: "商品信息不完整" }, { status: 400 });
  }

  const products = await readProducts();
  const exists = products.some((item) => item.id === product.id);

  if (!exists) {
    return NextResponse.json({ message: "商品不存在" }, { status: 404 });
  }

  const nextProducts = products.map((item) => (item.id === product.id ? product : item));
  await writeProducts(nextProducts);

  return NextResponse.json({ products: nextProducts });
}

export async function DELETE(request: Request) {
  const { id } = (await request.json()) as { id?: string };

  if (!id) {
    return NextResponse.json({ message: "缺少商品编号" }, { status: 400 });
  }

  const products = await readProducts();
  const nextProducts = products.filter((product) => product.id !== id);
  await writeProducts(nextProducts);

  return NextResponse.json({ products: nextProducts });
}
