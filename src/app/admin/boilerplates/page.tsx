import { AdminBoilerplatesScreen } from "@/components/admin/screens/boilerplates";
import { connection } from "next/server";
import { getBoilerplateJobs, getBoilerplatesData } from "@/lib/data/platform";

export const instant = false;

export const metadata = {
  title: "Boilerplates — Administration NETERO",
};

export default async function AdminBoilerplatesPage() {
  await connection();
  const [data, jobs] = await Promise.all([getBoilerplatesData(), getBoilerplateJobs()]);
  return <AdminBoilerplatesScreen data={data} jobs={jobs} />;
}
