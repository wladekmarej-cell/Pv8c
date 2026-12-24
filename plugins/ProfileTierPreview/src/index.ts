import { findByProps, findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { storage } from "@vendetta/plugin";
import { CUSTOM_BADGES, emitStoreUpdates, initDefaults } from "./constants";
import Settings from "./settings";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

const OPAL_NITRO = {
  id: "premium_tenure_72_month_v2",
  svg: "https://cdn.discordapp.com/assets/content/6aa7b974e34694c46a1cdfff1778d4f033a6eb4ea1a000bc22d11860d3ed3215.svg",
  png: "https://cdn.discordapp.com/assets/content/0ea657f714e23f68c889d023035f9ea16ddf59acef5800ab95f041505aa7158d.png",
};

const BOOST_LVL9 = {
  id: "guild_booster_lvl9",
  iconHash: "ec92202290b48d0879b7413d2dde3bab",
  svg: "https://cdn.discordapp.com/assets/content/90ced1c5e3ffa4fbe6cf0dc93bdab44650b55b02a0e61d70badd3f3524e7436c.svg",
  png: "https://cdn.discordapp.com/badge-icons/ec92202290b48d0879b7413d2dde3bab.png",
};

type SavedProfile = {
  premiumType: any;
  premiumSince: any;
  premiumGuildSince: any;
  accentColor: any;
  themeColors: any;
  badges: any;
};

let unpatches: (() => void)[] = [];
let patchingUser = false;
const originals = new WeakMap<object, SavedProfile>();
const touchedProfiles = new Set<object>();

function hexToInt(hex: unknown, fallback: number): number {
  const clean = String(hex ?? "").replace(/^#/, "");
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatBadgeDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Jan 1, 2020";
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "1/1/20";
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${String(d.getUTCFullYear()).slice(-2)}`;
}

function parseCreatedDate(): Date | null {
  const raw = String(storage.accountCreatedAt ?? "").trim();
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function cloneBadgeList(badges: any): any {
  if (!Array.isArray(badges)) return badges;
  return badges.map((b) => (b && typeof b === "object" ? { ...b } : b));
}

function saveOriginal(profile: Record<string, any>) {
  if (originals.has(profile)) return;
  originals.set(profile, {
    premiumType: profile.premiumType,
    premiumSince: profile.premiumSince,
    premiumGuildSince: profile.premiumGuildSince,
    accentColor: profile.accentColor,
    themeColors: Array.isArray(profile.themeColors)
      ? [...profile.themeColors]
      : profile.themeColors,
    badges: cloneBadgeList(profile.badges),
  });
  touchedProfiles.add(profile);
}

function restoreProfile(profile: Record<string, any>) {
  const saved = originals.get(profile);
  if (!saved) return;
  try {
    Object.assign(profile, {
      premiumType: saved.premiumType,
      premiumSince: saved.premiumSince,
      premiumGuildSince: saved.premiumGuildSince,
      accentColor: saved.accentColor,
      themeColors: Array.isArray(saved.themeColors)
        ? [...saved.themeColors]
        : saved.themeColors,
      badges: cloneBadgeList(saved.badges),
    });
  } catch {}
}

function buildState() {
  initDefaults();
  const sharedSince = String(storage.sharedSince);
  return {
    sharedSince,
    dateLabel: formatBadgeDate(sharedSince),
    shortDateLabel: formatShortDate(sharedSince),
    colorInt: hexToInt(storage.primaryHex, 0x5865f2),
    secondaryInt: hexToInt(storage.secondaryHex, 0xeb459e),
  };
}

function getTierIcon(badgeId: number, tierKey: string): { svg?: string; png?: string } {
  if (badgeId === 1 && tierKey === "opal") return { svg: OPAL_NITRO.svg, png: OPAL_NITRO.png };
  if (badgeId === 12 && tierKey === "level_9") return { svg: BOOST_LVL9.svg, png: BOOST_LVL9.png };
  try {
    const bds = findByStoreName("BadgeDirectoryStore");
    const entry = bds?.getBadgeById?.(badgeId);
    const tier = entry?.tiers?.find?.((t: any) => t?.key === tierKey);
    if (tier) return { svg: tier.simple_icon_url, png: tier.simple_icon_raster_url };
  } catch {}
  return {};
}

function patchBadges(savedBadges: any, dateLabel: string): any {
  const nitroKey = String(storage.nitroBadgeTier ?? "opal");
  const boostKey = String(storage.boostBadgeTier ?? "level_9");
  const customKey = String(storage.customBadge ?? "none");

  const customIds = new Set(CUSTOM_BADGES.map((b) => b.key));
  const base = Array.isArray(savedBadges)
    ? savedBadges
        .filter((b) => {
          const id = String(b?.id ?? "");
          if (id === "premium" || id.startsWith("premium_tenure")) return false;
          if (id.startsWith("guild_booster")) return false;
          if (customIds.has(id as any)) return false;
          return true;
        })
        .map((b) => (b && typeof b === "object" ? { ...b } : b))
    : [];

  if (nitroKey !== "none") {
    const icons = getTierIcon(1, nitroKey);
    base.push({
      id: nitroKey === "opal" ? OPAL_NITRO.id : "premium",
      description: `Subscriber since ${dateLabel}`,
      icon: "7294f50817c5fe9fd98631d230ac2e5d",
      simple_icon_url: icons.svg,
      link: "https://discord.com/settings/premium",
    });
  }

  if (boostKey !== "none") {
    const icons = getTierIcon(12, boostKey);
    base.push({
      id: boostKey === "level_9" ? BOOST_LVL9.id : `guild_booster_${boostKey}`,
      description: `Server boosting since ${dateLabel}`,
      icon: BOOST_LVL9.iconHash,
      simple_icon_url: icons.svg,
      link: "https://discord.com/settings/premium",
    });
  }

  if (customKey !== "none") {
    const customDef = CUSTOM_BADGES.find((b) => b.key === customKey);
    if (customDef && "icon" in customDef) {
      base.push({
        id: customDef.key,
        description: customDef.description,
        icon: customDef.icon,
      });
    }
  }

  return base;
}

function patchProfile(profile: any, targetId?: string) {
  if (!profile || typeof profile !== "object") return profile;

  const UserStore = findByStoreName("UserStore");
  let currentUserId: string | undefined;
  try {
    patchingUser = true;
    currentUserId = UserStore?.getCurrentUser?.()?.id;
  } finally {
    patchingUser = false;
  }
  if (!currentUserId) return profile;
  if (targetId && targetId !== currentUserId) return profile;

  saveOriginal(profile);
  const saved = originals.get(profile);
  if (!saved) return profile;

  if (storage.enabled === false) {
    restoreProfile(profile);
    return profile;
  }

  const state = buildState();
  const isNone = storage.nitroBadgeTier === "none";
  const hasBoost = storage.boostBadgeTier !== "none";

  const patch = {
    premiumType: isNone ? 0 : 2,
    premiumSince: isNone ? null : state.sharedSince,
    premiumGuildSince: hasBoost ? state.sharedSince : null,
    accentColor: !isNone ? state.colorInt : saved.accentColor,
    themeColors: !isNone
      ? [state.colorInt, state.secondaryInt]
      : Array.isArray(saved.themeColors)
        ? [...saved.themeColors]
        : saved.themeColors,
    badges: patchBadges(saved.badges, state.dateLabel),
  };

  try {
    return Object.assign(profile, patch);
  } catch {
    return { ...profile, ...patch };
  }
}

function patchDirectoryBadge(badge: any) {
  if (!badge || typeof badge !== "object" || storage.enabled === false) return badge;
  const state = buildState();
  const nitroKey = String(storage.nitroBadgeTier ?? "opal");
  const boostKey = String(storage.boostBadgeTier ?? "level_9");

  if (badge.badge_id === 1) {
    if (nitroKey === "none") return { ...badge, owned: false, hidden: true };
    const tier = badge.tiers?.find?.((t: any) => t?.key === nitroKey);
    return {
      ...badge,
      owned: true,
      hidden: false,
      rarity: tier?.rarity ?? 5,
      current_tier: nitroKey,
      next_tier: null,
      obtained_at: state.sharedSince,
      info_label: `Subscriber since ${state.shortDateLabel}`,
      simple_icon_url: tier?.simple_icon_url ?? OPAL_NITRO.svg,
      simple_icon_raster_url: tier?.simple_icon_raster_url ?? OPAL_NITRO.png,
    };
  }

  if (badge.badge_id === 12) {
    if (boostKey === "none") return { ...badge, hidden: true };
    const tier = badge.tiers?.find?.((t: any) => t?.key === boostKey);
    return {
      ...badge,
      owned: true,
      hidden: false,
      rarity: tier?.rarity ?? 5,
      current_tier: boostKey,
      next_tier: null,
      obtained_at: state.sharedSince,
      info_label: `Boosting since ${state.shortDateLabel}`,
      simple_icon_url: tier?.simple_icon_url ?? BOOST_LVL9.svg,
      simple_icon_raster_url: tier?.simple_icon_raster_url ?? BOOST_LVL9.png,
    };
  }

  return badge;
}

function patchUser(user: any) {
  if (!user || typeof user !== "object" || storage.enabled === false) return user;
  if (patchingUser) return user;

  const UserStore = findByStoreName("UserStore");
  let currentId: string | undefined;
  try {
    patchingUser = true;
    currentId = UserStore?.getCurrentUser?.()?.id;
  } finally {
    patchingUser = false;
  }
  if (currentId && user.id !== currentId) return user;

  const customName = String(storage.customUsername ?? "").trim();
  const createdDate = parseCreatedDate();
  if (!customName && !createdDate) return user;

  try {
    const proto = Object.getPrototypeOf(user);
    const clone = proto ? Object.create(proto) : {};
    const overrides: Record<string, any> = {};
    if (customName) {
      overrides.username = customName;
      overrides.globalName = customName;
      overrides.global_name = customName;
    }
    Object.assign(clone, user, overrides);
    if (createdDate) {
      Object.defineProperty(clone, "createdAt", {
        get: () => createdDate,
        configurable: true,
      });
    }
    return clone;
  } catch {
    return user;
  }
}

export default {
  onLoad: () => {
    initDefaults();
    const UserProfileStore = findByStoreName("UserProfileStore");
    const BadgeDirectoryStore = findByStoreName("BadgeDirectoryStore");
    const UserStore = findByStoreName("UserStore");
    const SnowflakeUtils = findByProps("extractTimestamp");

    if (UserProfileStore?.getUserProfile) {
      unpatches.push(
        after("getUserProfile", UserProfileStore, (args, res) =>
          patchProfile(res, typeof args?.[0] === "string" ? args[0] : undefined)
        )
      );
    }
    if (UserProfileStore?.getGuildMemberProfile) {
      unpatches.push(
        after("getGuildMemberProfile", UserProfileStore, (args, res) =>
          patchProfile(res, typeof args?.[0] === "string" ? args[0] : undefined)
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
    if (UserStore?.getCurrentUser) {
      unpatches.push(after("getCurrentUser", UserStore, (_args, res) => patchUser(res)));
    }
    if (UserStore?.getUser) {
      unpatches.push(after("getUser", UserStore, (_args, res) => patchUser(res)));
    }
    if (SnowflakeUtils?.extractTimestamp) {
      unpatches.push(
        after("extractTimestamp", SnowflakeUtils, (args, res) => {
          if (storage.enabled === false) return res;
          const createdDate = parseCreatedDate();
          if (!createdDate) return res;
          const currentId = UserStore?.getCurrentUser?.()?.id;
          if (!currentId || args?.[0] !== currentId) return res;
          return createdDate.getTime();
        })
      );
    }

    const bunnyJsx = ((globalThis as any).bunny ?? (window as any)?.bunny)?.api?.react?.jsx;
    if (bunnyJsx?.onJsxCreate) {
      const patchBadgeElement = (_component: any, ret: any) => {
        if (!ret?.props || storage.enabled === false) return;
        const id = String(ret.props.id ?? "");
        const state = buildState();

        if (id === "premium" || id === OPAL_NITRO.id) {
          const icons = getTierIcon(1, String(storage.nitroBadgeTier ?? "opal"));
          if (icons.png) ret.props.source = { uri: icons.png };
          ret.props.label = `Subscriber since ${state.dateLabel}`;
        } else if (id.startsWith("guild_booster")) {
          const icons = getTierIcon(12, String(storage.boostBadgeTier ?? "level_9"));
          if (icons.png) ret.props.source = { uri: icons.png };
          ret.props.label = `Server boosting since ${state.dateLabel}`;
        }
      };

      const stopProfileBadge = bunnyJsx.onJsxCreate("ProfileBadge", patchBadgeElement);
      const stopRenderBadge = bunnyJsx.onJsxCreate("RenderBadge", patchBadgeElement);
      if (typeof stopProfileBadge === "function") unpatches.push(stopProfileBadge);
      if (typeof stopRenderBadge === "function") unpatches.push(stopRenderBadge);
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
    for (const prof of touchedProfiles) {
      restoreProfile(prof as Record<string, any>);
    }
    touchedProfiles.clear();
    emitStoreUpdates();
  },

  settings: Settings,
};
