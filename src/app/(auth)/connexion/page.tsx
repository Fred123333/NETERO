import { LoginForm } from "@/components/auth/LoginForm";

export const instant = false;

export const metadata = {
  title: "Connexion — NETERO",
  description: "Connectez-vous à votre compte NETERO.",
};

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  return <LoginForm oauthError={params.error === "oauth"} />;
}