import { promises as fs } from "node:fs";
import path from "node:path";
import RoleManagementPage, { type Role } from "@/components/role-management-page";

export const dynamic = "force-dynamic";

export default async function Roles() {
  const filePath = path.join(process.cwd(), "data", "roles.json");
  const file = await fs.readFile(filePath, "utf8");
  const roles = JSON.parse(file) as Role[];
  return <RoleManagementPage roles={roles} />;
}
