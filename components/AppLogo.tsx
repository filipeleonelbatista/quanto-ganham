"use client";

import { MapPinned } from "lucide-react";
import { cn } from "@/lib/utils";

interface AppLogoProps {
  ariaLabel: string;
  className?: string;
}

/**
 * Brand mark: Brazil-flag gradient + map pin (income geography theme).
 */
export function AppLogo({ ariaLabel, className }: AppLogoProps) {
  return (
    <span
      role="img"
      aria-label={ariaLabel}
      className={cn(
        "relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg",
        "bg-gradient-to-br from-[#009739] via-[#0a7a45] to-[#FFDF00]",
        "shadow-sm ring-1 ring-black/15 dark:ring-white/20",
        className,
      )}
    >
      <span
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-40"
        aria-hidden
      />
      <MapPinned
        className="relative z-[1] size-[1.125rem] text-white drop-shadow-md"
        strokeWidth={2.25}
        aria-hidden
      />
    </span>
  );
}
