import { notFound } from "next/navigation";
import { connection } from "next/server";
import { adminUsers } from "@/lib/data/admin";
import { AdminUserDetailScreen } from "@/components/admin/screens/user-detail";
import { PermissionsManager } from "@/components/admin/PermissionsManager";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { UserPermissions } from "@/lib/auth";

export const instant = false;

export const metadata = {
  title: "Fiche utilisateur — Administration NETERO",
};

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!adminUsers.some((user) => user.id === id)) notFound();

  await connection();
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, username, permissions")
    .order("email");

  const users = (data ?? []).map((row) => ({
    id: row.id,
    name: row.full_name || row.username || "Utilisateur",
    email: row.email ?? "—",
    permissions: (row.permissions ?? { view: true, edit: true, add: true }) as UserPermissions,
  }));

  return (
    <div className="space-y-6">
      <PermissionsManager users={users} />
      <AdminUserDetailScreen userId={id} />
    </div>
  );
}
