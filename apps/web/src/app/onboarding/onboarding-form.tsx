"use client";

import { addWorkspaceAction } from "@/app/_actions/workspaces";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function OnboardingForm() {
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
      const result = await addWorkspaceAction(rootPath.trim());
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.replace("/");
    } finally {
      setSubmitting(false);
    }
  };

  return (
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
  );
}
