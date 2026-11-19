import { AdminProjectsScreen } from "@/components/admin/screens/projects";
import { connection } from "next/server";
import { getAdminProjectsData } from "@/lib/data/platform";

export const instant = false;

export const metadata = {
  title: "Projets générés — Administration NETERO",
};

export default async function AdminProjectsPage() {
  await connection();
  const data = await getAdminProjectsData();
  return <AdminProjectsScreen data={data} />;
}
