import { findByStoreName } from "@vendetta/metro";
import { storage } from "@vendetta/plugin";

export const BADGE_IDS = {
  NITRO: 1,
  SERVER_BOOSTING: 12,
  ACCOUNT_AGE: 18,
  DISCORD_STAFF: 22,
} as const;

export const BADGE_MODES = [
  { key: "keep", label: "Keep real" },
  { key: "show", label: "Show (apply overrides)" },
  { key: "hide", label: "Hide badges" },
] as const;

export const NITRO_TIERS = [
  { key: "keep", label: "Auto / Don't spoof", minMonths: -1, svgUrl: "" },
  { key: "starter", label: "Starter", minMonths: 0, svgUrl: "https://cdn.discordapp.com/assets/content/f61ddf640d11d9bdfaf9de265eb862edf28986b659e545f293b54adf229433af.svg" },
  { key: "bronze", label: "Bronze (1 mo)", minMonths: 1, svgUrl: "https://cdn.discordapp.com/assets/content/9226534d23ce85818ab0a768771c3083eaaa640c1ae5224b933945f0deefc310.svg" },
  { key: "silver", label: "Silver (3 mo)", minMonths: 3, svgUrl: "https://cdn.discordapp.com/assets/content/8b4b79fdb42105846a2f238bf24e64bc7ff7f1c8f5b1f23f33354eaf2be152b8.svg" },
  { key: "gold", label: "Gold (6 mo)", minMonths: 6, svgUrl: "https://cdn.discordapp.com/assets/content/8adb5e57de66f9e2bf9b764fb973a47fb3552466f0c32ed73b0f503c286abd98.svg" },
  { key: "platinum", label: "Platinum (12 mo)", minMonths: 12, svgUrl: "https://cdn.discordapp.com/assets/content/79b503085598b92dba50758bca96744efd6255155eadf85a53f3b96e80cf1884.svg" },
  { key: "diamond", label: "Diamond (24 mo)", minMonths: 24, svgUrl: "https://cdn.discordapp.com/assets/content/75f77bbb354870ee41d9dd0973994e4f143fe429e418695c05e1530902b61dd5.svg" },
  { key: "emerald", label: "Emerald (36 mo)", minMonths: 36, svgUrl: "https://cdn.discordapp.com/assets/content/1619408cf7b7dba0a006701e4bc6e407e6b39de092c5b77f6f9f78e94de78bf4.svg" },
  { key: "ruby", label: "Ruby (60 mo)", minMonths: 60, svgUrl: "https://cdn.discordapp.com/assets/content/21a7703be2d8407380960daa610d47299f4aeab889a1d1a615886771f669fa8a.svg" },
  { key: "opal", label: "Opal (72 mo)", minMonths: 72, svgUrl: "https://cdn.discordapp.com/assets/content/6aa7b974e34694c46a1cdfff1778d4f033a6eb4ea1a000bc22d11860d3ed3215.svg" },
] as const;

export const BOOST_TIERS = [
  { key: "keep", label: "Auto / Don't spoof", minMonths: 0, svgUrl: "" },
  { key: "level_1", label: "Level 1 (1 mo)", minMonths: 1, svgUrl: "https://cdn.discordapp.com/assets/content/de982c9d8a5d862b47fd34de3020987698cb775d19603bc137a2372eda321c4c.svg" },
  { key: "level_2", label: "Level 2 (2 mo)", minMonths: 2, svgUrl: "https://cdn.discordapp.com/assets/content/f5724adb38a17acf45a80d51b7f9f19a3b00b269029fd1830809d458fa86701e.svg" },
  { key: "level_3", label: "Level 3 (3 mo)", minMonths: 3, svgUrl: "https://cdn.discordapp.com/assets/content/d6b9cad8a896ff89b834285bc27ac197e5bfb1bb1b45d4f607c08fb8af0abd1d.svg" },
  { key: "level_4", label: "Level 4 (6 mo)", minMonths: 6, svgUrl: "https://cdn.discordapp.com/assets/content/78dd9e018bbe400d4586d72a546b4959151d4ad3b38a6d31b13f5fad62a2f934.svg" },
  { key: "level_5", label: "Level 5 (9 mo)", minMonths: 9, svgUrl: "https://cdn.discordapp.com/assets/content/75ea67339d5ead82c1c7b518aedf7572688dc2dc432f8a5c4de80c59fec98a90.svg" },
  { key: "level_6", label: "Level 6 (12 mo)", minMonths: 12, svgUrl: "https://cdn.discordapp.com/assets/content/42cf2eea604168d5cd79060992a7493768406577e2f49aee28359e75f08f92a2.svg" },
  { key: "level_7", label: "Level 7 (15 mo)", minMonths: 15, svgUrl: "https://cdn.discordapp.com/assets/content/b5ce61b9457ef246b1c58fee0864c7810234c32b299b545514905a9a97e5218b.svg" },
  { key: "level_8", label: "Level 8 (18 mo)", minMonths: 18, svgUrl: "https://cdn.discordapp.com/assets/content/9776068ee4e81791aaa7671a6e00f6db34675ddf17ae5548b1ce657e704f9f4b.svg" },
  { key: "level_9", label: "Level 9 (24+ mo)", minMonths: 24, svgUrl: "https://cdn.discordapp.com/assets/content/90ced1c5e3ffa4fbe6cf0dc93bdab44650b55b02a0e61d70badd3f3524e7436c.svg" },
] as const;

