"use client";

import { useActionState, useEffect } from "react";
import { Bell, Globe, Palette, Save } from "lucide-react";
import type { ActionState } from "@/app/(dashboard)/dashboard/actions";
import { savePreferences } from "@/app/(dashboard)/dashboard/actions";
import type { UserPreferences } from "@/lib/auth";
import { useTheme } from "@/components/layout/ThemeProvider";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import type { Lang } from "@/lib/i18n";

const initialState: ActionState = { ok: false, message: "" };

const notifications = [
  { key: "generation", label: "Fin de génération IA", description: "Recevoir un email dès qu'un build est terminé." },
  { key: "boilerplates", label: "Nouveaux boilerplates", description: "Alertes lors de la publication de templates." },
  { key: "security", label: "Mises à jour de sécurité", description: "Patchs critiques et avis de vulnérabilité." },
  { key: "weekly", label: "Rapport hebdomadaire", description: "Résumé d'activité du workspace chaque lundi." },
] as const;

export function PreferencesForm({
  preferences,
  canEdit,
}: {
  preferences: UserPreferences;
  canEdit: boolean;
}) {
  const [state, formAction, pending] = useActionState(savePreferences, initialState);
  const { theme, setTheme } = useTheme();
  const { lang, setLang, t } = useLanguage();

  useEffect(() => {
    if (!localStorage.getItem("netero-theme")) {
      setTheme(preferences.theme === "light" ? "light" : "dark");
    }
  }, [preferences.theme, setTheme]);

  function applyTheme(value: string) {
    if (value !== "dark" && value !== "light") return;
    setTheme(value);
  }

  const selectClass =
    "rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2 font-code text-[11px] text-on-surface focus:border-[#FFD700]/50 focus:outline-none disabled:opacity-60";

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
        <label className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant/25 bg-surface-container-lowest px-3 py-2.5">
          <span className="inline-flex items-center gap-2 font-body-sm text-[12px] text-on-surface-variant">
            <Palette size={14} className="text-primary-text" />
            {t("Apparence")}
          </span>
          <select
            name="theme"
            value={theme}
            onChange={(event) => applyTheme(event.target.value)}
            className={selectClass}
            disabled={!canEdit}
          >
            <option value="dark">{t("Sombre")}</option>
            <option value="light">{t("Clair")}</option>
          </select>
        </label>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant/25 bg-surface-container-lowest px-3 py-2.5">
          <span className="inline-flex items-center gap-2 font-body-sm text-[12px] text-on-surface-variant">
            <Globe size={14} className="text-primary-text" />
            {t("Langue")}
          </span>
          <select
            name="language"
            value={lang}
            onChange={(event) => {
              setLang(event.target.value as Lang);
              event.currentTarget.form?.requestSubmit();
            }}
            className={selectClass}
            disabled={!canEdit}
          >
            <option value="fr">Français</option>
            <option value="en">English</option>
          </select>
        </label>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant/25 bg-surface-container-lowest px-3 py-2.5 sm:col-span-2">
          <span className="inline-flex items-center gap-2 font-body-sm text-[12px] text-on-surface-variant">
            <Bell size={14} className="text-primary-text" />
            {t("Densité d'affichage")}
          </span>
          <select name="density" defaultValue={preferences.density} className={selectClass} disabled={!canEdit}>
            <option value="comfort">{t("Confort")}</option>
            <option value="compact">{t("Compact")}</option>
          </select>
        </label>
      </div>

      <div className="divide-y divide-outline-variant/15 border-t border-outline-variant/20">
        {notifications.map((item) => (
          <label key={item.key} className="flex items-center justify-between gap-4 px-5 py-3">
            <span>
              <span className="block font-label-sm text-[12px] font-semibold text-on-surface">{t(item.label)}</span>
              <span className="block font-body-sm text-[10px] text-on-surface-variant">{t(item.description)}</span>
            </span>
            <input
              type="checkbox"
              name={item.key}
              defaultChecked={preferences.notifications[item.key]}
              disabled={!canEdit}
              className="h-4 w-4 shrink-0 accent-[#FFD700]"
            />
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-5">
        {state.message && (
          <p className={`font-body-sm text-[11px] ${state.ok ? "text-emerald-400" : "text-red-400"}`} aria-live="polite">
            {t(state.message)}
          </p>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-[#FFD700] px-4 py-2.5 font-label-md text-label-md font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 disabled:opacity-50"
          disabled={!canEdit || pending}
        >
          <Save size={15} />
          {pending ? t("Enregistrement…") : t("Enregistrer les préférences")}
        </button>
      </div>
    </form>
  );
}
