"use client";

import { Button } from "@/components/ui/button";
import { AlertCircleIcon, RefreshCwIcon } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[workspace/error]", error);
  }, [error]);

  return (
    <div className="flex h-full min-h-0 flex-1 items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-4 flex size-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
          <AlertCircleIcon className="size-5" />
        </div>
        <h2 className="font-serif text-xl tracking-tight">
          Couldn&rsquo;t load this workspace
        </h2>
        <p className="mt-2 text-muted-foreground text-sm">
          Something failed while rendering this page. Retry, or pick a
          different workspace.
        </p>
        {process.env.NODE_ENV !== "production" && error.message && (
          <pre className="mt-3 max-h-32 overflow-auto rounded-lg border bg-muted/50 p-2.5 text-left font-mono text-[11px] text-muted-foreground">
            {error.message}
          </pre>
        )}
        <div className="mt-5 flex justify-center gap-2">
          <Button onClick={reset} size="sm">
            <RefreshCwIcon className="size-3.5" />
            Try again
          </Button>
          <Button
            size="sm"
            variant="outline"
            render={<Link href="/">Home</Link>}
          />
        </div>
      </div>
    </div>
  );
}
