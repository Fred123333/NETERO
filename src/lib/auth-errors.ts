export function authErrorMessage(message?: string | null): string {
  const value = (message ?? "").toLowerCase();

  if (value.includes("invalid login credentials")) {
    return "Email ou mot de passe incorrect.";
  }
  if (value.includes("email not confirmed")) {
    return "Confirmez votre adresse email avant de vous connecter.";
  }
  if (value.includes("user already registered")) {
    return "Un compte existe déjà avec cet email.";
  }
  if (value.includes("password should be at least")) {
    return "Le mot de passe doit contenir au moins 8 caractères.";
  }
  if (value.includes("unable to validate email") || value.includes("invalid email")) {
    return "Adresse email invalide.";
  }
  if (value.includes("rate limit") || value.includes("too many")) {
    return "Limite d'envoi d'emails Supabase atteinte. En test : désactivez « Confirm email » ou configurez un SMTP custom dans Supabase → Authentication.";
  }
  if (value.includes("same password")) {
    return "Le nouveau mot de passe doit être différent de l'ancien.";
  }

  return "Une erreur est survenue. Réessayez.";
}
