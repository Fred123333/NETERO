import { AdminOverviewScreen } from "@/components/admin/screens/overview";
import { connection } from "next/server";
import { getOverviewData } from "@/lib/data/platform";

export const instant = false;

export const metadata = {
  title: "Vue d'ensemble — Administration NETERO",
};

export default async function AdminOverviewPage() {
  await connection();
  const data = await getOverviewData();
  return <AdminOverviewScreen data={data} />;
}
