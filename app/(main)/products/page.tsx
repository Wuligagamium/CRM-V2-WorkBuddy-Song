import { promises as fs } from "node:fs";
import path from "node:path";
import ProductManagementPage, { type Product } from "@/components/product-management-page";

export const dynamic = "force-dynamic";

async function getProducts() {
  const filePath = path.join(process.cwd(), "data", "products.json");
  const file = await fs.readFile(filePath, "utf8");
  return JSON.parse(file) as Product[];
}

export default async function Products() {
  const products = await getProducts();
  return <ProductManagementPage products={products} />;
}
