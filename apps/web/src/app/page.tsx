import { listWorkspaces } from "@/lib/db/workspaces";
import { redirect } from "next/navigation";

export default function RootPage() {
  const workspaces = listWorkspaces();

  if (workspaces.length === 0) {
    redirect("/onboarding");
  }

  // listWorkspaces returns rows ordered by last_opened_at DESC, so [0] is the
  // most recently used workspace.
  redirect(`/w/${workspaces[0]!.id}`);
}
