import Image from "next/image";
import { cn } from "@/lib/utils";

interface NeteroLogoProps {
  className?: string;
}

export function NeteroLogo({ className }: NeteroLogoProps) {
  return (
    <>
      <Image
        src="/logo/logo-dark.png"
        alt="NETERO"
        width={727}
        height={179}
        className={cn("netero-logo-dark shrink-0 object-contain", className)}
      />
      <Image
        src="/logo/logo-light.png"
        alt="NETERO"
        width={729}
        height={179}
        className={cn("netero-logo-light shrink-0 object-contain", className)}
      />
    </>
  );
}
