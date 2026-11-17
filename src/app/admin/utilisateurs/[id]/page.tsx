import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AdminUserDetailScreen } from "@/components/admin/screens/user-detail";
import { PermissionsManager } from "@/components/admin/PermissionsManager";
import { requireAdmin } from "@/lib/auth";
import { getAdminUser, getAdminUserProjects } from "@/lib/data/admin-users";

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
  await connection();
  await requireAdmin();

  const user = await getAdminUser(id);
  if (!user) notFound();

  const projects = await getAdminUserProjects(id);

  return (
    <div className="space-y-6">
      <PermissionsManager
        users={[
          {
            id: user.id,
            name: user.name,
            email: user.email,
            permissions: user.permissions,
          },
        ]}
      />
      <AdminUserDetailScreen user={user} projects={projects} />
    </div>
  );
}
