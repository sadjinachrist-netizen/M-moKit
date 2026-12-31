import Link from "next/link";

import { cn } from "@/lib/utils";

/** Le M sur un mémoire relié. Même dessin que l'icône de l'onglet (app/icon.svg). */
export function Logo({ href = "/", surSoleil, className }: { href?: string; surSoleil?: boolean; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex w-fit items-center gap-2.5 rounded-md font-heading text-[22px] font-bold tracking-tight text-encre outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <svg aria-hidden="true" viewBox="0 0 34 38" className="h-9.5 w-8.5 shrink-0">
        <path d="M4 2h23a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5H4z" className={surSoleil ? "fill-white dark:fill-soleil" : "fill-soleil"} />
        <path d="M4 2h5v34H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#c93f22" />
        <path d="M14 27V12l6.5 8L27 12v15" fill="none" stroke="#1d1a16" strokeWidth="3.6" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <span>MémoKit</span>
    </Link>
  );
}
