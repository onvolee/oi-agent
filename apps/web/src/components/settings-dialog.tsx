"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  EMPTY_FORM_VALUES,
  type SettingsFormValues,
  type SettingsView,
  useSettings,
  viewToFormValues,
} from "@/lib/settings";
import {
  type AnyFieldApi,
  createFormHook,
  createFormHookContexts,
  formOptions,
} from "@tanstack/react-form";
import {
  CheckCircle2Icon,
  CheckIcon,
  DownloadIcon,
  Loader2Icon,
  SettingsIcon,
  XCircleIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

type SectionKey = "chat" | "image";

type TestResponse =
  | {
      ok: true;
      kind: "chat" | "image";
      modelId?: string;
      sample?: string;
      modelCount?: number;
    }
  | { ok: false; status?: number; error: string; hint?: string };

type TestState =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "success";
      kind: "chat" | "image";
      modelId?: string;
      sample?: string;
      modelCount?: number;
    }
  | { status: "error"; message: string; hint?: string };

type ListModelsResponse =
  | { ok: true; models: string[] }
  | { ok: false; status?: number; error: string };

type FetchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; models: string[] }
  | { status: "error"; message: string };

function splitLines(text: string): string[] {
  return text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

function toggleLine(text: string, line: string): string {
  const lines = splitLines(text);
  const idx = lines.indexOf(line);
  if (idx === -1) lines.push(line);
  else lines.splice(idx, 1);
  return lines.join("\n");
}

const URL_VALIDATOR = ({ value }: { value: string }) => {
  if (!value.trim()) return "API URL is required";
  try {
    const u = new URL(value.trim());
    if (u.protocol !== "http:" && u.protocol !== "https:") {
      return "URL must start with http:// or https://";
    }
    return undefined;
  } catch {
    return "Invalid URL";
  }
};

const MODELS_VALIDATOR = ({ value }: { value: string }) =>
  value
    .split("\n")
    .map((s) => s.trim())
    .some(Boolean)
    ? undefined
    : "Add at least one model id";

function makeKeyValidator(hasStoredKey: boolean) {
  return ({ value }: { value: string }) => {
    if (hasStoredKey) return undefined;
    return value.trim() ? undefined : "API key is required";
  };
}

const settingsFormOpts = formOptions({
  defaultValues: EMPTY_FORM_VALUES,
});

const { fieldContext, formContext } = createFormHookContexts();
const { useAppForm, withForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {},
  formComponents: {},
});