export const HYPESQUAD_HOUSES = [
  { key: "none", label: "None", profileId: "" },
  { key: "bravery", label: "HypeSquad Bravery", profileId: "hypesquad_house_1" },
  { key: "brilliance", label: "HypeSquad Brilliance", profileId: "hypesquad_house_2" },
  { key: "balance", label: "HypeSquad Balance", profileId: "hypesquad_house_3" },
] as const;

export const EXTRA_BADGES = [
  { key: "staff", label: "Discord Staff", profileId: "staff", icon: "5e74e9b61934fc1f67c65515d1f7e60d" },
  { key: "partner", label: "Partnered Server Owner", profileId: "partner", icon: "3f9748e53446a137a052f3454e2de41e" },
  { key: "hypesquad", label: "HypeSquad Events", profileId: "hypesquad", icon: "bf01d1073931f921909045f3a39fd264" },
  { key: "bug_hunter_level_1", label: "Bug Hunter Lv.1", profileId: "bug_hunter_level_1", icon: "2717692c7dca7289b35297368a940dd0" },
  { key: "bug_hunter_level_2", label: "Bug Hunter Lv.2", profileId: "bug_hunter_level_2", icon: "848f79194d4be5ff5f81505cbd0ce1e6" },
  { key: "early_supporter", label: "Early Supporter", profileId: "early_supporter", icon: "7060786766c9c840eb3019e725d2b358" },
  { key: "verified_developer", label: "Verified Bot Dev", profileId: "verified_developer", icon: "6df5892e0f35b051f8b61eace34f4967" },
  { key: "certified_moderator", label: "Mod Programs Alumni", profileId: "certified_moderator", icon: "fee1624003e2fee35cb398e125dc479b" },
  { key: "active_developer", label: "Active Developer", profileId: "active_developer", icon: "6bdc42827a38498929a4920da12695d9" },
] as const;

export function initDefaults() {
  if (storage.enabled === undefined) storage.enabled = true;
  if (storage.badgeMode === undefined) storage.badgeMode = "keep";
  if (storage.hiddenBadgeIds === undefined) storage.hiddenBadgeIds = "";
  if (storage.copyFromHandle === undefined) storage.copyFromHandle = "";
  if (storage.customUsername === undefined) storage.customUsername = "";
  if (storage.customDisplayName === undefined) storage.customDisplayName = "";
  if (storage.customBio === undefined) storage.customBio = "";
  if (storage.customCreatedAt === undefined) storage.customCreatedAt = "";
  if (storage.nitroTier === undefined) storage.nitroTier = "keep";
  if (storage.nitroBadgeTier === undefined) storage.nitroBadgeTier = "keep";
  if (storage.boostBadgeTier === undefined) storage.boostBadgeTier = "keep";
  if (storage.hypesquadHouse === undefined) storage.hypesquadHouse = "none";
  if (storage.extraBadges === undefined) storage.extraBadges = "";
  if (storage.sharedSince === undefined) storage.sharedSince = "2020-01-01T00:00:00.000Z";
}

export function emitStoreUpdates() {
  try {
    findByStoreName("UserProfileStore")?.doEmitChanges?.();
  } catch {}
  try {
    findByStoreName("BadgeDirectoryStore")?.doEmitChanges?.();
  } catch {}
}
