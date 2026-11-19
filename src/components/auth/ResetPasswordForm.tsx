"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PasswordInput } from "./PasswordInput";
import { authErrorMessage } from "@/lib/auth-errors";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setPending(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as { error?: string; redirectTo?: string };

      if (!response.ok) {
        setError(data.error ?? "Impossible de modifier le mot de passe.");
        return;
      }

      router.replace(data.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError(authErrorMessage());
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="p-6 sm:p-space-xl rounded-2xl bg-surface-container border border-outline-variant/30">
        <div className="text-center mb-space-lg">
          <h1 className="font-headline-lg text-headline-md sm:text-headline-lg font-bold text-on-surface">
            Nouveau <span className="text-primary-text">mot de passe</span>
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-2">
            Choisissez un nouveau mot de passe pour votre compte NETERO.
          </p>
        </div>

        {error && (
          <div className="mb-space-md p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-body-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
          <PasswordInput
            id="new-password"
            label="Nouveau mot de passe"
            value={password}
            onChange={setPassword}
            placeholder="8 caractères minimum"
            required
          />
          <PasswordInput
            id="confirm-new-password"
            label="Confirmer le mot de passe"
            value={confirm}
            onChange={setConfirm}
            placeholder="••••••••"
            required
          />

          <button
            type="submit"
            disabled={pending}
            className="w-full h-11 rounded-lg bg-[#FFD700] hover:bg-[#e9c400] text-[#171717] font-label-md font-bold flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {pending ? "Mise à jour…" : "Mettre à jour le mot de passe"}
          </button>
        </form>

        <div className="mt-space-lg pt-space-md border-t border-outline-variant/30 text-center text-body-sm text-on-surface-variant">
          <Link href="/connexion" className="text-primary-text font-semibold hover:underline">
            Aller à la connexion
          </Link>
        </div>
      </div>
    </div>
  );
}
