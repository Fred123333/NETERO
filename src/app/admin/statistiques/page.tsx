import { AdminStatsScreen } from "@/components/admin/screens/stats";
import { connection } from "next/server";
import { getStatsData } from "@/lib/data/platform";

export const instant = false;

export const metadata = {
  title: "Statistiques & Rapports — Administration NETERO",
};

export default async function AdminStatsPage() {
  await connection();
  const data = await getStatsData();
  return <AdminStatsScreen data={data} />;
}
