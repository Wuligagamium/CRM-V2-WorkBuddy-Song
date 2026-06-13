import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export type RolePermission = {
  page: string;
  functions: string[];
  dataScope: "全部" | "仅自己";
};

export type Role = {
  id: string;
  createdAt: string;
  name: string;
  permissions: RolePermission[];
};

export const dynamic = "force-dynamic";

const filePath = path.join(process.cwd(), "data", "roles.json");

async function readRoles() {
  const file = await fs.readFile(filePath, "utf8");
  return JSON.parse(file) as Role[];
}

async function writeRoles(roles: Role[]) {
  await fs.writeFile(filePath, `${JSON.stringify(roles, null, 2)}\n`, "utf8");
}

export async function GET() {
  const roles = await readRoles();
  return NextResponse.json({ roles });
}

export async function POST(request: Request) {
  const role = (await request.json()) as Role;

  if (!role.id || !role.name?.trim()) {
    return NextResponse.json({ message: "角色信息不完整" }, { status: 400 });
  }

  const roles = await readRoles();
  const nextRoles = [role, ...roles];
  await writeRoles(nextRoles);

  return NextResponse.json({ roles: nextRoles });
}

export async function PUT(request: Request) {
  const role = (await request.json()) as Role;

  if (!role.id || !role.name?.trim()) {
    return NextResponse.json({ message: "角色信息不完整" }, { status: 400 });
  }

  const roles = await readRoles();
  const existIndex = roles.findIndex((item) => item.id === role.id);

  if (existIndex === -1) {
    return NextResponse.json({ message: "角色不存在" }, { status: 404 });
  }

  roles[existIndex] = role;
  await writeRoles(roles);

  return NextResponse.json({ roles });
}

export async function DELETE(request: Request) {
  const { id } = (await request.json()) as { id?: string };

  if (!id) {
    return NextResponse.json({ message: "缺少角色编号" }, { status: 400 });
  }

  const roles = await readRoles();
  const nextRoles = roles.filter((role) => role.id !== id);
  await writeRoles(nextRoles);

  return NextResponse.json({ roles: nextRoles });
}
