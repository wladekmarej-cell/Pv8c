import { findByStoreName } from "@vendetta/metro";
import { FluxDispatcher } from "@vendetta/metro/common";
import { storage } from "@vendetta/plugin";

export const TIER_KEYS = ["none", "basic", "nitro"] as const;
export type NitroTierKey = (typeof TIER_KEYS)[number];

export const NITRO_BADGE_TIERS = [
  { key: "none", label: "None" },
  { key: "starter", label: "Starter" },
  { key: "bronze", label: "Bronze (1 mo)" },
  { key: "silver", label: "Silver (3 mo)" },
  { key: "gold", label: "Gold (6 mo)" },
  { key: "platinum", label: "Platinum (12 mo)" },
  { key: "diamond", label: "Diamond (24 mo)" },
  { key: "emerald", label: "Emerald (36 mo)" },
  { key: "ruby", label: "Ruby (60 mo)" },
  { key: "opal", label: "Opal (72 mo)" },
] as const;

export const BOOST_BADGE_TIERS = [
  { key: "none", label: "None" },
  { key: "level_1", label: "Level 1 (1 mo)" },
  { key: "level_2", label: "Level 2 (2 mo)" },
  { key: "level_3", label: "Level 3 (3 mo)" },
  { key: "level_4", label: "Level 4 (6 mo)" },
  { key: "level_5", label: "Level 5 (9 mo)" },
  { key: "level_6", label: "Level 6 (12 mo)" },
  { key: "level_7", label: "Level 7 (15 mo)" },
  { key: "level_8", label: "Level 8 (18 mo)" },
  { key: "level_9", label: "Level 9 (24 mo)" },
] as const;

export const CUSTOM_BADGES = [
  { key: "none", label: "None" },
  { key: "early_supporter", label: "Early Supporter", description: "Early Supporter", icon: "7060786766c9c840eb3019e725d2b358" },
  { key: "bug_hunter_level_1", label: "Bug Hunter (Level 1)", description: "Discord Bug Hunter", icon: "2717692c7dca7289b35297368a940dd0" },
  { key: "bug_hunter_level_2", label: "Bug Hunter (Level 2)", description: "Discord Bug Hunter", icon: "848f79194d4be5ff5f81505cbd0ce1e6" },
  { key: "hypesquad", label: "HypeSquad Events", description: "HypeSquad Events", icon: "bf01d1073931f921909045f3a39fd264" },
  { key: "verified_developer", label: "Early Verified Bot Developer", description: "Early Verified Bot Developer", icon: "6df5892e0f35b051f8b61eace34f4967" },
  { key: "staff", label: "Discord Staff", description: "Discord Staff", icon: "5e74e9b61934fc1f67c65515d1f7e60d" },
  { key: "partner", label: "Partnered Server Owner", description: "Partnered Server Owner", icon: "3f9748e53446a137a052f3454e2de41e" },
] as const;

export const BADGE_THEME_HEX = {
  primary: "#5865F2",
  secondary: "#EB459E",
} as const;

export function initDefaults() {
  if (storage.enabled === undefined) storage.enabled = true;
  if (storage.includeBoostMax === undefined) storage.includeBoostMax = true;
  if (storage.nitroTier === undefined) storage.nitroTier = "nitro" satisfies NitroTierKey;
  if (storage.nitroBadgeTier === undefined) storage.nitroBadgeTier = "opal";
  if (storage.boostBadgeTier === undefined) storage.boostBadgeTier = "level_9";
  if (storage.customBadge === undefined) storage.customBadge = "none";
  if (storage.customUsername === undefined) storage.customUsername = "";
  if (storage.primaryHex === undefined) storage.primaryHex = BADGE_THEME_HEX.primary;
  if (storage.secondaryHex === undefined) storage.secondaryHex = BADGE_THEME_HEX.secondary;
  if (storage.sharedSince === undefined) storage.sharedSince = "2020-01-01T00:00:00.000Z";
}

export function emitStoreUpdates() {
  try {
    findByStoreName("UserProfileStore")?.doEmitChanges?.();
  } catch {}
  try {
    findByStoreName("UserStore")?.doEmitChanges?.();
  } catch {}
  try {
    findByStoreName("BadgeDirectoryStore")?.doEmitChanges?.();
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
