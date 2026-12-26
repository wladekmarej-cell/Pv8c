import { findByStoreName } from "@vendetta/metro";
import { after } from "@vendetta/patcher";
import { storage } from "@vendetta/plugin";
import { CUSTOM_BADGES, LEGACY_CATALOG_BADGE_IDS, emitStoreUpdates, initDefaults } from "./constants";
import Settings from "./settings";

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

const NITRO_TIER_IDS: Record<string, string> = {
  starter: "premium",
  bronze: "premium_tenure_1_month_v2",
  silver: "premium_tenure_3_month_v2",
  gold: "premium_tenure_6_month_v2",
  platinum: "premium_tenure_12_month_v2",
  diamond: "premium_tenure_24_month_v2",
  emerald: "premium_tenure_36_month_v2",
  ruby: "premium_tenure_60_month_v2",
  opal: OPAL_NITRO.id,
};

const NITRO_TIER_ICONS: Record<string, { svg?: string; png?: string }> = {
  starter: {
    svg: "https://cdn.discordapp.com/assets/content/f61ddf640d11d9bdfaf9de265eb862edf28986b659e545f293b54adf229433af.svg",
  },
  bronze: {
    svg: "https://cdn.discordapp.com/assets/content/9226534d23ce85818ab0a768771c3083eaaa640c1ae5224b933945f0deefc310.svg",
  },
  silver: {
    svg: "https://cdn.discordapp.com/assets/content/8b4b79fdb42105846a2f238bf24e64bc7ff7f1c8f5b1f23f33354eaf2be152b8.svg",
  },
  gold: {
    svg: "https://cdn.discordapp.com/assets/content/8adb5e57de66f9e2bf9b764fb973a47fb3552466f0c32ed73b0f503c286abd98.svg",
  },
  platinum: {
    svg: "https://cdn.discordapp.com/assets/content/79b503085598b92dba50758bca96744efd6255155eadf85a53f3b96e80cf1884.svg",
  },
  diamond: {
    svg: "https://cdn.discordapp.com/assets/content/75f77bbb354870ee41d9dd0973994e4f143fe429e418695c05e1530902b61dd5.svg",
  },
  emerald: {
    svg: "https://cdn.discordapp.com/assets/content/1619408cf7b7dba0a006701e4bc6e407e6b39de092c5b77f6f9f78e94de78bf4.svg",
  },
  ruby: {
    svg: "https://cdn.discordapp.com/assets/content/21a7703be2d8407380960daa610d47299f4aeab889a1d1a615886771f669fa8a.svg",
  },
  opal: {
    svg: OPAL_NITRO.svg,
    png: OPAL_NITRO.png,
  },
};

