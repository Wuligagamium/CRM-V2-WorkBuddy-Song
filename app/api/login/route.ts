import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { phone, password } = (await request.json()) as {
      phone?: string;
      password?: string;
    };

    if (!phone?.trim() || !password?.trim()) {
      return NextResponse.json({ message: "请输入手机号和密码" }, { status: 400 });
    }

    const filePath = path.join(process.cwd(), "data", "accounts.json");
    const file = await fs.readFile(filePath, "utf8");
    const accounts = JSON.parse(file) as {
      id: string;
      phone: string;
      name: string;
      roleId: string;
      roleName: string;
      password: string;
    }[];

    const account = accounts.find((a) => a.phone === phone.trim());

    if (!account || account.password !== password) {
      return NextResponse.json({ message: "用户名或密码错误" }, { status: 401 });
    }

    // 读取角色权限
    const rolesPath = path.join(process.cwd(), "data", "roles.json");
    let permissions: unknown[] = [];
    try {
      const rolesFile = await fs.readFile(rolesPath, "utf8");
      const roles = JSON.parse(rolesFile) as { id: string; permissions: unknown[] }[];
      const role = roles.find((r) => r.id === account.roleId);
      permissions = role?.permissions ?? [];
    } catch {
      // roles.json 可能不存在
    }

    return NextResponse.json({
      user: {
        id: account.id,
        phone: account.phone,
        name: account.name,
        roleId: account.roleId,
        roleName: account.roleName,
      },
      permissions,
    });
  } catch {
    return NextResponse.json({ message: "登录服务异常" }, { status: 500 });
  }
}
