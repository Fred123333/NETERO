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
  if (
    value.includes("email_provider_disabled") ||
    value.includes("signups are disabled") ||
    value.includes("signup is disabled") ||
    value.includes("signups not allowed")
  ) {
    return "L'inscription par email est désactivée dans Supabase. Réactivez le provider Email (Authentication → Sign In / Providers → Email) et décochez uniquement « Confirm email ».";
  }
  if (value.includes("password should be at least")) {
    return "Le mot de passe doit contenir au moins 8 caractères.";
  }
  if (
    value.includes("rate limit") ||
    value.includes("too many") ||
    value.includes("over_email_send_rate_limit")
  ) {
    return "Limite d'envoi d'emails Supabase atteinte (≈2/heure). En test : désactivez « Confirm email » ou configurez un SMTP custom dans Supabase → Authentication.";
  }
  if (
    value.includes("email_address_invalid") ||
    value.includes("unable to validate email") ||
    value.includes("invalid email") ||
    (value.includes("email address") && value.includes("invalid"))
  ) {
    return "Adresse email invalide ou non acceptée. Utilisez une adresse réelle (Gmail, Outlook…), pas un domaine de test comme test.com ou example.com.";
  }
  if (value.includes("same password")) {
    return "Le nouveau mot de passe doit être différent de l'ancien.";
  }

  return "Une erreur est survenue. Réessayez.";
}