export function SettingsDialog() {
  const { view, save, hydrated } = useSettings();
  const [open, setOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useAppForm({
    ...settingsFormOpts,
    onSubmit: async ({ value }) => {
      try {
        await save(value);
        setSubmitError(null);
        setOpen(false);
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : "Save failed");
      }
    },
  });

  // Re-sync the form when the view loads or the dialog re-opens, so unsaved
  // edits are discarded on close and the textarea reflects the latest models.
  useEffect(() => {
    if (!view) return;
    if (open || hydrated) form.reset(viewToFormValues(view));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, hydrated, view]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="icon" variant="ghost" aria-label="Open settings">
            <SettingsIcon className="size-4" />
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>Settings</DialogTitle>
            <DialogDescription>
              Configure the providers used for chat and image generation.
              Stored on the server.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="chat" className="mt-4">
            <TabsList className="w-full">
              <TabsTrigger value="chat">Chat AI</TabsTrigger>
              <TabsTrigger value="image">Image AI</TabsTrigger>
            </TabsList>

            <TabsContent value="chat" className="pt-4">
              <ProviderSection
                form={form}
                section="chat"
                view={view}
                urlPlaceholder="https://api.openai.com/v1"
                modelsPlaceholder={"gpt-4o-mini\ngpt-4o"}
              />
            </TabsContent>

            <TabsContent value="image" className="pt-4">
              <ProviderSection
                form={form}
                section="image"
                view={view}
                urlPlaceholder="https://api.openai.com/v1"
                modelsPlaceholder={"dall-e-3\ngpt-image-1"}
              />
            </TabsContent>
          </Tabs>

          {submitError && (
            <p className="mt-3 text-destructive text-xs" role="alert">
              {submitError}
            </p>
          )}

          <DialogFooter className="mt-6">
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <form.Subscribe
              selector={(s) => [s.canSubmit, s.isSubmitting] as const}
            >
              {([canSubmit, isSubmitting]) => (
                <Button type="submit" disabled={!canSubmit || isSubmitting}>
                  {isSubmitting ? "Saving…" : "Save"}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const ProviderSection = withForm({
  ...settingsFormOpts,
  props: {
    section: "chat" as SectionKey,
    urlPlaceholder: "",
    modelsPlaceholder: "",
    view: null as SettingsView | null,
  },
  render: function ProviderSectionRender({
    form,
    section,
    urlPlaceholder,
    modelsPlaceholder,
    view,
  }) {
    const [test, setTest] = useState<TestState>({ status: "idle" });
    const [fetched, setFetched] = useState<FetchState>({ status: "idle" });
    const hasStoredKey = view?.[section]?.hasKey ?? false;
    const storedKeyMask = view?.[section]?.apiKeyMask ?? "";

    const handleFetchModels = async () => {
      const apiUrl = form.getFieldValue(`${section}.apiUrl`);
      const apiKey = form.getFieldValue(`${section}.apiKey`);
      const urlErr = URL_VALIDATOR({ value: apiUrl });
      if (urlErr) {
        setFetched({ status: "error", message: urlErr });
        return;
      }
      if (!apiKey.trim() && !hasStoredKey) {
        setFetched({ status: "error", message: "API key is required" });
        return;
      }

      setFetched({ status: "loading" });
      try {
        const res = await fetch("/api/settings/list-models", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: section,
            apiUrl: apiUrl.trim(),
            apiKey: apiKey.trim(),
          }),
        });
        const json = (await res
          .json()
          .catch(() => null)) as ListModelsResponse | null;
        if (!json) {
          setFetched({ status: "error", message: `HTTP ${res.status}` });
          return;
        }
        if (json.ok) {
          setFetched({ status: "success", models: json.models });
        } else {
          setFetched({
            status: "error",
            message: json.status ? `${json.status}: ${json.error}` : json.error,
          });
        }
      } catch (err) {
        setFetched({
          status: "error",
          message: err instanceof Error ? err.message : "Network error",
        });
      }
    };

    const handleTest = async () => {
      const apiUrl = form.getFieldValue(`${section}.apiUrl`);
      const apiKey = form.getFieldValue(`${section}.apiKey`);

      const urlErr = URL_VALIDATOR({ value: apiUrl });
      if (urlErr) {
        setTest({ status: "error", message: urlErr });
        return;
      }
      if (!apiKey.trim() && !hasStoredKey) {
        setTest({ status: "error", message: "API key is required" });
        return;
      }

      setTest({ status: "loading" });
      try {
        const modelsField = form.getFieldValue(`${section}.models`);
        const firstModel = splitLines(modelsField)[0];
        const res = await fetch("/api/settings/test-provider", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: section,
            apiUrl: apiUrl.trim(),
            apiKey: apiKey.trim(),
            modelId: firstModel,
          }),
        });
        const json = (await res
          .json()
          .catch(() => null)) as TestResponse | null;
        if (!json) {
          setTest({ status: "error", message: `HTTP ${res.status}` });
          return;
        }
        if (json.ok) {
          setTest({
            status: "success",
            kind: json.kind,
            modelId: json.modelId,
            sample: json.sample,
            modelCount: json.modelCount,
          });
        } else {
          setTest({
            status: "error",
            message: json.status ? `${json.status}: ${json.error}` : json.error,
            hint: json.hint,
          });
        }
      } catch (err) {
        setTest({
          status: "error",
          message: err instanceof Error ? err.message : "Network error",
        });
      }
    };

    return (
      <FieldGroup>
        <form.Field
          name={`${section}.apiUrl`}
          validators={{ onChange: URL_VALIDATOR, onBlur: URL_VALIDATOR }}
        >
          {(field) => (
            <Field data-invalid={fieldInvalid(field)}>
              <FieldLabel htmlFor={field.name}>API URL</FieldLabel>
              <Input
                id={field.name}
                name={field.name}
                type="url"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder={urlPlaceholder}
                aria-invalid={fieldInvalid(field) || undefined}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {fieldInvalid(field) ? (
                <FieldError>{firstError(field)}</FieldError>
              ) : (
                <FieldDescription>
                  Base URL for an OpenAI-compatible endpoint.
                </FieldDescription>
              )}
            </Field>
          )}
        </form.Field>

        <form.Field
          name={`${section}.apiKey`}
          validators={{
            onChange: makeKeyValidator(hasStoredKey),
            onBlur: makeKeyValidator(hasStoredKey),
          }}
        >
          {(field) => (
            <Field data-invalid={fieldInvalid(field)}>
              <FieldLabel htmlFor={field.name}>API Key</FieldLabel>
              <Input
                id={field.name}
                name={field.name}
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder={
                  hasStoredKey
                    ? `${storedKeyMask} — type to replace`
                    : "sk-…"
                }
                aria-invalid={fieldInvalid(field) || undefined}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {fieldInvalid(field) ? (
                <FieldError>{firstError(field)}</FieldError>
              ) : (
                <FieldDescription>
                  {hasStoredKey
                    ? "Leave blank to keep the stored key. Stored on the server only."
                    : "Stored on the server only."}
                </FieldDescription>
              )}
            </Field>
          )}
        </form.Field>

        <form.Field
          name={`${section}.models`}
          validators={{ onChange: MODELS_VALIDATOR, onBlur: MODELS_VALIDATOR }}
        >
          {(field) => {
            const selectedSet = new Set(splitLines(field.state.value));
            return (
              <Field data-invalid={fieldInvalid(field)}>
                <div className="flex items-center justify-between gap-2">
                  <FieldLabel htmlFor={field.name}>Models</FieldLabel>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleFetchModels}
                    disabled={fetched.status === "loading"}
                  >
                    {fetched.status === "loading" ? (
                      <>
                        <Loader2Icon className="animate-spin" />
                        Fetching…
                      </>
                    ) : (
                      <>
                        <DownloadIcon />
                        Fetch available
                      </>
                    )}
                  </Button>
                </div>
                <Textarea
                  id={field.name}
                  name={field.name}
                  rows={3}
                  spellCheck={false}
                  placeholder={modelsPlaceholder}
                  aria-invalid={fieldInvalid(field) || undefined}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {fetched.status === "success" && (
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {fetched.models.length === 0 ? (
                      <span className="text-muted-foreground text-xs">
                        Provider returned no models.
                      </span>
                    ) : (
                      fetched.models.map((m) => {
                        const selected = selectedSet.has(m);
                        return (
                          <Badge
                            key={m}
                            variant={selected ? "default" : "outline"}
                            className="cursor-pointer select-none"
                            onClick={() =>
                              field.handleChange(
                                toggleLine(field.state.value, m),
                              )
                            }
                          >
                            {selected && <CheckIcon className="size-3" />}
                            <span className="font-mono text-[11px]">{m}</span>
                          </Badge>
                        );
                      })
                    )}
                  </div>
                )}
                {fetched.status === "error" && (
                  <p
                    className="text-destructive text-xs"
                    role="alert"
                    title={fetched.message}
                  >
                    Fetch failed: {fetched.message}
                  </p>
                )}
                {fieldInvalid(field) ? (
                  <FieldError>{firstError(field)}</FieldError>
                ) : (
                  <FieldDescription>
                    One model id per line. Click a fetched chip to toggle it in
                    the list.
                  </FieldDescription>
                )}
              </Field>
            );
          }}
        </form.Field>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleTest}
              disabled={test.status === "loading"}
            >
              {test.status === "loading" ? (
                <>
                  <Loader2Icon className="animate-spin" />
                  Testing…
                </>
              ) : (
                "Test connection"
              )}
            </Button>
            <TestStatus state={test} />
          </div>
          {test.status === "error" && test.hint && (
            <p className="text-amber-600 text-xs dark:text-amber-400">
              💡 {test.hint}
            </p>
          )}
        </div>
      </FieldGroup>
    );
  },
});

