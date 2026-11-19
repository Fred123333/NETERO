import { AdminSubscriptionsScreen } from "@/components/admin/screens/subscriptions";
import { connection } from "next/server";
import { getSubscriptionsData } from "@/lib/data/platform";

export const instant = false;

export const metadata = {
  title: "Abonnements — Administration NETERO",
};

export default async function AdminSubscriptionsPage() {
  await connection();
  const data = await getSubscriptionsData();
  return <AdminSubscriptionsScreen data={data} />;
}
