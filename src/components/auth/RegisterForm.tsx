"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { User, Mail, ArrowRight } from "lucide-react";
import { authErrorMessage } from "@/lib/auth-errors";
import { getSafeRedirect } from "@/lib/redirects";
import { PasswordInput } from "./PasswordInput";
import { SocialButtons } from "./SocialButtons";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setPending(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: name, email, password }),
      });
      const data = (await response.json()) as {
        error?: string;
        redirectTo?: string;
        requiresEmailConfirmation?: boolean;
      };

      if (!response.ok) {
        setError(data.error ?? authErrorMessage());
        return;
      }

      if (data.requiresEmailConfirmation) {
        setNotice(
          "Compte créé. Consultez votre boîte email pour confirmer votre adresse avant de vous connecter."
        );
        return;
      }

      const fallback = data.redirectTo ?? "/dashboard";
      router.replace(getSafeRedirect(window.location.search, fallback));
      router.refresh();
    } catch {
      setError(authErrorMessage());
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <div className="p-6 sm:p-space-xl rounded-2xl bg-surface-container border border-outline-variant/30 ">
        <div className="text-center mb-space-lg">
          <h1 className="font-headline-md text-headline-md font-bold text-balance text-on-surface sm:font-headline-lg sm:text-headline-lg">
            Créez votre <span className="text-primary-text">compte</span>
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-2">
            Rejoignez 4,800+ développeurs et expédiez vos SaaS plus vite.
          </p>
        </div>

        {error && (
          <div className="mb-space-md p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-body-sm">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-space-md p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-body-sm">
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-label-sm font-medium text-on-surface">
              Nom complet
            </label>
            <div className="relative">
              <User
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
              />
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jean Dupont"
                required
                className="w-full h-11 pl-10 pr-3 rounded-lg bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/50 border border-outline-variant/40 focus:outline-none focus:ring-1 focus:ring-[#FFD700]/50 focus:border-[#FFD700]/50 transition-colors text-body-md"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="email-register" className="text-label-sm font-medium text-on-surface">
              Adresse email
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
              />
              <input
                id="email-register"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                required
                className="w-full h-11 pl-10 pr-3 rounded-lg bg-surface-container-lowest text-on-surface placeholder:text-on-surface-variant/50 border border-outline-variant/40 focus:outline-none focus:ring-1 focus:ring-[#FFD700]/50 focus:border-[#FFD700]/50 transition-colors text-body-md"
              />
            </div>
          </div>

          <PasswordInput
            id="password-register"
            label="Mot de passe"
            value={password}
            onChange={setPassword}
            placeholder="8 caractères minimum"
            required
          />

          <PasswordInput
            id="confirm-register"
            label="Confirmer le mot de passe"
            value={confirm}
            onChange={setConfirm}
            placeholder="••••••••"
            required
          />

          <label className="flex items-start gap-2.5 cursor-pointer text-body-sm text-on-surface-variant">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              required
              className="mt-0.5 accent-[#FFD700] w-4 h-4 rounded"
            />
            <span>
              J&apos;accepte les{" "}
              <Link href="/conditions-utilisation" className="text-primary-text hover:underline">
                conditions génèrales
              </Link>{" "}
              et la{" "}
              <Link href="/politique-confidentialite" className="text-primary-text hover:underline">
                politique de confidentialité
              </Link>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={pending}
            className="w-full h-11 rounded-lg bg-[#FFD700] hover:bg-[#e9c400] text-[#171717] font-label-md font-bold flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {pending ? "Création…" : "Créer mon compte"}
            <ArrowRight size={16} />
          </button>
        </form>

        <SocialButtons />

        <div className="mt-space-lg pt-space-md border-t border-outline-variant/30 text-center text-body-sm text-on-surface-variant">
          Déjà un compte ?{" "}
          <Link href="/connexion" className="text-primary-text font-semibold hover:underline">
            Se connecter
          </Link>
        </div>
      </div>
    </div>
  );
}