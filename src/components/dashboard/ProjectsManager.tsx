"use client";

import { useActionState, useState } from "react";
import { Boxes, FileEdit, Plus, Trash2 } from "lucide-react";
import type { UserProject } from "@/lib/data/user";
import type { ActionState } from "@/app/(dashboard)/dashboard/actions";
import { createProject, deleteProject, updateProject } from "@/app/(dashboard)/dashboard/actions";
import { StatusPill } from "@/components/dashboard/ui";
import { useLanguage } from "@/components/i18n/LanguageProvider";

const initialState: ActionState = { ok: false, message: "" };

const fieldClass =
  "w-full rounded-lg border border-outline-variant/30 bg-surface-container-lowest px-3 py-2 font-body-sm text-[12px] text-on-surface placeholder:text-on-surface-variant/50 focus:border-[#FFD700]/50 focus:outline-none";
const labelClass =
  "mb-1 block font-label-sm text-[10px] font-semibold uppercase text-on-surface-variant";
const primaryButton =
  "inline-flex items-center gap-2 rounded-lg bg-[#FFD700] px-3 py-2 font-label-sm text-[11px] font-semibold text-[#171717] transition-transform hover:bg-[#e9c400] active:scale-95 disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-2 rounded-lg border border-outline-variant/40 px-2.5 py-1.5 font-label-sm text-[11px] font-medium text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-50";

function Message({ state }: { state: ActionState }) {
  const { t } = useLanguage();
  if (!state.message) return null;
  return (
    <p className={`font-body-sm text-[11px] ${state.ok ? "text-emerald-400" : "text-red-400"}`} aria-live="polite">
      {t(state.message)}
    </p>
  );
}

function ProjectFields({ project }: { project?: UserProject }) {
  const { t } = useLanguage();
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="block">
        <span className={labelClass}>{t("Nom")}</span>
        <input name="name" defaultValue={project?.name} required className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>{t("Catégorie")}</span>
        <input name="category" defaultValue={project?.category ?? "SaaS"} required className={fieldClass} />
      </label>
      <label className="block sm:col-span-2">
        <span className={labelClass}>{t("Description")}</span>
        <textarea name="description" rows={2} defaultValue={project?.description} className={`${fieldClass} resize-none`} />
      </label>
      <label className="block">
        <span className={labelClass}>{t("Version")}</span>
        <input name="version" defaultValue={project?.version ?? "v1.0"} className={fieldClass} />
      </label>
      <label className="block">
        <span className={labelClass}>{t("Stack (séparée par des virgules)")}</span>
        <input
          name="stack"
          defaultValue={project?.stack.join(", ")}
          placeholder="Next.js, Supabase, Tailwind"
          className={fieldClass}
        />
      </label>
      <label className="block sm:col-span-2">
        <span className={labelClass}>{t("Statut")}</span>
        <select name="status" defaultValue={project?.status ?? "brouillon"} className={fieldClass}>
          <option value="brouillon">{t("Brouillon")}</option>
          <option value="staging">Staging</option>
          <option value="production">{t("Production")}</option>
        </select>
      </label>
    </div>
  );
}

export function ProjectsManager({
  projects,
  canAdd,
  canEdit,
}: {
  projects: UserProject[];
  canAdd: boolean;
  canEdit: boolean;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [createState, createAction, creating] = useActionState(createProject, initialState);
  const { t } = useLanguage();

  return (
    <div className="space-y-4">
      {canAdd && (
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-label-md text-label-md font-bold text-on-surface">{t("Ajouter un projet")}</h2>
              <p className="font-body-sm text-[11px] text-on-surface-variant">
                {t("Créez une fiche projet dans votre workspace personnel.")}
              </p>
            </div>
            <button type="button" className={primaryButton} onClick={() => setShowCreate((value) => !value)}>
              <Plus size={14} />
              {showCreate ? t("Fermer") : t("Nouveau projet")}
            </button>
          </div>

          {showCreate && (
            <form action={createAction} className="mt-4 border-t border-outline-variant/20 pt-4">
              <ProjectFields />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Message state={createState} />
                <button type="submit" className={primaryButton} disabled={creating}>
                  {creating ? t("Ajout…") : t("Créer le projet")}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container px-5 py-10 text-center">
          <Boxes size={28} className="mx-auto text-primary-text" />
          <p className="mt-3 font-label-md text-label-md font-semibold text-on-surface">
            {t("Aucun projet pour le moment")}
          </p>
          <p className="mt-1 font-body-sm text-[12px] text-on-surface-variant">
            {t("Ajoutez votre premier projet pour le retrouver ici et dans le générateur.")}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} canEdit={canEdit} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project, canEdit }: { project: UserProject; canEdit: boolean }) {
  const [updateState, updateAction, updating] = useActionState(updateProject, initialState);
  const [deleteState, deleteAction, deleting] = useActionState(deleteProject, initialState);
  const { t } = useLanguage();

  return (
    <div className="flex flex-col rounded-2xl border border-outline-variant/20 bg-surface-container p-5 transition-colors hover:border-[#FFD700]/30 hover:bg-surface-container-high">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-container-highest text-primary-text">
            <Boxes size={18} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-label-md text-[14px] font-bold text-on-surface">{project.name}</h2>
              <span className="rounded bg-surface-container-lowest px-1.5 py-0.5 font-code text-[10px] text-on-surface-variant">
                {project.version}
              </span>
            </div>
            <p className="mt-0.5 font-body-sm text-[11px] text-on-surface-variant">{project.category}</p>
          </div>
        </div>
        <StatusPill tone={project.tone}>{t(project.status)}</StatusPill>
      </div>

      {project.description && (
        <p className="mt-3 flex-1 font-body-sm text-[12px] leading-relaxed text-on-surface-variant">
          {project.description}
        </p>
      )}

      {project.stack.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {project.stack.map((item) => (
            <span
              key={item}
              className="rounded border border-outline-variant/30 bg-surface-container-lowest px-1.5 py-0.5 font-code text-[10px] text-on-surface-variant"
            >
              {item}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant/15 pt-3">
        <Message state={updateState.ok ? updateState : deleteState} />
        {canEdit && (
          <div className="flex items-center gap-1.5">
            <details className="group">
              <summary className={`${secondaryButton} list-none cursor-pointer`}>
                <FileEdit size={12} />
                {t("Modifier")}
              </summary>
              <form action={updateAction} className="mt-3 space-y-3 border-t border-outline-variant/20 pt-3">
                <input type="hidden" name="id" value={project.id} />
                <ProjectFields project={project} />
                <button type="submit" className={primaryButton} disabled={updating}>
                  {updating ? t("Enregistrement…") : t("Enregistrer")}
                </button>
              </form>
            </details>
            <form action={deleteAction}>
              <input type="hidden" name="id" value={project.id} />
              <button
                type="submit"
                className={`${secondaryButton} hover:border-red-500/30 hover:text-red-400`}
                disabled={deleting}
              >
                <Trash2 size={12} />
                {t("Supprimer")}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
