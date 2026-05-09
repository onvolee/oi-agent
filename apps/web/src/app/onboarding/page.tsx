import { OnboardingForm } from "./onboarding-form";
import { FolderOpenIcon } from "lucide-react";

export default function OnboardingPage() {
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

        <OnboardingForm />

        <p className="mt-6 text-center text-muted-foreground text-xs">
          Tip: in your terminal, <code className="font-mono">pwd</code> prints
          the current directory&rsquo;s absolute path.
        </p>
      </div>
    </main>
  );
}
