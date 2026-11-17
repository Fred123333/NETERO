import { NextResponse, type NextRequest } from "next/server";
import { authErrorMessage } from "@/lib/auth-errors";
import { getSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { forgotPasswordSchema } from "@/lib/validation/auth";

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getSiteUrl(request)}/auth/callback?next=/reinitialisation`,
  });

  if (error && error.message.toLowerCase().includes("rate limit")) {
    return NextResponse.json(
      { error: authErrorMessage(error.message) },
      { status: 429 }
    );
  }

  return NextResponse.json({
    message:
      "Si un compte existe avec cet email, un lien de réinitialisation vient d'être envoyé.",
  });
}
