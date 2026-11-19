import { AdminBoilerplatesScreen } from "@/components/admin/screens/boilerplates";
import { connection } from "next/server";
import { getBoilerplatesData } from "@/lib/data/platform";

export const instant = false;

export const metadata = {
  title: "Boilerplates — Administration NETERO",
};

export default async function AdminBoilerplatesPage() {
  await connection();
  const data = await getBoilerplatesData();
  return <AdminBoilerplatesScreen data={data} />;
}
