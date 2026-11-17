import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata = {
  title: "Réinitialisation du mot de passe — NETERO",
  description: "Choisissez un nouveau mot de passe pour votre compte NETERO.",
};

export default function ReinitialisationPage() {
  return <ResetPasswordForm />;
}
