import { NextResponse, type NextRequest } from "next/server";
import { authErrorMessage } from "@/lib/auth-errors";
import { getSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import { registerSchema } from "@/lib/validation/auth";

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Données invalides." },
      { status: 400 }
    );
  }

  const { fullName, email, password } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${getSiteUrl(request)}/auth/callback`,
    },
  });

  if (error) {
    return NextResponse.json(
      { error: authErrorMessage(error.message) },
      { status: 400 }
    );
  }

  if (!data.session) {
    return NextResponse.json({ requiresEmailConfirmation: true, email });
  }

  return NextResponse.json({ redirectTo: "/dashboard" });
}
