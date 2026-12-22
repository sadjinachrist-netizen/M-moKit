import Link from "next/link";

import { cn } from "@/lib/utils";

type LogoProps = {
  /** "clair" sur fond marine, "sombre" sur fond clair */
  variante?: "clair" | "sombre";
  className?: string;
};

export function Logo({ variante = "sombre", className }: LogoProps) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2.5 font-bold text-lg",
        variante === "clair" ? "text-white" : "text-marine",
        className,
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-ambre text-lg font-extrabold text-marine">
        M
      </span>
      MémoKit
    </Link>
  );
}
