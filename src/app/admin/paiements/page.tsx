import { AdminPaymentsScreen } from "@/components/admin/screens/payments";
import { connection } from "next/server";
import { getPaymentsData } from "@/lib/data/platform";

export const instant = false;

export const metadata = {
  title: "Paiements & Revenus — Administration NETERO",
};

export default async function AdminPaymentsPage() {
  await connection();
  const data = await getPaymentsData();
  return <AdminPaymentsScreen data={data} />;
}