function TestStatus({ state }: { state: TestState }) {
  if (state.status === "idle" || state.status === "loading") return null;
  if (state.status === "success") {
    const label =
      state.kind === "chat" && state.modelId
        ? `Reached ${state.modelId}${state.sample ? ` · "${state.sample}"` : ""}`
        : state.kind === "image"
          ? `Connected · ${state.modelCount ?? 0} model${state.modelCount === 1 ? "" : "s"}`
          : "Connected";
    return (
      <span
        className="flex min-w-0 items-center gap-1.5 truncate text-emerald-600 text-xs dark:text-emerald-400"
        title={label}
      >
        <CheckCircle2Icon className="size-3.5 shrink-0" />
        <span className="truncate">{label}</span>
      </span>
    );
  }
  return (
    <span
      className="flex min-w-0 items-center gap-1.5 truncate text-destructive text-xs"
      title={state.message}
    >
      <XCircleIcon className="size-3.5 shrink-0" />
      <span className="truncate">{state.message}</span>
    </span>
  );
}

function fieldInvalid(field: AnyFieldApi): boolean {
  return (
    (field.state.meta.isTouched || field.state.meta.isBlurred) &&
    !field.state.meta.isValid
  );
}

function firstError(field: AnyFieldApi): string | undefined {
  const err = field.state.meta.errors[0];
  if (!err) return undefined;
  return typeof err === "string" ? err : (err?.message ?? String(err));
}
