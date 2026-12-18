"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Loader2,
  LogOut,
  Menu,
  Wallet,
  X,
} from "lucide-react";
import { AddressSigil } from "./address-sigil";
import { Wordmark } from "./brand-mark";
import { NetworkToggle } from "./network-toggle";
import { useNetwork } from "./network-provider";
import { useWallet } from "./wallet-provider";
import { copyText, shortAddress } from "@/lib/format";

const NAV_ITEMS = [
  { href: "/", label: "Arcade", match: (path: string) => path === "/" },
  { href: "/play/cards", label: "Cards", match: (path: string) => path.startsWith("/play") },
  {
    href: "/leaderboard",
    label: "Leaderboard",
    match: (path: string) => path.startsWith("/leaderboard") || path.startsWith("/profile"),
  },
  { href: "/#builders", label: "Builders", match: () => false },
];

function WalletPill({ mobile = false }: { mobile?: boolean }) {
  const { address, connecting, connect, disconnect, error } = useWallet();
  const { network } = useNetwork();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (!address) {
    return (
      <button
        type="button"
        className={`btn btn-primary btn-sm ${mobile ? "btn-block" : ""}`}
        onClick={() => void connect()}
        disabled={connecting}
        title={error || "Connect with the Adena browser extension"}
      >
        {connecting ? <Loader2 size={15} className="animate-spin" /> : <Wallet size={15} />}
        {connecting ? "Connecting" : "Connect wallet"}
      </button>
    );
  }

  if (mobile) {
    return (
      <div className="rounded-[14px] border border-ink-600 bg-ink-950/70 p-3">
        <div className="flex items-center gap-2.5">
          <AddressSigil address={address} size={30} />
          <div className="min-w-0">
            <p className="tiny-caps text-lime">Adena connected</p>
            <p className="num mt-0.5 truncate text-xs text-paper">{address}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href={`/profile/${address}`} className="btn btn-secondary btn-sm" onClick={() => setOpen(false)}>
            Arcade Pass
          </Link>
          <button type="button" className="btn btn-secondary btn-sm" onClick={disconnect}>
            <LogOut size={14} /> Disconnect
          </button>
        </div>
      </div>
    );
  }

  const handleCopy = async () => {
    const ok = await copyText(address);
    setCopied(ok);
    if (ok) window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <AddressSigil address={address} size={22} />
        <span className="num text-xs">{shortAddress(address, 6, 4)}</span>
        <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="panel-raised absolute right-0 top-[calc(100%+12px)] z-50 w-[300px] p-4"
        >
          <div className="flex items-center gap-3">
            <AddressSigil address={address} size={38} />
            <div className="min-w-0">
              <p className="tiny-caps text-lime">Adena connected</p>
              <p className="mt-1 font-mono text-[0.68rem] text-paper break-all">{address}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-[10px] border border-ink-700 bg-ink-950/60 px-3 py-2">
            <span className="tiny-caps text-muted">
              {network.label} / {network.chainId}
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-lime"
              onClick={() => void handleCopy()}
            >
              {copied ? <Check size={13} className="text-lime" /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy address"}
            </button>
          </div>
          <div className="mt-3 grid gap-1.5">
            <Link
              href={`/profile/${address}`}
              role="menuitem"
              className="flex items-center justify-between rounded-[10px] px-3 py-2 text-sm text-paper transition-colors hover:bg-ink-750"
              onClick={() => setOpen(false)}
            >
              View Arcade Pass
              <ExternalLink size={14} className="text-muted" />
            </Link>
            <button
              type="button"
              role="menuitem"
              className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-ink-750 hover:text-paper"
              onClick={() => {
                setOpen(false);
                disconnect();
              }}
            >
              <LogOut size={14} /> Disconnect
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { error, clearError } = useWallet();
  const { network } = useNetwork();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-ink-700/80 bg-ink-900/95">
      <div className="wrap flex h-[68px] items-center justify-between gap-4">
        <Link href="/" aria-label="Gizmo Arcade home" className="shrink-0 rounded-[10px]">
          <Wordmark />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  active ? "bg-lime/10 text-lime" : "text-muted hover:bg-ink-800 hover:text-paper"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden md:block">
            <NetworkToggle />
          </div>
          <div className="hidden sm:block">
            <WalletPill />
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm px-3 lg:hidden"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="absolute inset-x-0 top-full z-50 border-b border-ink-600 bg-ink-900 px-5 pb-5 pt-3 shadow-2xl lg:hidden">
          <nav aria-label="Mobile" className="grid gap-1">
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-[12px] px-3 py-3 text-base font-medium ${
                    active ? "bg-lime/10 text-lime" : "text-paper hover:bg-ink-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-3 border-t border-ink-700 pt-3 md:hidden">
            <div className="mb-2 flex items-center justify-between">
              <p className="label text-muted">Network</p>
              <span className="num text-[0.65rem] text-muted">{network.chainId}</span>
            </div>
            <NetworkToggle fullWidth />
            <p className="mt-2 text-[0.68rem] leading-relaxed text-muted">
              Match the network in Adena before sending transactions.
            </p>
          </div>
          <div className="mt-3 border-t border-ink-700 pt-3 sm:hidden">
            <WalletPill mobile />
          </div>
          <a
            href={network.links.hub}
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex items-center justify-between rounded-[12px] border border-ink-700 px-3 py-2.5 text-xs text-muted"
          >
            Hub realm on gnoweb <ExternalLink size={13} />
          </a>
        </div>
      )}

      {error && (
        <div className="border-t border-coral/30 bg-[#1b0d0c]">
          <div className="wrap flex items-center justify-between gap-4 py-2 text-sm text-[#ffb3a9]">
            <span>{error}</span>
            <button
              type="button"
              aria-label="Dismiss wallet error"
              className="rounded-full p-1 text-[#ffb3a9] transition-colors hover:bg-coral/15 hover:text-paper"
              onClick={clearError}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
