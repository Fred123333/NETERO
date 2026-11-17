"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface LogoutButtonProps {
  className?: string;
  children: React.ReactNode;
  onDone?: () => void;
}

export function LogoutButton({ className, children, onDone }: LogoutButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    setPending(true);

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      onDone?.();
      router.replace("/");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={pending}
      className={cn("cursor-pointer disabled:opacity-60", className)}
    >
      {children}
    </button>
  );
}
