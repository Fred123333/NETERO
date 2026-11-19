import { AdminNotificationsScreen } from "@/components/admin/screens/notifications";
import { connection } from "next/server";
import { getNotifications, getNotificationsData } from "@/lib/data/platform";
import type { AdminKpi, AdminNotification, AdminTone } from "@/lib/data/admin";
import { formatDateTime } from "@/lib/format";

export const instant = false;

export const metadata = {
  title: "Notifications — Administration NETERO",
};

type NotificationsData = { kpis: AdminKpi[]; rows: AdminNotification[] };

function text(value: unknown, fallback = "") {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

async function loadNotificationsData(): Promise<NotificationsData> {
  try {
    return await getNotificationsData();
  } catch {
    const rows: AdminNotification[] = (await getNotifications()).map((row) => ({
      id: text(row.id),
      title: text(row.title),
      detail: text(row.detail),
      time: formatDateTime(text(row.created_at)),
      tone: text(row.tone, "info") as AdminTone,
      read: row.read === true,
      category: text(row.category, "Système") as AdminNotification["category"],
    }));
    const kpis: AdminKpi[] = [
      { label: "Notifications", value: String(rows.length), hint: "Journal complet", icon: "activity" },
      { label: "Non lues", value: String(rows.filter((row) => !row.read).length), hint: "À traiter", icon: "bell" },
      { label: "Sécurité", value: String(rows.filter((row) => row.category === "Sécurité").length), hint: "Alertes sécurité", icon: "shield" },
    ];
    return { kpis, rows };
  }
}

export default async function AdminNotificationsPage() {
  await connection();
  const data = await loadNotificationsData();
  return <AdminNotificationsScreen data={data} />;
}
