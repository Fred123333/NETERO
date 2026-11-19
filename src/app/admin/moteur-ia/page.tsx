import { AdminAiScreen } from "@/components/admin/screens/ai";
import { connection } from "next/server";
import { getAiData } from "@/lib/data/platform";

export const instant = false;

export const metadata = {
  title: "Moteur IA & Pipeline — Administration NETERO",
};

export default async function AdminAiPage() {
  await connection();
  const data = await getAiData();
  return <AdminAiScreen data={data} />;
}
