import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/format";

export function Avatar({
  name,
  email,
  url,
  className,
  rounded = "full",
}: {
  name?: string | null;
  email?: string | null;
  url?: string | null;
  className?: string;
  rounded?: "full" | "lg";
}) {
  return (
    <span
      aria-label={name ?? email ?? "Avatar"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-[#FFD700]/15 font-headline-lg font-bold text-primary-text bg-cover bg-center",
        rounded === "full" ? "rounded-full" : "rounded-2xl",
        className
      )}
      style={
        url
          ? { backgroundImage: `url("${url.replace(/"/g, "%22")}")` }
          : undefined
      }
    >
      {!url && getInitials(name, email)}
    </span>
  );
}
