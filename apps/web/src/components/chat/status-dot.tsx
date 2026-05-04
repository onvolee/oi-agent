"use client";

type ChatStatus = "submitted" | "streaming" | "ready" | "error";

export function StatusDot({ status }: { status: ChatStatus }) {
  const isWorking = status === "streaming" || status === "submitted";
  const isError = status === "error";

  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs">
      <span
        className={
          isWorking
            ? "size-1.5 animate-pulse rounded-full bg-emerald-500"
            : isError
              ? "size-1.5 rounded-full bg-red-500"
              : "size-1.5 rounded-full bg-muted-foreground/50"
        }
      />
      {isWorking ? "Working" : isError ? "Error" : "Idle"}
    </span>
  );
}
