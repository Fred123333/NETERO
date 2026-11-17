"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

export function UrlNotice() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const welcome = searchParams.get("welcome");
    const denied = searchParams.get("denied");

    if (!welcome && !denied) return;

    if (welcome) {
      toast.success("Connexion réussie", {
        description: "Bienvenue sur votre espace NETERO.",
      });
    }

    if (denied === "admin") {
      toast.error("Accès refusé", {
        description: "La console d'administration est réservée aux administrateurs.",
      });
    }

    const params = new URLSearchParams(searchParams.toString());
    params.delete("welcome");
    params.delete("denied");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [searchParams, router, pathname]);

  return null;
}
