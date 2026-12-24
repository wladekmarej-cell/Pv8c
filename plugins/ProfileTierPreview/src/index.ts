import { findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { storage } from "@vendetta/plugin";
import { emitStoreUpdates, initDefaults } from "./constants";
import Settings from "./settings";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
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

function patchBadges(
  savedBadges: any,
  tier: string,
  dateLabel: string,
  includeBoostMax: boolean
): any {
  const base = Array.isArray(savedBadges)
    ? savedBadges.map((b) => (b && typeof b === "object" ? { ...b } : b))
    : [];

  if (tier === "none") {
    return base.filter(
      (b) =>
        b?.id !== "premium" &&
        !(typeof b?.id === "string" && b.id.startsWith("premium_tenure")) &&
        !(typeof b?.id === "string" && b.id.startsWith("guild_booster"))
    );
  }

  let hasPremium = false;
  const result = base.map((b) => {
    if (
      b &&
      typeof b === "object" &&
      (b.id === "premium" ||
        (typeof b.id === "string" && b.id.startsWith("premium_tenure")))
    ) {
      hasPremium = true;
      return {
        ...b,
        id: tier === "nitro" ? OPAL_NITRO.id : b.id,
        description: `Subscriber since ${dateLabel}`,
        simple_icon_url: tier === "nitro" ? OPAL_NITRO.svg : b.simple_icon_url,
      };
    }
    return b;
  });

  if (!hasPremium) {
    result.push({
      id: tier === "nitro" ? OPAL_NITRO.id : "premium",
      description: `Subscriber since ${dateLabel}`,
      icon: "7294f50817c5fe9fd98631d230ac2e5d",
      simple_icon_url: tier === "nitro" ? OPAL_NITRO.svg : undefined,
      link: "https://discord.com/settings/premium",
    });
  }

  if (tier === "nitro" && includeBoostMax) {
    const filtered = result.filter(
      (b) => !(typeof b?.id === "string" && b.id.startsWith("guild_booster"))
    );
    filtered.push({
      id: BOOST_LVL9.id,
      description: `Server boosting since ${dateLabel}`,
      icon: BOOST_LVL9.iconHash,
      simple_icon_url: BOOST_LVL9.svg,
      link: "https://discord.com/settings/premium",
    });
    return filtered;
  }

  return result.filter(
    (b) => !(typeof b?.id === "string" && b.id.startsWith("guild_booster"))
  );
}

function patchProfile(profile: any, targetId?: string) {
  if (!profile || typeof profile !== "object") return profile;

  const UserStore = findByStoreName("UserStore");
  const currentUserId = UserStore?.getCurrentUser?.()?.id;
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
  const tier = String(storage.nitroTier ?? "nitro");
  const isFullNitro = tier === "nitro";
  const isNone = tier === "none";

  const patch = {
    premiumType: isNone ? 0 : tier === "basic" ? 1 : 2,
    premiumSince: isNone ? null : state.sharedSince,
    premiumGuildSince:
      isFullNitro && storage.includeBoostMax ? state.sharedSince : null,
    accentColor: isFullNitro ? state.colorInt : saved.accentColor,
    themeColors: isFullNitro
      ? [state.colorInt, state.secondaryInt]
      : Array.isArray(saved.themeColors)
        ? [...saved.themeColors]
        : saved.themeColors,
    badges: patchBadges(
      saved.badges,
      tier,
      state.dateLabel,
      !!storage.includeBoostMax
    ),
  };

  try {
    return Object.assign(profile, patch);
  } catch {
    return { ...profile, ...patch };
  }
}

function patchDirectoryBadge(badge: any) {
  if (!badge || typeof badge !== "object" || storage.enabled === false) {
    return badge;
  }
  const tier = String(storage.nitroTier ?? "nitro");
  const state = buildState();

  if (badge.badge_id === 1) {
    if (tier === "none") return { ...badge, owned: false, hidden: true };
    if (tier === "nitro") {
      return {
        ...badge,
        owned: true,
        hidden: false,
        rarity: 5,
        current_tier: "opal",
        next_tier: null,
        obtained_at: state.sharedSince,
        info_label: `Subscriber since ${state.shortDateLabel}`,
        simple_icon_url: OPAL_NITRO.svg,
        simple_icon_raster_url: OPAL_NITRO.png,
      };
    }
    return {
      ...badge,
      owned: true,
      hidden: false,
      obtained_at: state.sharedSince,
      info_label: `Subscriber since ${state.shortDateLabel}`,
    };
  }

  if (badge.badge_id === 12) {
    if (tier === "nitro" && storage.includeBoostMax) {
      return {
        ...badge,
        owned: true,
        hidden: false,
        rarity: 5,
        current_tier: "level_9",
        next_tier: null,
        obtained_at: state.sharedSince,
        info_label: `Boosting since ${state.shortDateLabel}`,
        simple_icon_url: BOOST_LVL9.svg,
        simple_icon_raster_url: BOOST_LVL9.png,
      };
    }
    return { ...badge, hidden: true };
  }

  return badge;
}

export default {
  onLoad: () => {
    initDefaults();
    const UserProfileStore = findByStoreName("UserProfileStore");
    const BadgeDirectoryStore = findByStoreName("BadgeDirectoryStore");

    if (UserProfileStore?.getUserProfile) {
      unpatches.push(
        after("getUserProfile", UserProfileStore, (args, res) => {
          const userId = typeof args?.[0] === "string" ? args[0] : undefined;
          return patchProfile(res, userId);
        })
      );
    }

    if (UserProfileStore?.getGuildMemberProfile) {
      unpatches.push(
        after("getGuildMemberProfile", UserProfileStore, (args, res) => {
          const userId = typeof args?.[0] === "string" ? args[0] : undefined;
          return patchProfile(res, userId);
        })
      );
    }

    if (BadgeDirectoryStore?.getBadgeById) {
      unpatches.push(
        after("getBadgeById", BadgeDirectoryStore, (_args, res) => {
          return patchDirectoryBadge(res);
        })
      );
    }

    if (BadgeDirectoryStore?.getBadges) {
      unpatches.push(
        after("getBadges", BadgeDirectoryStore, (_args, res) => {
          if (!Array.isArray(res)) return res;
          return res.map((b) => patchDirectoryBadge(b));
        })
      );
    }

    const bunnyJsx = ((globalThis as any).bunny ?? (window as any)?.bunny)?.api
  ?.react?.jsx;
      ?.jsx;
    if (bunnyJsx?.onJsxCreate) {
      const patchBadgeElement = (_component: any, ret: any) => {
        if (!ret?.props || storage.enabled === false) return;
        const id = String(ret.props.id ?? "");
        const state = buildState();
        const tier = String(storage.nitroTier ?? "nitro");

        if (
          tier === "nitro" &&
          (id === "premium" || id === OPAL_NITRO.id)
        ) {
          ret.props.source = { uri: OPAL_NITRO.png };
          ret.props.label = `Subscriber since ${state.dateLabel}`;
        } else if (
          tier === "nitro" &&
          storage.includeBoostMax &&
          id === BOOST_LVL9.id
        ) {
          ret.props.source = { uri: BOOST_LVL9.png };
          ret.props.label = `Server boosting since ${state.dateLabel}`;
        }
      };

      const stopProfileBadge = bunnyJsx.onJsxCreate(
        "ProfileBadge",
        patchBadgeElement
      );
      if (typeof stopProfileBadge === "function") unpatches.push(stopProfileBadge);

      const stopRenderBadge = bunnyJsx.onJsxCreate(
        "RenderBadge",
        patchBadgeElement
      );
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
    for (const prof of touchedProfiles) {
      restoreProfile(prof as Record<string, any>);
    }
    touchedProfiles.clear();
    emitStoreUpdates();
  },

  settings: Settings,
};
