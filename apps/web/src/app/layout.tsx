import { ChatRegistryProvider } from "@/lib/chat-registry";
import { SettingsProvider } from "@/lib/settings";
import { getSettingsView } from "@/lib/settings-server";
import { ThemeProvider } from "@/components/theme-provider";
import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "oi-agent — Claude Code in your browser",
  description:
    "A coding agent built with the AI SDK and AI Elements, served by Next.js on Bun.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Read settings on the server so the first paint already has provider
  // info — no client-side fetch flash before ModelPicker renders.
  const initialSettings = getSettingsView();

  return (
    <html
      lang="en"
      className={jetbrainsMono.variable}
      suppressHydrationWarning
    >
      <body
        className="bg-background text-foreground antialiased"
        suppressHydrationWarning
      >
        <TooltipProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <SettingsProvider initialView={initialSettings}>
              <ChatRegistryProvider>{children}</ChatRegistryProvider>
            </SettingsProvider>
          </ThemeProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
