import "server-only";

import {
  type ProviderConfig,
  type ProviderKind,
  listProviderConfigs,
  maskApiKey,
} from "@/lib/db/settings";

export type ProviderConfigView = {
  apiUrl: string;
  hasKey: boolean;
  apiKeyMask: string;
  models: string[];
};

export type SettingsView = Record<ProviderKind, ProviderConfigView>;

export type SettingsPatch = Partial<
  Record<
    ProviderKind,
    {
      apiUrl?: string;
      // Empty string ⇒ "do not change". Pass a non-empty string to overwrite.
      apiKey?: string;
      models?: string[];
    }
  >
>;

function toView(cfg: ProviderConfig): ProviderConfigView {
  return {
    apiUrl: cfg.apiUrl,
    hasKey: cfg.apiKey.length > 0,
    apiKeyMask: maskApiKey(cfg.apiKey),
    models: cfg.models,
  };
}

// Build a client-safe snapshot of provider settings (apiKey is never
// included; only a mask). Safe to call from any server context — RSC, route
// handler, or server action.
export function getSettingsView(): SettingsView {
  const configs = listProviderConfigs();
  return {
    chat: toView(configs.chat),
    image: toView(configs.image),
  };
}
