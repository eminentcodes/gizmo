import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/bungee/400.css";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/600.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/600.css";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { NetworkProvider } from "@/components/network-provider";
import { WalletProvider } from "@/components/wallet-provider";

export const metadata: Metadata = {
  title: {
    default: "Gizmo | Insert coin. Play on-chain.",
    template: "%s | Gizmo Arcade",
  },
  description:
    "Gizmo is a modular on-chain arcade on Gno.land. Play fast, provably fair mini-games with one Arcade Pass, a shared leaderboard, and same-transaction payouts.",
  applicationName: "Gizmo Arcade",
  keywords: ["Gno.land", "on-chain arcade", "blackjack", "provably fair", "web3 games"],
};

export const viewport: Viewport = {
  themeColor: "#070b14",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <NetworkProvider>
          <WalletProvider>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </WalletProvider>
        </NetworkProvider>
      </body>
    </html>
  );
}
