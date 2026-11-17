import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata = {
  title: "Mot de passe oublié — NETERO",
  description: "Recevez un lien pour réinitialiser votre mot de passe NETERO.",
};

export default function MotDePasseOubliePage() {
  return <ForgotPasswordForm />;
}
