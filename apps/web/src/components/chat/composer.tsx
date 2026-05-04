"use client";

import {
  Attachment,
  AttachmentPreview,
  AttachmentRemove,
  Attachments,
} from "@/components/ai-elements/attachments";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputBody,
  PromptInputFooter,
  PromptInputHeader,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  usePromptInputAttachments,
} from "@/components/ai-elements/prompt-input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Toggle } from "@/components/ui/toggle";
import {
  CheckIcon,
  ChevronDownIcon,
  CpuIcon,
  ImageIcon,
} from "lucide-react";

type ChatStatus = "submitted" | "streaming" | "ready" | "error";

const PromptInputAttachmentsDisplay = () => {
  const attachments = usePromptInputAttachments();

  if (attachments.files.length === 0) return null;

  return (
    <Attachments variant="inline">
      {attachments.files.map((attachment) => (
        <Attachment
          data={attachment}
          key={attachment.id}
          onRemove={() => attachments.remove(attachment.id)}
        >
          <AttachmentPreview />
          <AttachmentRemove />
        </Attachment>
      ))}
    </Attachments>
  );
};

export function Composer({
  status,
  onSubmit,
  onStop,
  autoFocus,
  className,
  models,
  modelId,
  onModelChange,
  imageMode = false,
  onImageModeChange,
  imageModeAvailable = false,
}: {
  status: ChatStatus;
  onSubmit: (message: PromptInputMessage) => void;
  onStop: () => void;
  autoFocus?: boolean;
  className?: string;
  models?: string[];
  modelId?: string;
  onModelChange?: (modelId: string) => void;
  imageMode?: boolean;
  onImageModeChange?: (next: boolean) => void;
  imageModeAvailable?: boolean;
}) {
  return (
    <PromptInput
      onSubmit={onSubmit}
      globalDrop
      multiple
      accept="image/*,application/pdf,text/*,.md,.json,.csv,.log"
      className={className}
    >
      <PromptInputHeader>
        <PromptInputAttachmentsDisplay />
      </PromptInputHeader>
      <PromptInputBody>
        <PromptInputTextarea
          autoFocus={autoFocus}
          placeholder={
            imageMode
              ? "Describe an image to generate…"
              : "Reply to oi-agent…"
          }
        />
      </PromptInputBody>
      <PromptInputFooter>
        <PromptInputTools>
          <PromptInputActionMenu>
            <PromptInputActionMenuTrigger />
            <PromptInputActionMenuContent className="min-w-52">
              <PromptInputActionAddAttachments className="py-2" />
            </PromptInputActionMenuContent>
          </PromptInputActionMenu>
          {imageModeAvailable && (
            <Toggle
              size="sm"
              pressed={imageMode}
              onPressedChange={(next) => onImageModeChange?.(next)}
              aria-label="Generate image"
              title={
                imageMode
                  ? "Image mode on — your next message will generate an image"
                  : "Switch to image generation mode"
              }
              className="gap-1 px-2 text-muted-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary/90 data-[state=on]:hover:text-primary-foreground"
            >
              <ImageIcon className="size-3.5" />
              <span className="text-[11px]">Image</span>
            </Toggle>
          )}
          {!imageMode && models && models.length > 0 && (
            <ModelPicker
              models={models}
              modelId={modelId}
              onChange={onModelChange}
            />
          )}
        </PromptInputTools>
        <PromptInputSubmit status={status} onStop={onStop} />
      </PromptInputFooter>
    </PromptInput>
  );
}

function ModelPicker({
  models,
  modelId,
  onChange,
}: {
  models: string[];
  modelId?: string;
  onChange?: (modelId: string) => void;
}) {
  const active = modelId && models.includes(modelId) ? modelId : models[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-muted-foreground"
          >
            <CpuIcon className="size-3.5" />
            <span className="max-w-[140px] truncate font-mono text-[11px]">
              {active}
            </span>
            <ChevronDownIcon className="size-3" />
          </Button>
        }
      />
      <DropdownMenuContent align="start" className="min-w-52">
        {models.map((m) => (
          <DropdownMenuItem
            key={m}
            onClick={() => onChange?.(m)}
            className="gap-2"
          >
            <span className="flex-1 truncate font-mono text-xs">{m}</span>
            {m === active && <CheckIcon className="size-3.5" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
