import { Button } from "@/components/ui/button";
import { FolderXIcon } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <FolderXIcon className="size-6" />
        </div>
        <h1 className="font-serif text-3xl tracking-tight">Not found</h1>
        <p className="mt-2 text-muted-foreground text-sm">
          The workspace or chat you&rsquo;re looking for doesn&rsquo;t exist or
          has been deleted.
        </p>
        <Button
          className="mt-6"
          render={<Link href="/">Back to home</Link>}
        />
      </div>
    </main>
  );
}
