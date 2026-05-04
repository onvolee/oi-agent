"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FolderOpenIcon, Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function OnboardingPage() {
  const router = useRouter();
  const [rootPath, setRootPath] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!rootPath.trim() || submitting) return;

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rootPath: rootPath.trim() }),
      });

      const json = (await res.json().catch(() => null)) as {
        workspace?: { id: string };
        error?: string;
      } | null;

      if (!res.ok) {
        setError(json?.error ?? `Request failed (${res.status})`);
        return;
      }

      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <FolderOpenIcon className="size-6" />
          </div>
          <h1 className="font-serif text-3xl tracking-tight">
            Open a workspace
          </h1>
          <p className="mt-2 text-muted-foreground text-sm">
            Paste the absolute path of the project you want oi-agent to work in.
            All tools (read, write, bash) will run inside this directory.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            autoFocus
            type="text"
            placeholder="/Users/you/code/your-project"
            value={rootPath}
            onChange={(e) => setRootPath(e.target.value)}
            className="font-mono text-sm"
            disabled={submitting}
          />

          {error && (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={!rootPath.trim() || submitting}
          >
            {submitting ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                Opening…
              </>
            ) : (
              "Open workspace"
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-muted-foreground text-xs">
          Tip: in your terminal, <code className="font-mono">pwd</code> prints
          the current directory’s absolute path.
        </p>
      </div>
    </main>
  );
}
