import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { id, oldPassword, newPassword } = (await request.json()) as {
      id?: string;
      oldPassword?: string;
      newPassword?: string;
    };

    if (!id || !oldPassword || !newPassword) {
      return NextResponse.json({ message: "参数不完整" }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ message: "新密码长度不能少于6位" }, { status: 400 });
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

    const idx = accounts.findIndex((a) => a.id === id);
    if (idx === -1) {
      return NextResponse.json({ message: "账号不存在" }, { status: 404 });
    }

    if (accounts[idx].password !== oldPassword) {
      return NextResponse.json({ message: "原密码错误" }, { status: 400 });
    }

    accounts[idx].password = newPassword;
    await fs.writeFile(filePath, `${JSON.stringify(accounts, null, 2)}\n`, "utf8");

    return NextResponse.json({ message: "密码修改成功" });
  } catch {
    return NextResponse.json({ message: "服务异常" }, { status: 500 });
  }
}
