"use client";

import { useActionState, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { updatePermissions, type ActionState } from "@/app/(dashboard)/dashboard/actions";
import type { UserPermissions } from "@/lib/auth";

const initialState: ActionState = { ok: false, message: "" };

export interface PermissionUser {
  id: string;
  name: string;
  email: string;
  permissions: UserPermissions;
}

const defaults: UserPermissions = { view: true, edit: true, add: true };

export function PermissionsManager({ users }: { users: PermissionUser[] }) {
  const [selectedId, setSelectedId] = useState(users[0]?.id ?? "");
  const [state, formAction, pending] = useActionState(updatePermissions, initialState);
  const selected = users.find((user) => user.id === selectedId) ?? users[0];

  return (
    <section className="rounded-2xl border border-outline-variant/35 bg-surface-container-low p-5">
      <div className="flex items-center gap-2">
        <ShieldCheck size={16} className="text-primary-text" />
        <div>
          <h2 className="font-label-md text-label-md font-bold text-on-surface">
            Permissions utilisateurs
          </h2>
          <p className="font-body-sm text-[11px] text-on-surface-variant">
            Définissez les droits de voir, modifier et ajouter pour chaque compte.
          </p>
        </div>
      </div>

      {users.length === 0 ? (
        <p className="mt-4 font-body-sm text-[12px] text-on-surface-variant">
          Aucun profil utilisateur disponible.
        </p>
      ) : (
        <form key={selectedId} action={formAction} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant">
              Utilisateur
            </span>
            <select
              name="userId"
              value={selectedId}
              onChange={(event) => setSelectedId(event.target.value)}
              className="w-full rounded-lg border border-outline-variant/35 bg-surface px-3 py-2 font-body-sm text-[12px] text-on-surface"
            >
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} — {user.email}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap items-end gap-4">
            {(["view", "edit", "add"] as const).map((key) => (
              <label key={key} className="inline-flex items-center gap-2 pb-2">
                <input
                  type="checkbox"
                  name={key}
                  defaultChecked={(selected?.permissions ?? defaults)[key]}
                  className="h-4 w-4 accent-[#FFD700]"
                />
                <span className="font-label-sm text-[11px] font-medium capitalize text-on-surface">
                  {key === "view" ? "Voir" : key === "edit" ? "Modifier" : "Ajouter"}
                </span>
              </label>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
            {state.message && (
              <p className={`font-body-sm text-[11px] ${state.ok ? "text-emerald-400" : "text-red-400"}`} aria-live="polite">
                {state.message}
              </p>
            )}
            <button
              type="submit"
              className="rounded-lg bg-[#FFD700] px-3 py-2 font-label-sm text-[11px] font-semibold text-[#171717] disabled:opacity-50"
              disabled={pending}
            >
              Enregistrer les permissions
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
