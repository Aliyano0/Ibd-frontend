'use client';

import { useEffect, useState } from 'react';
import { getStoreSettings } from '@/app/actions/storeSettings';
import type { StoreSettings } from '@/types/api';

/**
 * The shop's feature switches and fees, fetched once per page load and shared by every component
 * (spec 045 Phase 5). Until the answer arrives — or if it never does — features are treated as OFF,
 * so a failing request can only hide an option, never show one the owner has switched off.
 */
const OFF: StoreSettings = { features: { giftWrap: false }, giftWrapFee: 200 };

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
  const [settings, setSettings] = useState<StoreSettings>(cached ?? OFF);
  const [loaded, setLoaded] = useState<boolean>(cached !== null);

  useEffect(() => {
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
  }, []);

  return { ...settings, loaded };
}
