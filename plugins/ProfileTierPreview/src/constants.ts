import { findByStoreName } from "@vendetta/metro";
import { FluxDispatcher } from "@vendetta/metro/common";
import { storage } from "@vendetta/plugin";

export const TIER_KEYS = ["none", "basic", "nitro"] as const;
export type NitroTierKey = (typeof TIER_KEYS)[number];

export const BADGE_THEME_HEX = {
  primary: "#5865F2",
  secondary: "#EB459E",
} as const;

export function initDefaults() {
  if (storage.enabled === undefined) storage.enabled = true;
  if (storage.includeBoostMax === undefined) storage.includeBoostMax = true;
  if (storage.nitroTier === undefined) storage.nitroTier = "nitro" satisfies NitroTierKey;
  if (storage.primaryHex === undefined) storage.primaryHex = BADGE_THEME_HEX.primary;
  if (storage.secondaryHex === undefined) storage.secondaryHex = BADGE_THEME_HEX.secondary;
  if (storage.sharedSince === undefined) storage.sharedSince = "2020-01-01T00:00:00.000Z";
}

export function emitStoreUpdates() {
  try {
    const UserProfileStore = findByStoreName("UserProfileStore");
    UserProfileStore?.doEmitChanges?.();
  } catch {}
  try {
    FluxDispatcher?.dispatch?.({ type: "CONNECTION_OPEN_SUPPLEMENTAL" });
  } catch {}
}

export function rerollSeed() {
  initDefaults();
  const year = 2017 + Math.floor(Math.random() * 8);
  const month = String(1 + Math.floor(Math.random() * 12)).padStart(2, "0");
  const day = String(1 + Math.floor(Math.random() * 28)).padStart(2, "0");
  storage.sharedSince = `${year}-${month}-${day}T00:00:00.000Z`;
  emitStoreUpdates();
}
