"use client";

import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { getStoreSettings } from "@/app/actions/storeSettings";
import type { StoreSettings } from "@/types/api";

/**
 * The shop's feature switches and fees, shared by every component (spec 045 Phase 5).
 *
 * Spec 047: the root layout now loads them on the server (cached, cleared when Admin → Features
 * saves) and hands them down through {@link StoreSettingsProvider}. That removes a server-action
 * call — one Vercel function invocation — from every product and cart page load. The browser fetch
 * below is kept only as a fallback for a tree rendered without the provider.
 *
 * Until an answer arrives — or if it never does — features are treated as OFF, so a failing request
 * can only hide an option, never show one the owner has switched off.
 */
const OFF: StoreSettings = { features: { giftWrap: false }, giftWrapFee: 200 };

const StoreSettingsContext = createContext<StoreSettings | null>(null);

/** Supplies server-loaded settings to every `useStoreSettings()` below it. `null` = could not load (OFF). */
export function StoreSettingsProvider({
  settings,
  children,
}: {
  settings: StoreSettings | null;
  children: ReactNode;
}) {
  return createElement(StoreSettingsContext.Provider, { value: settings ?? OFF }, children);
}

let cached: StoreSettings | null = null;
let inflight: Promise<StoreSettings> | null = null;

function load(): Promise<StoreSettings> {
  if (cached) return Promise.resolve(cached);
  inflight ??= getStoreSettings()
    .then((res) => {
      cached = res.success && res.data ? res.data : OFF;
      return cached;
    })
    .catch(() => OFF)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function useStoreSettings(): StoreSettings & { loaded: boolean } {
  const fromServer = useContext(StoreSettingsContext);
  const [settings, setSettings] = useState<StoreSettings>(cached ?? OFF);
  const [loaded, setLoaded] = useState<boolean>(cached !== null);

  useEffect(() => {
    if (fromServer) return; // the layout already supplied them — no request
    let alive = true;
    void load().then((s) => {
      if (alive) {
        setSettings(s);
        setLoaded(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [fromServer]);

  if (fromServer) return { ...fromServer, loaded: true };
  return { ...settings, loaded };
}
