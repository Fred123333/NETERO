import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-surface text-on-surface">
      <Link
        href="/"
        aria-label="Retour à l'accueil NETERO"
        className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 md:left-6 md:top-6"
      >
        <Image
          src="/images/logo-netero.png"
          alt="NETERO"
          width={32}
          height={32}
          className="h-7 w-auto object-contain md:h-8"
          priority
        />
        <span className="font-headline-sm text-headline-sm font-bold uppercase tracking-tight text-on-surface">
          NETERO
        </span>
      </Link>

      <main className="flex min-h-screen items-center justify-center px-gutter pb-space-xl pt-20 md:pt-24">
        {children}
      </main>
    </div>
  );
}
