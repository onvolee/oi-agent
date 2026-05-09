import { Loader2Icon } from "lucide-react";

export default function ChatLoading() {
  return (
    <div className="flex h-full min-h-0 flex-1 items-center justify-center">
      <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
    </div>
  );
}
