"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Mail, ArrowRight } from "lucide-react";
import { authErrorMessage } from "@/lib/auth-errors";
import { getSafeRedirect } from "@/lib/redirects";
import { PasswordInput } from "./PasswordInput";
import { SocialButtons } from "./SocialButtons";

export function LoginForm({ oauthError = false }: { oauthError?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    oauthError ? "La connexion via le fournisseur a échoué. Réessayez." : null
  );
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json()) as { error?: string; redirectTo?: string };

      if (!response.ok) {
        setError(data.error ?? authErrorMessage());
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
            Heureux de vous <span className="text-primary-text">revoir !</span>
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-2">
            Connectez-vous pour accéder à votre espace NETERO.
          </p>
        </div>

        {error && (
          <div className="mb-space-md p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-body-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-space-md">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-label-sm font-medium text-on-surface">
              Adresse email
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant"
              />
              <input
                id="email"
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
            id="password"
            label="Mot de passe"
            value={password}
            onChange={setPassword}
            placeholder="••••••••"
            required
          />

          <div className="flex justify-end">
            <Link
              href="/mot-de-passe-oublie"
              className="text-label-sm text-primary-text hover:underline"
            >
              Mot de passe oublié ?
            </Link>
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full h-11 rounded-lg bg-[#FFD700] hover:bg-[#e9c400] text-[#171717] font-label-md font-bold flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {pending ? "Connexion…" : "Se connecter"}
            <ArrowRight size={16} />
          </button>
        </form>

        <SocialButtons />

        <div className="mt-space-lg pt-space-md border-t border-outline-variant/30 text-center text-body-sm text-on-surface-variant">
          Pas encore de compte ?{" "}
          <Link href="/inscription" className="text-primary-text font-semibold hover:underline">
            S&apos;inscrire
          </Link>
        </div>
      </div>
    </div>
  );
}