import Link from "next/link";
import { NeteroLogo } from "@/components/shared/NeteroLogo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-surface text-on-surface">
      <Link
        href="/"
        aria-label="Retour à l'accueil NETERO"
        className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 md:left-6 md:top-6"
      >
        <NeteroLogo className="h-9 w-auto md:h-10" />
      </Link>

      <main className="flex min-h-screen items-center justify-center px-gutter pb-space-xl pt-20 md:pt-24">
        {children}
      </main>
    </div>
  );
}
