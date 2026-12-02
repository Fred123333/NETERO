import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const instant = false;

export const metadata = {
  title: "Mot de passe oublié — NETERO",
  description: "Recevez un lien pour réinitialiser votre mot de passe NETERO.",
};

export default async function MotDePasseOubliePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const initialError =
    params.error === "lien-expire"
      ? "Ce lien de réinitialisation est invalide ou a expiré. Demandez-en un nouveau."
      : undefined;

  return <ForgotPasswordForm initialError={initialError} />;
}
