import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export type Account = {
  id: string;
  createdAt: string;
  phone: string;
  name: string;
  roleId: string;
  roleName: string;
  password: string;
};

export const dynamic = "force-dynamic";

const filePath = path.join(process.cwd(), "data", "accounts.json");

async function readAccounts() {
  const file = await fs.readFile(filePath, "utf8");
  return JSON.parse(file) as Account[];
}

async function writeAccounts(accounts: Account[]) {
  await fs.writeFile(filePath, `${JSON.stringify(accounts, null, 2)}\n`, "utf8");
}

function validatePayload(acc: Partial<Account>) {
  return Boolean(
    acc.id &&
      acc.createdAt &&
      acc.phone?.trim() &&
      acc.name?.trim() &&
      acc.roleId?.trim() &&
      acc.roleName?.trim() &&
      acc.password !== undefined,
  );
}

export async function GET() {
  const accounts = await readAccounts();
  return NextResponse.json({ accounts });
}

export async function POST(request: Request) {
  const acc = (await request.json()) as Account;
  if (!validatePayload(acc)) {
    return NextResponse.json({ message: "账号信息不完整" }, { status: 400 });
  }
  const accounts = await readAccounts();
  const next = [acc, ...accounts];
  await writeAccounts(next);
  return NextResponse.json({ accounts: next });
}

export async function PUT(request: Request) {
  const acc = (await request.json()) as Account;
  if (!validatePayload(acc)) {
    return NextResponse.json({ message: "账号信息不完整" }, { status: 400 });
  }
  const accounts = await readAccounts();
  const idx = accounts.findIndex((a) => a.id === acc.id);
  if (idx === -1) {
    return NextResponse.json({ message: "账号不存在" }, { status: 404 });
  }
  accounts[idx] = acc;
  await writeAccounts(accounts);
  return NextResponse.json({ accounts });
}

export async function DELETE(request: Request) {
  const { id } = (await request.json()) as { id?: string };
  if (!id) {
    return NextResponse.json({ message: "缺少账号编号" }, { status: 400 });
  }
  const accounts = await readAccounts();
  const next = accounts.filter((a) => a.id !== id);
  await writeAccounts(next);
  return NextResponse.json({ accounts: next });
}
