import { promises as fs } from "node:fs";
import path from "node:path";
import AccountManagementPage, { type Account } from "@/components/accounts-management-page";

export type Role = {
  id: string;
  createdAt: string;
  name: string;
  permissions: unknown[];
};

export const dynamic = "force-dynamic";

async function readJson<T>(relativePath: string): Promise<T> {
  const fp = path.join(process.cwd(), "data", relativePath);
  return JSON.parse(await fs.readFile(fp, "utf8")) as T;
}

export default async function Accounts() {
  const [accounts, roles] = await Promise.all([
    readJson<Account[]>("accounts.json"),
    readJson<Role[]>("roles.json"),
  ]);
  return <AccountManagementPage accounts={accounts} roles={roles} />;
}
