import { findByProps, findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { storage } from "@vendetta/plugin";
import {
  BADGE_IDS,
  BOOST_TIERS,
  EXTRA_BADGES,
  HYPESQUAD_HOUSES,
  NITRO_TIERS,
  emitStoreUpdates,
  initDefaults,
} from "./constants";
import Settings from "./settings";

const OPAL_PNG = "https://cdn.discordapp.com/assets/content/0ea657f714e23f68c889d023035f9ea16ddf59acef5800ab95f041505aa7158d.png";
const BOOST9_PNG = "https://cdn.discordapp.com/badge-icons/ec92202290b48d0879b7413d2dde3bab.png";

let unpatches: (() => void)[] = [];
let patchingUser = false;

function resolveCopiedUser() {
  const query = String(storage.copyFromHandle ?? "").trim().replace(/^@+/, "").toLowerCase();
  if (!query) return null;
  const UserStore = findByStoreName("UserStore");
  if (/^\d{15,22}$/.test(query)) return UserStore?.getUser?.(query) ?? null;
  const users = UserStore?.getUsers?.();
  if (!users || typeof users !== "object") return null;
  return Object.values(users).find((u: any) => String(u?.username ?? "").toLowerCase() === query) ?? null;
}

function getEffectiveConfig() {
  initDefaults();
  const copied = resolveCopiedUser();
  const copiedProfile = copied ? findByStoreName("UserProfileStore")?.getUserProfile?.(copied.id) : null;

  const username = String(storage.customUsername ?? "").trim().replace(/^@+/, "") || copied?.username || "";
  const globalName = String(storage.customDisplayName ?? "").trim() || copied?.globalName || "";
  const bio = String(storage.customBio ?? "").trim() || copiedProfile?.bio || "";
  const createdAtRaw = String(storage.customCreatedAt ?? "").trim();

  return {
    enabled: storage.enabled !== false,
    badgeMode: String(storage.badgeMode ?? "keep"),
    username,
    globalName,
    bio,
    createdAtRaw,
    nitroTierKey: String(storage.nitroBadgeTier ?? "keep"),
    boostTierKey: String(storage.boostBadgeTier ?? "keep"),
    hypesquadHouse: String(storage.hypesquadHouse ?? "none"),
    extraBadges: String(storage.extraBadges ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

function cloneWithProto(obj: any, overrides: Record<string, any>) {
  if (!obj || typeof obj !== "object") return obj;
  try {
    const proto = Object.getPrototypeOf(obj);
    const clone = proto ? Object.create(proto) : {};
    return Object.assign(clone, obj, overrides);
  } catch {
    return obj;
  }
}

function patchUserObj(user: any) {
  const cfg = getEffectiveConfig();
  if (!cfg.enabled || !user || patchingUser) return user;

  const UserStore = findByStoreName("UserStore");
  let currentId: string | undefined;
  try {
    patchingUser = true;
    currentId = UserStore?.getCurrentUser?.()?.id;
  } finally {
    patchingUser = false;
  }
  if (!currentId || user.id !== currentId) return user;

  const overrides: Record<string, any> = {};
  if (cfg.username) overrides.username = cfg.username;
  if (cfg.globalName) {
    overrides.globalName = cfg.globalName;
    overrides.global_name = cfg.globalName;
  }
  if (cfg.nitroTierKey !== "keep") overrides.premiumType = 2;

  return Object.keys(overrides).length ? cloneWithProto(user, overrides) : user;
}

function buildBadges(origBadges: any[], cfg: ReturnType<typeof getEffectiveConfig>) {
  if (cfg.badgeMode === "hide") return [];
  if (cfg.badgeMode === "keep") return origBadges;

  const base = Array.isArray(origBadges)
    ? origBadges.filter((b) => {
        const id = String(b?.id ?? "");
        return id !== "premium" && !id.startsWith("premium_") && !id.startsWith("guild_booster_");
      })
    : [];

  const dateLabel = cfg.createdAtRaw || String(storage.sharedSince ?? "2020-01-01").slice(0, 10);

  if (cfg.nitroTierKey !== "keep") {
    const tier = NITRO_TIERS.find((t) => t.key === cfg.nitroTierKey);
    base.push({
      id: cfg.nitroTierKey === "opal" ? "premium_tenure_72_month_v2" : "premium",
      description: `Subscriber since ${dateLabel}`,
      icon: "7294f50817c5fe9fd98631d230ac2e5d",
      simple_icon_url: tier?.svgUrl,
      link: "https://discord.com/settings/premium",
    });
  }

  if (cfg.boostTierKey !== "keep") {
    const tier = BOOST_TIERS.find((t) => t.key === cfg.boostTierKey);
    base.push({
      id: cfg.boostTierKey === "level_9" ? "guild_booster_lvl9" : `guild_booster_${cfg.boostTierKey}`,
      description: `Server boosting since ${dateLabel}`,
      icon: "ec92202290b48d0879b7413d2dde3bab",
      simple_icon_url: tier?.svgUrl,
      link: "https://discord.com/settings/guild-boosting",
    });
  }

  const house = HYPESQUAD_HOUSES.find((h) => h.key === cfg.hypesquadHouse);
  if (house?.profileId && !base.some((b) => b?.id === house.profileId)) {
    base.push({ id: house.profileId, description: house.label, icon: "8a57d9b2e5f5c6b0d5b5d5e0f0a0b0c0" });
  }

  for (const key of cfg.extraBadges) {
    const spec = EXTRA_BADGES.find((e) => e.key === key);
    if (spec && !base.some((b) => b?.id === spec.profileId)) {
      base.push({ id: spec.profileId, description: spec.label, icon: spec.icon });
    }
  }

  return base;
}

function patchProfileObj(profile: any, targetId?: string) {
  const cfg = getEffectiveConfig();
  if (!cfg.enabled || !profile) return profile;

  const UserStore = findByStoreName("UserStore");
  let currentId: string | undefined;
  try {
    patchingUser = true;
    currentId = UserStore?.getCurrentUser?.()?.id;
  } finally {
    patchingUser = false;
  }
  if (!currentId || (targetId && targetId !== currentId)) return profile;

  const patch: Record<string, any> = {
    badges: buildBadges(profile.badges, cfg),
  };
  if (cfg.bio) patch.bio = cfg.bio;
  if (cfg.nitroTierKey !== "keep") {
    patch.premiumType = 2;
    patch.premiumSince = cfg.createdAtRaw ? `${cfg.createdAtRaw}T00:00:00.000Z` : storage.sharedSince;
  }
  if (cfg.boostTierKey !== "keep") {
    patch.premiumGuildSince = cfg.createdAtRaw ? `${cfg.createdAtRaw}T00:00:00.000Z` : storage.sharedSince;
  }

  try {
    return Object.assign(profile, patch);
  } catch {
    return cloneWithProto(profile, patch);
  }
}

function patchDirectoryBadge(badge: any) {
  const cfg = getEffectiveConfig();
  if (!cfg.enabled || !badge) return badge;
  if (cfg.badgeMode === "hide") return { ...badge, owned: false, hidden: true };
  if (cfg.badgeMode === "keep") return badge;

  if (badge.badge_id === BADGE_IDS.NITRO && cfg.nitroTierKey !== "keep") {
    const tier = NITRO_TIERS.find((t) => t.key === cfg.nitroTierKey);
    return {
      ...badge,
      owned: true,
      hidden: false,
      current_tier: cfg.nitroTierKey,
      simple_icon_url: tier?.svgUrl ?? badge.simple_icon_url,
      simple_icon_raster_url: cfg.nitroTierKey === "opal" ? OPAL_PNG : badge.simple_icon_raster_url,
    };
  }

  if (badge.badge_id === BADGE_IDS.SERVER_BOOSTING && cfg.boostTierKey !== "keep") {
    const tier = BOOST_TIERS.find((t) => t.key === cfg.boostTierKey);
    return {
      ...badge,
      owned: true,
      hidden: false,
      current_tier: cfg.boostTierKey,
      simple_icon_url: tier?.svgUrl ?? badge.simple_icon_url,
      simple_icon_raster_url: cfg.boostTierKey === "level_9" ? BOOST9_PNG : badge.simple_icon_raster_url,
    };
  }

  return badge;
}

export default {
  onLoad: () => {
    initDefaults();
    const UserStore = findByStoreName("UserStore");
    const UserProfileStore = findByStoreName("UserProfileStore");
    const BadgeDirectoryStore = findByStoreName("BadgeDirectoryStore");
    const SnowflakeUtils = findByProps("extractTimestamp");

    if (UserStore?.getCurrentUser) {
      unpatches.push(after("getCurrentUser", UserStore, (_args, res) => patchUserObj(res)));
    }
    if (UserStore?.getUser) {
      unpatches.push(after("getUser", UserStore, (_args, res) => patchUserObj(res)));
    }
    if (UserProfileStore?.getUserProfile) {
      unpatches.push(
        after("getUserProfile", UserProfileStore, (args, res) =>
          patchProfileObj(res, typeof args?.[0] === "string" ? args[0] : undefined)
        )
      );
    }
    if (BadgeDirectoryStore?.getBadgeById) {
      unpatches.push(after("getBadgeById", BadgeDirectoryStore, (_args, res) => patchDirectoryBadge(res)));
    }
    if (BadgeDirectoryStore?.getBadges) {
      unpatches.push(
        after("getBadges", BadgeDirectoryStore, (_args, res) =>
          Array.isArray(res) ? res.map(patchDirectoryBadge) : res
        )
      );
    }
    if (SnowflakeUtils?.extractTimestamp) {
      unpatches.push(
        after("extractTimestamp", SnowflakeUtils, (args, res) => {
          const cfg = getEffectiveConfig();
          const currentId = UserStore?.getCurrentUser?.()?.id;
          if (!cfg.enabled || !cfg.createdAtRaw || !currentId || args?.[0] !== currentId) return res;
          const ms = Date.parse(`${cfg.createdAtRaw}T00:00:00.000Z`);
          return Number.isNaN(ms) ? res : ms;
        })
      );
    }

    const bunnyJsx = ((globalThis as any).bunny ?? (window as any)?.bunny)?.api?.react?.jsx;
    if (bunnyJsx?.onJsxCreate) {
      const hookBadge = (_comp: any, ret: any) => {
        const cfg = getEffectiveConfig();
        if (!cfg.enabled || cfg.badgeMode !== "show" || !ret?.props) return;
        const id = String(ret.props.id ?? "");
        if (id === "premium" || id.startsWith("premium_")) {
          const tier = NITRO_TIERS.find((t) => t.key === cfg.nitroTierKey);
          if (tier?.svgUrl) ret.props.source = { uri: cfg.nitroTierKey === "opal" ? OPAL_PNG : tier.svgUrl };
        } else if (id.startsWith("guild_booster_")) {
          const tier = BOOST_TIERS.find((t) => t.key === cfg.boostTierKey);
          if (tier?.svgUrl) ret.props.source = { uri: cfg.boostTierKey === "level_9" ? BOOST9_PNG : tier.svgUrl };
        }
      };
      const s1 = bunnyJsx.onJsxCreate("ProfileBadge", hookBadge);
      const s2 = bunnyJsx.onJsxCreate("RenderBadge", hookBadge);
      if (typeof s1 === "function") unpatches.push(s1);
      if (typeof s2 === "function") unpatches.push(s2);
    }

    emitStoreUpdates();
  },

  onUnload: () => {
    for (const stop of unpatches) {
      try {
        stop();
      } catch {}
    }
    unpatches = [];
    patchingUser = false;
    emitStoreUpdates();
  },

  settings: Settings,
};
