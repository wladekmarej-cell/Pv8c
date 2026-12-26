import { findByProps, findByStoreName } from "@vendetta/metro";
import { storage } from "@vendetta/plugin";

export type NitroTierKey = "none" | "diamond" | "ruby" | "opal";
export type BoostTierKey =
  | "none"
  | "level_1"
  | "level_2"
  | "level_3"
  | "level_4"
  | "level_5"
  | "level_6"
  | "level_7"
  | "level_8"
  | "level_9";
export type CustomBadgeKey =
  | "none"
  | "partner"
  | "hypesquad"
  | "early_supporter"
  | "legacy_all";

export const DEFAULT_NITRO_HASH = "2ba85e8026a8614b640c2837bcdfe21b";
export const OPAL_PNG =
  "https://cdn.discordapp.com/assets/content/0ea657f714e23f68c889d023035f9ea16ddf59acef5800ab95f041505aa7158d.png";
export const OPAL_SVG =
  "https://cdn.discordapp.com/assets/content/6aa7b974e34694c46a1cdfff1778d4f033a6eb4ea1a000bc22d11860d3ed3215.svg";
export const RUBY_SVG =
  "https://cdn.discordapp.com/assets/content/21a7703be2d8407380960daa610d47299f4aeab889a1d1a615886771f669fa8a.svg";
export const BOOST_MAX_HASH = "ec92202290b48d0879b7413d2dde3bab";

export const NITRO_BADGE_TIERS: Array<{
  key: NitroTierKey;
  label: string;
  premiumType: number;
  id?: string;
  description?: string;
  icon?: string;
  simpleIconUrl?: string;
  simpleIconRasterUrl?: string;
}> = [
  { key: "none", label: "None", premiumType: 0 },
  {
    key: "diamond",
    label: "Diamond (24 mo)",
    premiumType: 2,
    id: "premium_tenure_24_month_v2",
    description: "Nitro Diamond",
    icon: "55ade1e804b65683f80e2568103e2551",
    simpleIconUrl: OPAL_SVG,
    simpleIconRasterUrl: OPAL_PNG,
  },
  {
    key: "ruby",
    label: "Ruby (60 mo)",
    premiumType: 2,
    id: "premium_tenure_60_month_v2",
    description: "Nitro Ruby",
    icon: DEFAULT_NITRO_HASH,
    simpleIconUrl: RUBY_SVG,
    simpleIconRasterUrl: RUBY_SVG,
  },
  {
    key: "opal",
    label: "Opal (72 mo)",
    premiumType: 2,
    id: "premium_tenure_72_month_v2",
    description: "Nitro Opal",
    icon: DEFAULT_NITRO_HASH,
    simpleIconUrl: OPAL_SVG,
    simpleIconRasterUrl: OPAL_PNG,
  },
];

export const BOOST_BADGE_TIERS: Array<{
  key: BoostTierKey;
  label: string;
  id?: string;
  description?: string;
  icon?: string;
}> = [
  { key: "none", label: "None" },
  { key: "level_1", label: "Level 1 (1 mo)", id: "guild_booster_lvl1", description: "Server boosting (1 month)", icon: "51040c70d4f20a921ad6674ff86fc95c" },
  { key: "level_2", label: "Level 2 (2 mo)", id: "guild_booster_lvl2", description: "Server boosting (2 months)", icon: "0e4080d1d333bc7ad29ef6528b6f2fb7" },
  { key: "level_3", label: "Level 3 (3 mo)", id: "guild_booster_lvl3", description: "Server boosting (3 months)", icon: "72bed924410c304dbe3d00a6e593ff59" },
  { key: "level_4", label: "Level 4 (6 mo)", id: "guild_booster_lvl4", description: "Server boosting (6 months)", icon: "c44f5c7b287f809b3e1152b97e3f3314" },
  { key: "level_5", label: "Level 5 (9 mo)", id: "guild_booster_lvl5", description: "Server boosting (9 months)", icon: "996b3e870e8a22ce519b3a50e6bdd52f" },
  { key: "level_6", label: "Level 6 (12 mo)", id: "guild_booster_lvl6", description: "Server boosting (12 months)", icon: "991c9f39ee33d7537d9f408c3e53141e" },
  { key: "level_7", label: "Level 7 (15 mo)", id: "guild_booster_lvl7", description: "Server boosting (15 months)", icon: "cb3ae83c15e970e8f3d410bc62cb8b99" },
  { key: "level_8", label: "Level 8 (18 mo)", id: "guild_booster_lvl8", description: "Server boosting (18 months)", icon: "0d4001477333294439b9e80747e9929f" },
  { key: "level_9", label: "Level 9 (24 mo)", id: "guild_booster_lvl9", description: "Server boosting (Max)", icon: BOOST_MAX_HASH },
];

export const CUSTOM_BADGES: Array<{
  key: CustomBadgeKey;
  label: string;
  catalogIds: number[];
  profileBadges: Array<{ id: string; description: string; icon: string }>;
}> = [
  { key: "none", label: "None", catalogIds: [], profileBadges: [] },
  {
    key: "partner",
    label: "Discord Partner",
    catalogIds: [2],
    profileBadges: [{ id: "partner", description: "Discord Partner", icon: "3f9748e53446a137a052f3454e2de41e" }],
  },
  {
    key: "hypesquad",
    label: "HypeSquad Events",
    catalogIds: [4],
    profileBadges: [{ id: "hypesquad", description: "HypeSquad Events", icon: "bf01d1073931f921909045f3a39fd264" }],
  },
  {
    key: "early_supporter",
    label: "Early Supporter",
    catalogIds: [11],
    profileBadges: [{ id: "early_supporter", description: "Early Supporter", icon: "7060786766c9c840eb3019e725d2b358" }],
  },
  {
    key: "legacy_all",
    label: "Partner + HSE + Early Supporter",
    catalogIds: [2, 4, 11],
    profileBadges: [
      { id: "partner", description: "Discord Partner", icon: "3f9748e53446a137a052f3454e2de41e" },
      { id: "hypesquad", description: "HypeSquad Events", icon: "bf01d1073931f921909045f3a39fd264" },
      { id: "early_supporter", description: "Early Supporter", icon: "7060786766c9c840eb3019e725d2b358" },
    ],
  },
];

export function initDefaults() {
  storage.enabled ??= true;
  storage.customUsername ??= "";
  storage.nitroTier ??= "nitro";
  storage.nitroBadgeTier ??= "opal";
  storage.includeBoostMax ??= true;
  storage.boostBadgeTier ??= "level_9";
  storage.customBadge ??= "none";
}

export function emitStoreUpdates() {
  const userStore = findByProps("getCurrentUser", "getUser");
  const profileStore = findByStoreName?.("UserProfileStore") ?? findByProps("getUserProfile");
  const badgeStore = findByStoreName?.("BadgeDirectoryStore") ?? findByProps("getBadges", "getBadgeById");
  userStore?.emitChange?.();
  profileStore?.emitChange?.();
  badgeStore?.emitChange?.();
}
