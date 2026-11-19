import { AdminSettingsScreen } from "@/components/admin/screens/settings";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getAdminApiKey, getAdminSettings, getApiKeys } from "@/lib/data/platform";

export const instant = false;

export const metadata = {
  title: "Paramètres — Administration NETERO",
};

export default async function AdminSettingsPage() {
  await connection();
  const { user, profile } = await requireAdmin();
  const [settings, apiKey, keys] = await Promise.all([
    getAdminSettings(profile),
    getAdminApiKey(user.id),
    getApiKeys(),
  ]);
  const activeKey = keys.find(
    (key) => String(key.user_id) === user.id && !String(key.revoked_at ?? "")
  );
  return (
    <AdminSettingsScreen
      profile={profile}
      settings={settings}
      apiKey={apiKey}
      apiKeyId={activeKey ? String(activeKey.id) : null}
    />
  );
}