const BOOST_TIER_ICONS: Record<string, { svg?: string; png?: string }> = {
  level_1: {
    svg: "https://cdn.discordapp.com/assets/content/de982c9d8a5d862b47fd34de3020987698cb775d19603bc137a2372eda321c4c.svg",
  },
  level_2: {
    svg: "https://cdn.discordapp.com/assets/content/f5724adb38a17acf45a80d51b7f9f19a3b00b269029fd1830809d458fa86701e.svg",
  },
  level_3: {
    svg: "https://cdn.discordapp.com/assets/content/d6b9cad8a896ff89b834285bc27ac197e5bfb1bb1b45d4f607c08fb8af0abd1d.svg",
  },
  level_4: {
    svg: "https://cdn.discordapp.com/assets/content/78dd9e018bbe400d4586d72a546b4959151d4ad3b38a6d31b13f5fad62a2f934.svg",
  },
  level_5: {
    svg: "https://cdn.discordapp.com/assets/content/75ea67339d5ead82c1c7b518aedf7572688dc2dc432f8a5c4de80c59fec98a90.svg",
  },
  level_6: {
    svg: "https://cdn.discordapp.com/assets/content/42cf2eea604168d5cd79060992a7493768406577e2f49aee28359e75f08f92a2.svg",
  },
  level_7: {
    svg: "https://cdn.discordapp.com/assets/content/b5ce61b9457ef246b1c58fee0864c7810234c32b299b545514905a9a97e5218b.svg",
  },
  level_8: {
    svg: "https://cdn.discordapp.com/assets/content/9776068ee4e81791aaa7671a6e00f6db34675ddf17ae5548b1ce657e704f9f4b.svg",
  },
  level_9: {
    svg: BOOST_LVL9.svg,
    png: BOOST_LVL9.png,
  },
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

function isRasterUri(url: unknown): url is string {
  if (typeof url !== "string") return false;
  return /\.(png|jpe?g|webp)(\?|$)/i.test(url) || /\/badge-icons\//i.test(url);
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

function getTierIcon(badgeId: number, tierKey: string): { svg?: string; png?: string } {
  const preset =
    badgeId === 1 ? NITRO_TIER_ICONS[tierKey] : badgeId === 12 ? BOOST_TIER_ICONS[tierKey] : undefined;
  let png = isRasterUri(preset?.png) ? preset.png : undefined;
  const svg = preset?.svg;

  try {
    const bds = findByStoreName("BadgeDirectoryStore");
    const entry = bds?.getBadgeById?.(badgeId);
    const tier = entry?.tiers?.find?.((t: any) => t?.key === tierKey);
    if (!png && isRasterUri(tier?.simple_icon_raster_url)) {
      png = tier.simple_icon_raster_url;
    }
    return {
      svg: svg ?? tier?.simple_icon_url,
      png,
    };
  } catch {}

  return { svg, png };
}

function getNitroBadgePayload(nitroKey: string) {
  const icons = getTierIcon(1, nitroKey);
  const badgeId = NITRO_TIER_IDS[nitroKey] ?? "premium";

  return {
    id: badgeId,
    description: `Nitro (${nitroKey})`,
    icon: "7294f50817c5fe9fd98631d230ac2e5d",
    ...(icons.svg ? { simple_icon_url: icons.svg } : {}),
    ...(icons.png ? { simple_icon_raster_url: icons.png, source: { uri: icons.png } } : {}),
    link: "https://discord.com/settings/premium",
  };
}

function getUnlockedCatalogIds(): Set<number> {
  const ids = new Set<number>();
  if (storage.unlockPartner) ids.add(LEGACY_CATALOG_BADGE_IDS.partner);
  if (storage.unlockHse) ids.add(LEGACY_CATALOG_BADGE_IDS.hypesquad);
  if (storage.unlockEarlySupporter) ids.add(LEGACY_CATALOG_BADGE_IDS.early_supporter);

  const customKey = String(storage.customBadge ?? "none");
  const customDef = CUSTOM_BADGES.find((b) => b.key === customKey);
  if (customDef && "badgeId" in customDef && typeof customDef.badgeId === "number") {
    ids.add(customDef.badgeId);
  }
  return ids;
}

function patchBadges(savedBadges: any): any {
  const nitroKey = String(storage.nitroBadgeTier ?? "opal");
  const boostKey = String(storage.boostBadgeTier ?? "level_9");
  const customKey = String(storage.customBadge ?? "none");

  const customIds = new Set(CUSTOM_BADGES.map((b) => b.key));
  const out: any[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (badge: any) => {
    if (!badge || typeof badge !== "object") return;
    const id = String(badge.id ?? "");
    if (!id || seenIds.has(id)) return;
    seenIds.add(id);
    out.push(badge);
  };

  if (nitroKey !== "none") {
    pushUnique(getNitroBadgePayload(nitroKey));
  }

  if (boostKey !== "none") {
    const icons = getTierIcon(12, boostKey);
    pushUnique({
      id: boostKey === "level_9" ? BOOST_LVL9.id : `guild_booster_${boostKey}`,
      description: "Server boosting",
      icon: BOOST_LVL9.iconHash,
      ...(icons.svg ? { simple_icon_url: icons.svg } : {}),
      ...(icons.png ? { simple_icon_raster_url: icons.png, source: { uri: icons.png } } : {}),
      link: "https://discord.com/settings/premium",
    });
  }

  if (storage.unlockPartner) {
    pushUnique({ id: "partner", description: "Discord Partner", icon: "3f9748e53446a137a052f3454e2de41e" });
  }
  if (storage.unlockHse) {
    pushUnique({ id: "hypesquad", description: "HypeSquad Events", icon: "bf01d1073931f921909045f3a39fd264" });
  }
  if (storage.unlockEarlySupporter) {
    pushUnique({ id: "early_supporter", description: "Early Supporter", icon: "7060786766c9c840eb3019e725d2b358" });
  }

  if (customKey !== "none") {
    const customDef = CUSTOM_BADGES.find((b) => b.key === customKey);
    if (customDef && "icon" in customDef) {
      pushUnique({
        id: customDef.key,
        description: customDef.description,
        icon: customDef.icon,
      });
    }
  }

  if (Array.isArray(savedBadges)) {
    for (const b of savedBadges) {
      const id = String(b?.id ?? "");
      if (id === "premium" || id.startsWith("premium_tenure")) continue;
      if (id.startsWith("guild_booster")) continue;
      if (customIds.has(id as any)) continue;
      pushUnique(b && typeof b === "object" ? { ...b } : b);
    }
  }

  return out;
}

function patchProfile(profile: any, targetId?: string) {
  if (!profile || typeof profile !== "object") return profile;

  const UserStore = findByStoreName("UserStore");
  let currentUserId: string | undefined;
  try {
    patchingUser = true;
    currentUserId = UserStore?.getCurrentUser?.()?.id;
  } catch {
    return profile;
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

  const isNone = storage.nitroBadgeTier === "none";
  const hasBoost = storage.boostBadgeTier !== "none";

  const patch = {
    premiumType: isNone ? 0 : 2,
    premiumSince: isNone ? null : saved.premiumSince,
    premiumGuildSince: hasBoost ? saved.premiumGuildSince : null,
    badges: patchBadges(saved.badges),
  };

  try {
    return Object.assign(profile, patch);
  } catch {
    return { ...profile, ...patch };
  }
}

function unlockTiers(tiers: any, targetKey: string, nowIso: string) {
  if (!Array.isArray(tiers)) return { tiers, obtainedMap: {} as Record<string, string> };
  const targetIdx = tiers.findIndex((t: any) => t?.key === targetKey);
  const obtainedMap: Record<string, string> = {};
  const mapped = tiers.map((t: any, idx: number) => {
    if (!t || typeof t !== "object") return t;
    const isUnlocked = targetIdx >= 0 ? idx <= targetIdx : true;
    if (t.key && isUnlocked) obtainedMap[String(t.key)] = nowIso;
    return {
      ...t,
      owned: isUnlocked,
      unlocked: isUnlocked,
      locked: !isUnlocked,
    };
  });
  return { tiers: mapped, obtainedMap };
}

function patchDirectoryBadge(badge: any) {
  if (!badge || typeof badge !== "object" || storage.enabled === false) return badge;
  const nitroKey = String(storage.nitroBadgeTier ?? "opal");
  const boostKey = String(storage.boostBadgeTier ?? "level_9");
  const nowIso = new Date().toISOString();

  if (badge.badge_id === 1) {
    if (nitroKey === "none") return { ...badge, owned: false, hidden: true };
    const { tiers, obtainedMap } = unlockTiers(badge.tiers, nitroKey, nowIso);
    const tier = tiers.find?.((t: any) => t?.key === nitroKey);
    const icons = getTierIcon(1, nitroKey);
    const syncedMap = Object.fromEntries(Object.keys(obtainedMap).map((k) => [k, nowIso]));
    return {
      ...badge,
      owned: true,
      hidden: false,
      rarity: tier?.rarity ?? 5,
      current_tier: nitroKey,
      next_tier: null,
      obtained_at: nowIso,
      tier_obtained_at: { ...(badge.tier_obtained_at ?? {}), ...syncedMap },
      tiers,
      simple_icon_url: icons.svg ?? tier?.simple_icon_url ?? OPAL_NITRO.svg,
      simple_icon_raster_url: icons.png ?? tier?.simple_icon_raster_url ?? badge.simple_icon_raster_url,
      complex_icon_static_url: icons.png ?? badge.complex_icon_static_url,
    };
  }

  if (badge.badge_id === 12) {
    if (boostKey === "none") return { ...badge, hidden: true };
    const { tiers, obtainedMap } = unlockTiers(badge.tiers, boostKey, nowIso);
    const tier = tiers.find?.((t: any) => t?.key === boostKey);
    const icons = getTierIcon(12, boostKey);
    const syncedMap = Object.fromEntries(Object.keys(obtainedMap).map((k) => [k, nowIso]));
    return {
      ...badge,
      owned: true,
      hidden: false,
      rarity: tier?.rarity ?? 5,
      current_tier: boostKey,
      next_tier: null,
      obtained_at: nowIso,
      tier_obtained_at: { ...(badge.tier_obtained_at ?? {}), ...syncedMap },
      tiers,
      simple_icon_url: icons.svg ?? tier?.simple_icon_url ?? BOOST_LVL9.svg,
      simple_icon_raster_url: icons.png ?? tier?.simple_icon_raster_url ?? badge.simple_icon_raster_url,
      complex_icon_static_url: icons.png ?? badge.complex_icon_static_url,
    };
  }

  if (getUnlockedCatalogIds().has(badge.badge_id)) {
    return {
      ...badge,
      owned: true,
      hidden: false,
      has_updates: false,
    };
  }

  return badge;
}

function patchUsername(user: any) {
  if (!user || typeof user !== "object" || storage.enabled === false) return user;
  if (patchingUser) return user;

  const customName = String(storage.customUsername ?? "").trim().replace(/^@+/, "");
  if (!customName || user.username === customName) return user;

  try {
    const desc = Object.getOwnPropertyDescriptor(user, "username");
    if (desc && !desc.configurable && !desc.writable) return user;

    const proto = Object.getPrototypeOf(user);
    const clone = proto ? Object.create(proto) : {};
    const allDescs = Object.getOwnPropertyDescriptors(user);

    if (
      typeof (user as any).isProvisional === "function" &&
      typeof clone.isProvisional !== "function"
    ) {
      return user;
    }

    Object.defineProperties(clone, {
      ...allDescs,
      username: {
        value: customName,
        writable: true,
        configurable: true,
        enumerable: true,
      },
    });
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
      unpatches.push(
        after("getBadgeById", BadgeDirectoryStore, (_args, res) => patchDirectoryBadge(res))
      );
    }
    if (BadgeDirectoryStore?.getBadges) {
      unpatches.push(
        after("getBadges", BadgeDirectoryStore, (_args, res) =>
          Array.isArray(res) ? res.map(patchDirectoryBadge) : res
        )
      );
    }
    for (const methodName of ["getBadgeTiers", "getTiers"]) {
      if (typeof BadgeDirectoryStore?.[methodName] === "function") {
        unpatches.push(
          after(methodName, BadgeDirectoryStore, (args, res) => {
            if (!Array.isArray(res) || storage.enabled === false) return res;
            const badgeId = Number(args?.[0]);
            const key =
              badgeId === 1
                ? String(storage.nitroBadgeTier ?? "opal")
                : badgeId === 12
                  ? String(storage.boostBadgeTier ?? "level_9")
                  : null;
            if (!key || key === "none") return res;
            return unlockTiers(res, key, new Date().toISOString()).tiers;
          })
        );
      }
    }
    if (UserStore?.getCurrentUser) {
      unpatches.push(after("getCurrentUser", UserStore, (_args, res) => patchUsername(res)));
    }

    const bunnyJsx = ((globalThis as any).bunny ?? (window as any)?.bunny)?.api?.react?.jsx;
    if (bunnyJsx?.onJsxCreate) {
      const patchBadgeElement = (_component: any, ret: any) => {
        if (!ret?.props || storage.enabled === false) return;

        const nitroKey = String(storage.nitroBadgeTier ?? "opal");
        const boostKey = String(storage.boostBadgeTier ?? "level_9");

        const id = String(ret.props.id ?? ret.props.badgeId ?? "");
        const uri = String(ret.props?.source?.uri ?? ret.props?.uri ?? "");
        if (!id && !uri) return;

        const isNitro =
          id === "premium" ||
          id === OPAL_NITRO.id ||
          id.startsWith("premium_tenure") ||
          /premium_tenure|0ea657f714e23f68c889d023035f9ea16ddf59acef5800ab95f041505aa7158d/i.test(
            uri
          );

        const isBoost =
          id.startsWith("guild_booster") ||
          /guild_booster|ec92202290b48d0879b7413d2dde3bab/i.test(uri);

        if (isNitro && nitroKey !== "none") {
          const icons = getTierIcon(1, nitroKey);
          if (icons.png) {
            ret.props.source =
              ret.props.source && typeof ret.props.source === "object"
                ? { ...ret.props.source, uri: icons.png }
                : { uri: icons.png };
          }
        } else if (isBoost && boostKey !== "none") {
          const icons = getTierIcon(12, boostKey);
          if (icons.png) {
            ret.props.source =
              ret.props.source && typeof ret.props.source === "object"
                ? { ...ret.props.source, uri: icons.png }
                : { uri: icons.png };
          }
        }
      };

      for (const name of ["ProfileBadge", "RenderBadge"]) {
        const stop = bunnyJsx.onJsxCreate(name, patchBadgeElement);
        if (typeof stop === "function") unpatches.push(stop);
      }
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
