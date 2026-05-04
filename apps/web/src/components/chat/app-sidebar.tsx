"use client";

import { SettingsDialog } from "@/components/settings-dialog";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useChatPending, useChatRegistry } from "@/lib/chat-registry";
import type { Chat } from "@/lib/db/chats";
import type { Workspace } from "@/lib/db/workspaces";
import { generateId } from "ai";
import {
  CheckIcon,
  ChevronsUpDownIcon,
  FolderPlusIcon,
  MessageSquarePlusIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

type Props = {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  chats: Chat[];
  activeChatId?: string;
};

export function AppSidebar({
  workspaces,
  activeWorkspace,
  chats,
  activeChatId,
}: Props) {
  const router = useRouter();

  const handleNewChat = () => {
    const newId = generateId();
    router.push(`/w/${activeWorkspace.id}/c/${newId}`);
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-1.5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <SparklesIcon className="size-4" />
          </div>
          <span className="font-semibold text-sm tracking-tight group-data-[collapsible=icon]:hidden">
            oi-agent
          </span>
        </div>

        <WorkspaceSwitcher
          workspaces={workspaces}
          activeWorkspace={activeWorkspace}
        />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="New chat"
                  onClick={handleNewChat}
                >
                  <MessageSquarePlusIcon />
                  <span>New chat</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Chats</SidebarGroupLabel>
          <SidebarGroupContent>
            {chats.length === 0 ? (
              <div className="px-2 py-1 text-muted-foreground text-xs group-data-[collapsible=icon]:hidden">
                No chats yet — start one above.
              </div>
            ) : (
              <SidebarMenu>
                {chats.map((chat) => (
                  <ChatRow
                    key={chat.id}
                    chat={chat}
                    workspaceId={activeWorkspace.id}
                    isActive={chat.id === activeChatId}
                  />
                ))}
              </SidebarMenu>
            )}
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="flex items-center justify-between gap-2 px-1 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:px-0">
          <span className="text-muted-foreground text-xs group-data-[collapsible=icon]:hidden">
            Theme
          </span>
          <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
            <ThemeToggle />
            <SettingsDialog />
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}

function ChatRow({
  chat,
  workspaceId,
  isActive,
}: {
  chat: Chat;
  workspaceId: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const registry = useChatRegistry();
  const pending = useChatPending(chat.id);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const title = chat.title ?? "Untitled chat";

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/chats/${encodeURIComponent(chat.id)}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 404) {
        return;
      }
      registry.drop(chat.id);
      setOpen(false);
      if (isActive) {
        router.push(`/w/${workspaceId}`);
      }
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={isActive}
        tooltip={title}
        render={
          <Link href={`/w/${workspaceId}/c/${chat.id}`}>
            <span className="truncate">{title}</span>
            {pending && (
              <motion.span
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                aria-label="In progress"
                className="relative ml-auto mr-1 inline-flex h-2 w-2 shrink-0 items-center justify-center group-data-[collapsible=icon]:hidden"
              >
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative size-1 rounded-full bg-emerald-500" />
              </motion.span>
            )}
          </Link>
        }
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <SidebarMenuAction
          showOnHover
          aria-label={`Delete ${title}`}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen(true);
          }}
        >
          <Trash2Icon />
        </SidebarMenuAction>

        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete chat?</DialogTitle>
            <DialogDescription>
              <span className="font-medium text-foreground">{title}</span> and
              all of its messages will be permanently removed. This can&rsquo;t
              be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarMenuItem>
  );
}

function WorkspaceSwitcher({
  workspaces,
  activeWorkspace,
}: {
  workspaces: Workspace[];
  activeWorkspace: Workspace;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-md border border-input bg-background px-2 py-1.5 text-left text-sm outline-none hover:bg-accent group-data-[collapsible=icon]:hidden"
          >
            <span className="flex size-5 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground text-[10px]">
              {activeWorkspace.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium">
                {activeWorkspace.name}
              </span>
              <span
                className="truncate text-muted-foreground text-[10px]"
                title={activeWorkspace.rootPath}
              >
                {activeWorkspace.rootPath}
              </span>
            </span>
            <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
          </button>
        }
      />
      <PopoverContent
        align="start"
        className="w-[--radix-popover-trigger-width] min-w-[240px] p-1"
      >
        <div className="space-y-0.5">
          {workspaces.map((ws) => (
            <Link
              key={ws.id}
              href={`/w/${ws.id}`}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate">{ws.name}</span>
                <span className="truncate text-muted-foreground text-[10px]">
                  {ws.rootPath}
                </span>
              </span>
              {ws.id === activeWorkspace.id && (
                <CheckIcon className="size-3.5 shrink-0 text-muted-foreground" />
              )}
            </Link>
          ))}
        </div>

        <div className="my-1 border-t" />

        <AddWorkspaceForm onAdded={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

function AddWorkspaceForm({ onAdded }: { onAdded: () => void }) {
  const router = useRouter();
  const [path, setPath] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!path.trim() || submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rootPath: path.trim() }),
      });
      const json = (await res.json().catch(() => null)) as {
        workspace?: { id: string };
        error?: string;
      } | null;

      if (!res.ok || !json?.workspace) {
        setError(json?.error ?? `Request failed (${res.status})`);
        return;
      }

      onAdded();
      router.push(`/w/${json.workspace.id}`);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2 px-1 py-1.5">
      <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <FolderPlusIcon className="size-3.5" />
        <span>Add workspace</span>
      </div>
      <Input
        value={path}
        onChange={(e) => setPath(e.target.value)}
        placeholder="/Users/you/code/project"
        className="h-7 font-mono text-xs"
        disabled={submitting}
      />
      {error && (
        <p className="text-destructive text-xs" role="alert">
          {error}
        </p>
      )}
      <Button
        type="submit"
        size="sm"
        className="h-7 w-full"
        disabled={!path.trim() || submitting}
      >
        {submitting ? "Adding…" : "Add"}
      </Button>
    </form>
  );
}
