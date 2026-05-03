import type { CodingAgentUIMessage } from "@oi-agent/agent";
import {
  Tool,
  ToolHeader,
  ToolContent,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";

type AnyMessagePart = CodingAgentUIMessage["parts"][number];
type ToolPart = Extract<AnyMessagePart, { type: `tool-${string}` }>;

const labels: Record<string, string> = {
  "tool-read_file": "Read file",
  "tool-write_file": "Write file",
  "tool-edit_file": "Edit file",
  "tool-bash": "Run shell",
  "tool-list_dir": "List directory",
  "tool-grep": "Search (grep)",
};

export function ToolCall({ part }: { part: ToolPart }) {
  const title = labels[part.type] ?? part.type;
  const showOutput =
    part.state === "output-available" || part.state === "output-error";

  return (
    <Tool>
      <ToolHeader type={part.type} state={part.state} title={title} />
      <ToolContent>
        {part.input !== undefined ? <ToolInput input={part.input} /> : null}
        {showOutput ? (
          <ToolOutput
            output={part.state === "output-available" ? part.output : undefined}
            errorText={
              part.state === "output-error" ? part.errorText : undefined
            }
          />
        ) : null}
      </ToolContent>
    </Tool>
  );
}
