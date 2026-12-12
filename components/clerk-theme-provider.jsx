"use client";

import { useSyncExternalStore } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";
import { useTheme } from "next-themes";
import { Toaster } from "sonner";

const emptySubscribe = () => () => {};

/**
 * Bridges next-themes state to ClerkProvider and Sonner Toaster,
 * keeping Clerk's dark theme untouched in dark mode and using default light styling in light mode.
 */
export function ClerkThemeProvider({ children }) {
  const { resolvedTheme } = useTheme();
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const activeTheme = isMounted && resolvedTheme === "light" ? "light" : "dark";

  return (
    <ClerkProvider
      appearance={{
        baseTheme: activeTheme === "dark" ? dark : undefined,
      }}
    >
      {children}
      <Toaster richColors theme={activeTheme} />
    </ClerkProvider>
  );
}
