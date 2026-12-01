"use client";

import { useActionState, useRef } from "react";
import { Camera, KeyRound, Save, Trash2 } from "lucide-react";
import type { Profiles } from "@/lib/auth";
import type { ActionState } from "@/app/(dashboard)/dashboard/actions";
import {
  removeAvatar,
  saveProfile,
  updateEmail,
  updatePassword,
  uploadAvatar,
} from "@/app/(dashboard)/dashboard/actions";
import { Avatar } from "@/components/dashboard/Avatar";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const initialState: ActionState = { ok: false, message: "" };

function Message({ state }: { state: ActionState }) {
  const { t } = useLanguage();
  if (!state.message) return null;
  return (
    <p
      className={`font-body-sm text-[11px] ${state.ok ? "text-emerald-400" : "text-red-400"}`}
      aria-live="polite"
    >
      {t(state.message)}
    </p>
  );
}

const fieldClass =
  "w-full rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2.5 font-body-sm text-body-sm text-on-surface placeholder:text-on-surface-variant/50 focus:border-[#FFD700]/50 focus:outline-none disabled:opacity-60";
const labelClass =
  "mb-1.5 block font-label-sm text-[11px] font-semibold text-on-surface-variant";
const primaryButton =
  "inline-flex items-center gap-2 rounded-lg bg-[#FFD700] px-4 py-2.5 font-label-md text-label-md font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed";
const secondaryButton =
  "inline-flex items-center gap-2 rounded-lg border border-outline-variant/40 px-3 py-1.5 font-label-sm text-[11px] font-semibold text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-50 disabled:cursor-not-allowed";

export function AvatarUpload({
  profile,
  email,
  canEdit,
}: {
  profile: Profiles;
  email: string | null;
  canEdit: boolean;
}) {
  const [state, formAction, pending] = useActionState(uploadAvatar, initialState);
  const [removeState, removeAction, removing] = useActionState(removeAvatar, initialState);
  const fileRef = useRef<HTMLInputElement>(null);
  const { t } = useLanguage();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <Avatar
        name={profile.full_name}
        email={email}
        url={profile.avatar_url}
        rounded="lg"
        className="h-20 w-20 text-2xl"
      />
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <form action={formAction} className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              name="avatar"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(event) => {
                if (event.currentTarget.files?.length) {
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              disabled={!canEdit || pending}
            />
            <button
              type="button"
              className={secondaryButton}
              onClick={() => fileRef.current?.click()}
              disabled={!canEdit || pending}
            >
              <Camera size={13} />
              {pending ? t("Envoi…") : t("Changer la photo")}
            </button>
          </form>
          <form action={removeAction}>
            <button
              type="submit"
              className={`${secondaryButton} hover:border-red-500/30 hover:text-red-400`}
              disabled={!canEdit || removing || !profile.avatar_url}
            >
              <Trash2 size={13} />
              {t("Retirer")}
            </button>
          </form>
        </div>
        <p className="font-body-sm text-[10px] text-on-surface-variant">
          {t("JPG, PNG ou WebP — 2 Mo maximum.")}
        </p>
        <Message state={state.ok ? state : removeState} />
      </div>
    </div>
  );
}

export function ProfileForm({ profile, canEdit }: { profile: Profiles; canEdit: boolean }) {
  const [state, formAction, pending] = useActionState(saveProfile, initialState);
  const { t } = useLanguage();

  return (
    <form action={formAction}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>{t("Nom complet")}</span>
          <input
            name="fullName"
            defaultValue={profile.full_name ?? ""}
            className={fieldClass}
            disabled={!canEdit}
          />
        </label>
        <label className="block">
          <span className={labelClass}>{t("Nom d'utilisateur")}</span>
          <input
            name="username"
            defaultValue={profile.username ?? ""}
            className={fieldClass}
            disabled={!canEdit}
          />
        </label>
        <label className="block">
          <span className={labelClass}>{t("Adresse email (affichage)")}</span>
          <input value={profile.email ?? ""} readOnly className={`${fieldClass} opacity-70`} />
        </label>
        <label className="block">
          <span className={labelClass}>{t("Téléphone")}</span>
          <input
            name="phone"
            type="tel"
            defaultValue={profile.phone ?? ""}
            className={fieldClass}
            disabled={!canEdit}
          />
        </label>
        <label className="block">
          <span className={labelClass}>{t("Localisation")}</span>
          <input
            name="location"
            defaultValue={profile.location ?? ""}
            className={fieldClass}
            disabled={!canEdit}
          />
        </label>
        <label className="block">
          <span className={labelClass}>{t("Site web")}</span>
          <input
            name="website"
            type="url"
            defaultValue={profile.website ?? ""}
            placeholder="https://exemple.com"
            className={fieldClass}
            disabled={!canEdit}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className={labelClass}>{t("Organisation")}</span>
          <input
            name="organization"
            defaultValue={profile.organization ?? ""}
            className={fieldClass}
            disabled={!canEdit}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className={labelClass}>{t("Bio")}</span>
          <textarea
            name="bio"
            rows={3}
            defaultValue={profile.bio ?? ""}
            className={`${fieldClass} resize-none`}
            disabled={!canEdit}
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Message state={state} />
        <button type="submit" className={primaryButton} disabled={!canEdit || pending}>
          <Save size={15} />
          {pending ? t("Enregistrement…") : t("Enregistrer les modifications")}
        </button>
      </div>
    </form>
  );
}

export function SecurityForm({
  email,
  providers,
  canEdit,
}: {
  email: string | null;
  providers: string[];
  canEdit: boolean;
}) {
  const [emailState, emailAction, emailPending] = useActionState(updateEmail, initialState);
  const [passwordState, passwordAction, passwordPending] = useActionState(
    updatePassword,
    initialState
  );
  const { t } = useLanguage();

  return (
    <div className="space-y-5">
      <form action={emailAction}>
        <p className="mb-2 font-label-sm text-[11px] uppercase tracking-wide text-on-surface-variant">
          {t("Changer d'adresse email")}
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>{t("Email actuel")}</span>
            <input value={email ?? ""} readOnly className={`${fieldClass} opacity-70`} />
          </label>
          <label className="block">
            <span className={labelClass}>{t("Nouvel email")}</span>
            <input name="email" type="email" placeholder="nouveau@email.com" className={fieldClass} disabled={!canEdit} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Message state={emailState} />
          <button type="submit" className={secondaryButton} disabled={!canEdit || emailPending}>
            <KeyRound size={13} />
            {t("Mettre à jour l'email")}
          </button>
        </div>
      </form>

      <form action={passwordAction} className="border-t border-outline-variant/15 pt-4">
        <p className="mb-2 font-label-sm text-[11px] uppercase tracking-wide text-on-surface-variant">
          {t("Changer de mot de passe")}
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>
              {providers.includes("email") ? t("Mot de passe actuel") : t("Mot de passe actuel (si défini)")}
            </span>
            <input name="currentPassword" type="password" className={fieldClass} />
          </label>
          <label className="block">
            <span className={labelClass}>{t("Nouveau mot de passe")}</span>
            <input name="newPassword" type="password" minLength={8} className={fieldClass} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Message state={passwordState} />
          <button type="submit" className={secondaryButton} disabled={passwordPending}>
            <KeyRound size={13} />
            {t("Mettre à jour le mot de passe")}
          </button>
        </div>
      </form>
    </div>
  );
}
