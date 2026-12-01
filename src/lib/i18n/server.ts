import { cache } from "react";
import { getCurrentProfile, getPreferences } from "@/lib/auth";
import { normalizeLang, type Lang } from "@/lib/i18n";

export const getLang = cache(async (): Promise<Lang> => {
  const profile = await getCurrentProfile();
  return normalizeLang(getPreferences(profile).language);
});
