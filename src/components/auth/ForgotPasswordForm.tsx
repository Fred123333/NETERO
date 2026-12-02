"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail } from "lucide-react";
import { authErrorMessage } from "@/lib/auth-errors";

export function ForgotPasswordForm({ initialError }: { initialError?: string }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setPending(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        setError(data.error ?? "Impossible d'envoyer l'email.");
        return;
      }

      setMessage(data.message ?? "Email envoyé.");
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
            Mot de passe <span className="text-primary-text">oublié ?</span>
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-2">
            Entrez votre email pour recevoir un lien de réinitialisation.
          </p>
        </div>

        {error && (
          <div className="mb-space-md p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-body-sm">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-space-md p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-body-sm">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="forgot-email" className="text-label-sm font-medium text-on-surface">
              Adresse email
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
              />
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                required
                className="w-full h-11 pl-10 pr-3 rounded-lg bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/50 border border-outline-variant/40 focus:outline-none focus:ring-1 focus:ring-[#FFD700]/50 focus:border-[#FFD700]/50 transition-colors text-body-md"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full h-11 rounded-lg bg-[#FFD700] hover:bg-[#e9c400] text-[#171717] font-label-md font-bold flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {pending ? "Envoi…" : "Envoyer le lien"}
          </button>
        </form>

        <div className="mt-space-lg pt-space-md border-t border-outline-variant/30 text-center text-body-sm text-on-surface-variant">
          <Link href="/connexion" className="text-primary-text font-semibold hover:underline">
            Retour à la connexion
          </Link>
        </div>
      </div>
    </div>
  );
}
