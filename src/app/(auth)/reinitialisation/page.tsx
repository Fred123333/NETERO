import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { getCurrentUser } from "@/lib/auth";

export const instant = false;

export const metadata = {
  title: "Réinitialisation du mot de passe — NETERO",
  description: "Choisissez un nouveau mot de passe pour votre compte NETERO.",
};

export default async function ReinitialisationPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="w-full max-w-md">
        <div className="p-6 sm:p-space-xl rounded-2xl bg-surface-container border border-outline-variant/30 text-center">
          <h1 className="font-headline-lg text-headline-md sm:text-headline-lg font-bold text-on-surface">
            Lien <span className="text-primary-text">invalide ou expiré</span>
          </h1>
          <p className="text-body-sm text-on-surface-variant mt-2">
            Ce lien de réinitialisation a déjà été utilisé ou a expiré. Demande un nouveau lien pour continuer.
          </p>
          <Link
            href="/mot-de-passe-oublie"
            className="mt-space-lg inline-flex items-center justify-center w-full h-11 rounded-lg bg-[#FFD700] hover:bg-[#e9c400] text-[#171717] font-label-md font-bold shadow-lg transition-transform active:scale-[0.98]"
          >
            Demander un nouveau lien
          </Link>
          <div className="mt-space-md text-center text-body-sm text-on-surface-variant">
            <Link href="/connexion" className="text-primary-text font-semibold hover:underline">
              Retour à la connexion
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <ResetPasswordForm />;
}
