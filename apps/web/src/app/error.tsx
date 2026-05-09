"use client";

import { Button } from "@/components/ui/button";
import { AlertCircleIcon, RefreshCwIcon } from "lucide-react";
import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app/error]", error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircleIcon className="size-6" />
        </div>
        <h1 className="font-serif text-3xl tracking-tight">
          Something went wrong
        </h1>
        <p className="mt-2 text-muted-foreground text-sm">
          oi-agent ran into an unexpected error. You can retry, or head back to
          the home page.
        </p>
        {process.env.NODE_ENV !== "production" && error.message && (
          <pre className="mt-4 max-h-40 overflow-auto rounded-lg border bg-muted/50 p-3 text-left font-mono text-[11px] text-muted-foreground">
            {error.message}
            {error.digest ? `\n\ndigest: ${error.digest}` : ""}
          </pre>
        )}
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={reset}>
            <RefreshCwIcon className="size-4" />
            Try again
          </Button>
        </div>
      </div>
    </main>
  );
}
