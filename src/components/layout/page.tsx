import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MobileHeader } from "./mobile-nav";

/** Standard content page: mobile header + centered container. */
export function Page({
  children,
  title,
  width = "lg",
  className,
}: {
  children: ReactNode;
  title?: string;
  width?: "md" | "lg" | "xl";
  className?: string;
}) {
  return (
    <>
      <MobileHeader title={title} />
      <main
        className={cn(
          "mx-auto w-full px-4 py-5 md:px-8 md:py-8",
          width === "md" ? "max-w-3xl" : width === "lg" ? "max-w-5xl" : "max-w-7xl",
          className,
        )}
      >
        {children}
      </main>
    </>
  );
}
